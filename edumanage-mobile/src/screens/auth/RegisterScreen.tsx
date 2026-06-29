// src/screens/auth/RegisterScreen.tsx
import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import api from '@/api/client'
import { Button } from '@/components/ui'
import { Colors, Spacing, BorderRadius, Typography } from '@/utils/theme'
import { useAuthStore } from '@/stores/authStore'

type Role = 'enseignant' | 'directeur' | 'iepp'

const ROLES: { value: Role; label: string; icon: string; desc: string }[] = [
  { value: 'enseignant', label: 'Enseignant(e)', icon: 'school-outline',    desc: 'Accès à ma classe' },
  { value: 'directeur',  label: 'Directeur/trice', icon: 'business-outline', desc: 'Accès à mon école' },
  { value: 'iepp',       label: 'IEPP',          icon: 'map-outline',       desc: 'Accès à ma région' },
]

export function RegisterScreen() {
  const insets = useSafeAreaInsets()
  const nav    = useNavigation<any>()
  const setPendingUserId = useAuthStore(s => s.setPendingUserId)

  const [form, setForm] = useState({
    nom: '', prenom: '', telephone: '',
    password: '', password_confirmation: '',
    role: 'enseignant' as Role,
    ecole_id: '', region_id: '',
  })
  const [showPwd,  setShowPwd]  = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')
  const [errors,   setErrors]   = useState<Record<string, string>>({})

  const update = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.nom.trim())          e.nom       = 'Nom requis'
    if (!form.prenom.trim())       e.prenom    = 'Prénom requis'
    if (!form.telephone.trim())    e.telephone = 'Téléphone requis'
    if (form.password.length < 8)  e.password  = 'Min 8 caractères'
    if (form.password !== form.password_confirmation) e.password_confirmation = 'Mots de passe différents'
    if (form.role === 'directeur' && !form.ecole_id)  e.ecole_id  = 'ID école requis'
    if (form.role === 'iepp'      && !form.region_id) e.region_id = 'ID région requis'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleRegister = async () => {
    if (!validate()) return
    setError('')
    setLoading(true)
    try {
      const payload: Record<string, unknown> = {
        nom: form.nom, prenom: form.prenom,
        telephone: form.telephone,
        password: form.password,
        password_confirmation: form.password_confirmation,
        role: form.role,
      }
      if (form.ecole_id)  payload.ecole_id  = Number(form.ecole_id)
      if (form.region_id) payload.region_id = Number(form.region_id)

      const { data } = await api.post('/auth/register', payload)
      setPendingUserId(data.user_id)
      nav.navigate('VerifyOtp')
    } catch (err: any) {
      if (err.response?.data?.errors) {
        const apiErrors: Record<string, string> = {}
        Object.entries(err.response.data.errors).forEach(([k, v]) => {
          apiErrors[k] = Array.isArray(v) ? v[0] : String(v)
        })
        setErrors(apiErrors)
      } else {
        setError(err.message ?? 'Erreur lors de l\'inscription.')
      }
    } finally {
      setLoading(false)
    }
  }

  const inputCls = (field: string) => [
    styles.input,
    errors[field] ? styles.inputError : null,
  ]

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView
        style={{ backgroundColor: Colors.primary[900] }}
        contentContainerStyle={[styles.container, { paddingTop: insets.top + Spacing[4] }]}
        keyboardShouldPersistTaps="handled">

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Créer un compte</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.form}>
          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={15} color={Colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Nom / Prénom */}
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Nom</Text>
              <TextInput style={inputCls('nom')} value={form.nom} onChangeText={v => update('nom', v)} placeholder="Traoré" placeholderTextColor={Colors.gray[300]} />
              {errors.nom ? <Text style={styles.fieldError}>{errors.nom}</Text> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Prénom</Text>
              <TextInput style={inputCls('prenom')} value={form.prenom} onChangeText={v => update('prenom', v)} placeholder="Kouamé" placeholderTextColor={Colors.gray[300]} />
              {errors.prenom ? <Text style={styles.fieldError}>{errors.prenom}</Text> : null}
            </View>
          </View>

          {/* Téléphone */}
          <View>
            <Text style={styles.label}>Téléphone</Text>
            <TextInput style={inputCls('telephone')} value={form.telephone} onChangeText={v => update('telephone', v)} placeholder="+2250700000000" keyboardType="phone-pad" placeholderTextColor={Colors.gray[300]} />
            {errors.telephone ? <Text style={styles.fieldError}>{errors.telephone}</Text> : null}
          </View>

          {/* Rôle */}
          <View>
            <Text style={styles.label}>Rôle</Text>
            <View style={styles.roleGrid}>
              {ROLES.map(r => (
                <TouchableOpacity
                  key={r.value}
                  onPress={() => update('role', r.value)}
                  style={[styles.roleCard, form.role === r.value && styles.roleCardActive]}>
                  <Ionicons name={r.icon as any} size={22} color={form.role === r.value ? Colors.primary[700] : Colors.gray[400]} />
                  <Text style={[styles.roleLabel, form.role === r.value && styles.roleLabelActive]}>{r.label}</Text>
                  <Text style={styles.roleDesc}>{r.desc}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Champs conditionnels */}
          {form.role === 'directeur' && (
            <View>
              <Text style={styles.label}>ID de votre école</Text>
              <TextInput style={inputCls('ecole_id')} value={form.ecole_id} onChangeText={v => update('ecole_id', v)} placeholder="Ex: 42" keyboardType="number-pad" placeholderTextColor={Colors.gray[300]} />
              {errors.ecole_id ? <Text style={styles.fieldError}>{errors.ecole_id}</Text> : null}
              <Text style={styles.hint}>Demandez l'ID à votre IEPP ou à l'administration.</Text>
            </View>
          )}
          {form.role === 'iepp' && (
            <View>
              <Text style={styles.label}>ID de votre région</Text>
              <TextInput style={inputCls('region_id')} value={form.region_id} onChangeText={v => update('region_id', v)} placeholder="Ex: 1" keyboardType="number-pad" placeholderTextColor={Colors.gray[300]} />
              {errors.region_id ? <Text style={styles.fieldError}>{errors.region_id}</Text> : null}
            </View>
          )}

          {/* Mot de passe */}
          <View>
            <Text style={styles.label}>Mot de passe</Text>
            <View style={styles.inputWrapper}>
              <TextInput style={[inputCls('password'), { flex: 1, borderWidth: 0 }]} value={form.password} onChangeText={v => update('password', v)} placeholder="Min 8 caractères" secureTextEntry={!showPwd} placeholderTextColor={Colors.gray[300]} />
              <TouchableOpacity onPress={() => setShowPwd(!showPwd)} style={{ padding: Spacing[2] }}>
                <Ionicons name={showPwd ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.gray[400]} />
              </TouchableOpacity>
            </View>
            {errors.password ? <Text style={styles.fieldError}>{errors.password}</Text> : null}
          </View>

          <View>
            <Text style={styles.label}>Confirmer le mot de passe</Text>
            <TextInput style={inputCls('password_confirmation')} value={form.password_confirmation} onChangeText={v => update('password_confirmation', v)} placeholder="Répéter le mot de passe" secureTextEntry placeholderTextColor={Colors.gray[300]} />
            {errors.password_confirmation ? <Text style={styles.fieldError}>{errors.password_confirmation}</Text> : null}
          </View>

          <Button title="S'inscrire" onPress={handleRegister} loading={loading} />

          <TouchableOpacity onPress={() => nav.navigate('Auth')} style={{ alignItems: 'center' }}>
            <Text style={{ fontSize: 13, color: Colors.gray[500] }}>
              Déjà un compte ? <Text style={{ color: Colors.primary[700], fontWeight: '600' }}>Se connecter</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container:   { flexGrow: 1, padding: Spacing[4], gap: Spacing[4] },
  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[2] },
  backBtn:     { padding: Spacing[1] },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  form: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[5],
    gap: Spacing[4],
  },
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: '#FEF2F2', borderRadius: BorderRadius.lg,
    padding: Spacing[3], borderWidth: 1, borderColor: '#FECACA',
  },
  errorText: { color: Colors.error, fontSize: 13, flex: 1 },
  row:       { flexDirection: 'row', gap: Spacing[3] },
  label:     { fontSize: 12, fontWeight: '500', color: Colors.gray[600], marginBottom: 4 },
  input: {
    borderWidth: 1, borderColor: Colors.border,
    borderRadius: BorderRadius.lg, padding: Spacing[3],
    fontSize: 14, color: Colors.textPrimary,
    backgroundColor: Colors.gray[50],
  },
  inputError:  { borderColor: Colors.error },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border,
    borderRadius: BorderRadius.lg, backgroundColor: Colors.gray[50],
  },
  fieldError:  { fontSize: 11, color: Colors.error, marginTop: 2 },
  hint:        { fontSize: 11, color: Colors.gray[400], marginTop: 2 },
  roleGrid:    { flexDirection: 'row', gap: Spacing[2] },
  roleCard: {
    flex: 1, alignItems: 'center', padding: Spacing[3],
    borderWidth: 2, borderColor: Colors.border,
    borderRadius: BorderRadius.lg, gap: Spacing[1],
    backgroundColor: Colors.gray[50],
  },
  roleCardActive: { borderColor: Colors.primary[600], backgroundColor: Colors.primary[50] },
  roleLabel:      { fontSize: 11, fontWeight: '600', color: Colors.gray[600], textAlign: 'center' },
  roleLabelActive:{ color: Colors.primary[700] },
  roleDesc:       { fontSize: 9, color: Colors.gray[400], textAlign: 'center' },
})
