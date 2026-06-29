// src/screens/auth/LoginScreen.tsx
import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ScrollView, Image, Alert,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import { useAuth } from '@/hooks'
import { Button } from '@/components/ui'
import { Colors, Typography, Spacing, BorderRadius } from '@/utils/theme'

export function LoginScreen() {
  const insets   = useSafeAreaInsets()
  const nav      = useNavigation<any>()
  const { login } = useAuth()

  const [telephone, setTelephone] = useState('')
  const [password,  setPassword]  = useState('')
  const [showPwd,   setShowPwd]   = useState(false)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')

  const handleLogin = async () => {
    if (!telephone || !password) { setError('Remplissez tous les champs.'); return }
    setError('')
    setLoading(true)
    try {
      await login(telephone, password)
      nav.navigate('VerifyOtp')
    } catch (err: any) {
      setError(err.message ?? 'Identifiants invalides.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + Spacing[8] }]}
        keyboardShouldPersistTaps="handled">

        {/* Logo */}
        <View style={styles.logoArea}>
          <View style={styles.logoBox}>
            <Text style={styles.logoEmoji}>🎓</Text>
          </View>
          <Text style={styles.appName}>EduManage CI</Text>
          <Text style={styles.tagline}>Ministère de l'Éducation Nationale</Text>
        </View>

        {/* Formulaire */}
        <View style={styles.form}>
          <Text style={styles.formTitle}>Connexion</Text>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={16} color={Colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Téléphone */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Numéro de téléphone</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="call-outline" size={18} color={Colors.gray[400]} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={telephone}
                onChangeText={setTelephone}
                placeholder="+2250700000000"
                placeholderTextColor={Colors.gray[300]}
                keyboardType="phone-pad"
                autoComplete="tel"
              />
            </View>
          </View>

          {/* Mot de passe */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Mot de passe</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed-outline" size={18} color={Colors.gray[400]} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={Colors.gray[300]}
                secureTextEntry={!showPwd}
                autoComplete="password"
              />
              <TouchableOpacity onPress={() => setShowPwd(!showPwd)} style={styles.eyeBtn}>
                <Ionicons name={showPwd ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.gray[400]} />
              </TouchableOpacity>
            </View>
          </View>

          <Button title="Se connecter" onPress={handleLogin} loading={loading} />

          <TouchableOpacity onPress={() => nav.navigate('Register')} style={styles.registerLink}>
            <Text style={styles.registerText}>
              Pas encore de compte ? <Text style={styles.registerLinkText}>S'inscrire</Text>
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>EduManage CI v1.0 · Données hébergées en Côte d'Ivoire</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: Colors.primary[900],
    padding: Spacing[5],
    justifyContent: 'center',
  },
  logoArea:  { alignItems: 'center', marginBottom: Spacing[8] },
  logoBox: {
    width: 72, height: 72,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing[3],
  },
  logoEmoji: { fontSize: 36 },
  appName:   { fontSize: 24, fontWeight: '700', color: '#fff', marginBottom: 4 },
  tagline:   { fontSize: 12, color: Colors.primary[300] },
  form: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[6],
    gap: Spacing[4],
  },
  formTitle: { fontSize: Typography.fontSizes.lg, fontWeight: '600', color: Colors.textPrimary },
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: '#FEF2F2', borderRadius: BorderRadius.lg,
    padding: Spacing[3], borderWidth: 1, borderColor: '#FECACA',
  },
  errorText: { color: Colors.error, fontSize: 13, flex: 1 },
  fieldGroup: { gap: Spacing[1] },
  label: { fontSize: 12, fontWeight: '500', color: Colors.gray[600] },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border,
    borderRadius: BorderRadius.lg, backgroundColor: Colors.gray[50],
  },
  inputIcon: { paddingLeft: Spacing[3] },
  input: {
    flex: 1, padding: Spacing[3],
    fontSize: 14, color: Colors.textPrimary,
  },
  eyeBtn: { padding: Spacing[3] },
  registerLink: { alignItems: 'center', paddingTop: Spacing[2] },
  registerText: { fontSize: 13, color: Colors.gray[500] },
  registerLinkText: { color: Colors.primary[700], fontWeight: '600' },
  footer: { textAlign: 'center', color: Colors.primary[400], fontSize: 11, marginTop: Spacing[6] },
})
