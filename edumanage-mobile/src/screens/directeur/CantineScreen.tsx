// src/screens/directeur/CantineScreen.tsx
import React, { useState } from 'react'
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  StyleSheet, Alert, KeyboardAvoidingView, Platform,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import api from '@/api/client'
import { useAuthStore } from '@/stores/authStore'
import { Header } from '@/components/layout/Header'
import { Card, Button, OfflineBanner, Skeleton } from '@/components/ui'
import { Colors, Spacing, BorderRadius } from '@/utils/theme'

const UNITES = ['portion', 'kg', 'litre'] as const

export function CantineScreen() {
  const insets  = useSafeAreaInsets()
  const qc      = useQueryClient()
  const user    = useAuthStore(s => s.user)
  const ecoleId = user?.ecole_id
  const today   = new Date().toISOString().split('T')[0]
  const mois    = new Date().getMonth() + 1
  const annee   = new Date().getFullYear()

  const [form, setForm] = useState({
    menu: '', nombre_repas: '', stock_utilise: '', unite: 'portion' as typeof UNITES[number],
    observations: '',
  })
  const [saved, setSaved] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['cantine', ecoleId, mois, annee],
    queryFn: () => api.get(`/cantine/${ecoleId}?mois=${mois}&annee=${annee}`).then(r => r.data),
    enabled: !!ecoleId,
  })

  const mutation = useMutation({
    mutationFn: () => api.post('/cantine', {
      ecole_id: ecoleId, date: today,
      menu:          form.menu,
      nombre_repas:  Number(form.nombre_repas),
      stock_utilise: Number(form.stock_utilise),
      unite:         form.unite,
      observations:  form.observations || undefined,
    }),
    onSuccess: () => {
      setSaved(true)
      qc.invalidateQueries({ queryKey: ['cantine', ecoleId] })
    },
    onError: (err: any) => Alert.alert('Erreur', err.message ?? 'Impossible d\'enregistrer.'),
  })

  const update = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))
  const inp = [styles.input]

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Header title="Cantine scolaire" />
        <OfflineBanner />
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

          {/* Formulaire */}
          <Card>
            <View style={styles.cardHeader}>
              <Ionicons name="restaurant-outline" size={18} color={Colors.warning} />
              <Text style={styles.cardTitle}>Saisie du {today}</Text>
            </View>

            {saved && (
              <View style={styles.savedBox}>
                <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
                <Text style={styles.savedText}>Journée enregistrée !</Text>
              </View>
            )}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Menu du jour *</Text>
              <TextInput style={inp} value={form.menu} onChangeText={v => update('menu', v)} placeholder="Riz sauce tomate + poisson" placeholderTextColor={Colors.gray[300]} />
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Nombre de repas *</Text>
                <TextInput style={inp} value={form.nombre_repas} onChangeText={v => update('nombre_repas', v)} keyboardType="number-pad" placeholder="250" placeholderTextColor={Colors.gray[300]} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Stock utilisé *</Text>
                <TextInput style={inp} value={form.stock_utilise} onChangeText={v => update('stock_utilise', v)} keyboardType="decimal-pad" placeholder="45" placeholderTextColor={Colors.gray[300]} />
              </View>
            </View>

            <View>
              <Text style={styles.label}>Unité</Text>
              <View style={styles.uniteRow}>
                {UNITES.map(u => (
                  <TouchableOpacity key={u} onPress={() => update('unite', u)}
                    style={[styles.uniteBtn, form.unite === u && styles.uniteBtnActive]}>
                    <Text style={[styles.uniteText, form.unite === u && styles.uniteTextActive]}>
                      {u.charAt(0).toUpperCase() + u.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Observations</Text>
              <TextInput style={[...inp, { height: 72 }]} value={form.observations} onChangeText={v => update('observations', v)} placeholder="Remarques..." placeholderTextColor={Colors.gray[300]} multiline />
            </View>

            <Button title="Valider la journée" onPress={() => mutation.mutate()} loading={mutation.isPending} icon="checkmark-circle-outline" />
          </Card>

          {/* Résumé stats mois */}
          {data?.stats && (
            <Card>
              <Text style={styles.cardTitle}>Résumé — {new Date(annee, mois - 1).toLocaleString('fr-CI', { month: 'long', year: 'numeric' })}</Text>
              <View style={styles.statsRow}>
                {[
                  { label: 'Jours', value: data.stats.jours_servis },
                  { label: 'Total repas', value: data.stats.total_repas },
                  { label: 'Moy./jour', value: data.stats.moyenne_repas_jour },
                ].map(s => (
                  <View key={s.label} style={styles.statItem}>
                    <Text style={styles.statValue}>{s.value ?? 0}</Text>
                    <Text style={styles.statLabel}>{s.label}</Text>
                  </View>
                ))}
              </View>
            </Card>
          )}

          {/* Historique */}
          {isLoading
            ? <Skeleton height={200} />
            : data?.data?.slice(0, 5).map((j: any) => (
              <View key={j.id} style={styles.histRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.histMenu}>{j.menu}</Text>
                  <Text style={styles.histDate}>{j.date}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.histRepas}>{j.nombre_repas} repas</Text>
                  <Text style={styles.histStock}>{j.stock_utilise} {j.unite}</Text>
                </View>
              </View>
            ))
          }
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: Colors.background },
  scroll:      { padding: Spacing[4], gap: Spacing[3], paddingBottom: 80 },
  cardHeader:  { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginBottom: Spacing[3] },
  cardTitle:   { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  savedBox: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: '#F0FDF4', borderRadius: BorderRadius.lg,
    padding: Spacing[3], marginBottom: Spacing[3],
    borderWidth: 1, borderColor: '#BBF7D0',
  },
  savedText:   { color: Colors.success, fontSize: 13, fontWeight: '600' },
  fieldGroup:  { gap: Spacing[1], marginBottom: Spacing[3] },
  row:         { flexDirection: 'row', gap: Spacing[3], marginBottom: Spacing[3] },
  label:       { fontSize: 12, fontWeight: '500', color: Colors.gray[600], marginBottom: 4 },
  input: {
    borderWidth: 1, borderColor: Colors.border,
    borderRadius: BorderRadius.lg, padding: Spacing[3],
    fontSize: 14, color: Colors.textPrimary,
    backgroundColor: Colors.gray[50],
  },
  uniteRow:       { flexDirection: 'row', gap: Spacing[2], marginBottom: Spacing[3] },
  uniteBtn: {
    flex: 1, paddingVertical: Spacing[2], alignItems: 'center',
    borderRadius: BorderRadius.lg, borderWidth: 1, borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  uniteBtnActive: { backgroundColor: Colors.primary[700], borderColor: Colors.primary[700] },
  uniteText:      { fontSize: 12, fontWeight: '600', color: Colors.gray[500] },
  uniteTextActive:{ color: '#fff' },
  statsRow:    { flexDirection: 'row', justifyContent: 'space-around', marginTop: Spacing[2] },
  statItem:    { alignItems: 'center' },
  statValue:   { fontSize: 22, fontWeight: '800', color: Colors.primary[700] },
  statLabel:   { fontSize: 11, color: Colors.gray[500], marginTop: 2 },
  histRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: BorderRadius.lg,
    padding: Spacing[3], borderWidth: 1, borderColor: Colors.border,
    marginBottom: Spacing[2],
  },
  histMenu:  { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  histDate:  { fontSize: 11, color: Colors.gray[400], marginTop: 2 },
  histRepas: { fontSize: 13, fontWeight: '700', color: Colors.primary[700] },
  histStock: { fontSize: 11, color: Colors.gray[400], marginTop: 2 },
})
