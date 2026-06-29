// src/screens/enseignant/NotesScreen.tsx
import React, { useState, useEffect } from 'react'
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, Alert,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRoute, useNavigation } from '@react-navigation/native'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import api from '@/api/client'
import { useOfflineStore } from '@/stores/offlineStore'
import { useNetworkStatus } from '@/hooks'
import { Header } from '@/components/layout/Header'
import { OfflineBanner, Button, Skeleton } from '@/components/ui'
import { Colors, Spacing, BorderRadius } from '@/utils/theme'

function getAppreciation(note: number): { label: string; bg: string; text: string } {
  if (note >= 18) return { label: 'Excellent',   bg: '#DCFCE7', text: '#15803D' }
  if (note >= 16) return { label: 'Très Bien',   bg: '#D1FAE5', text: '#065F46' }
  if (note >= 14) return { label: 'Bien',        bg: '#FEF9C3', text: '#854D0E' }
  if (note >= 12) return { label: 'Assez Bien',  bg: '#FEF3C7', text: '#92400E' }
  if (note >= 10) return { label: 'Passable',    bg: '#FFEDD5', text: '#9A3412' }
  return             { label: 'Insuffisant',  bg: '#FEE2E2', text: '#991B1B' }
}

export function NotesScreen() {
  const insets       = useSafeAreaInsets()
  const route        = useRoute<any>()
  const nav          = useNavigation<any>()
  const qc           = useQueryClient()
  const { isOffline} = useNetworkStatus()
  const offlineStore = useOfflineStore()
  const { compositionId } = route.params

  const [notes, setNotes] = useState<Record<number, string>>({})
  const [saved, setSaved] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['composition-notes', compositionId],
    queryFn: () => api.get(`/compositions/${compositionId}/notes`).then(r => r.data),
    enabled: !isOffline,
  })

  const composition = data?.composition
  const eleves      = data?.data ?? []

  // Pré-remplir notes existantes
  useEffect(() => {
    if (eleves.length) {
      const init: Record<number, string> = {}
      eleves.forEach((n: any) => { if (n.note != null) init[n.eleve?.id ?? n.eleve_id] = String(n.note) })
      setNotes(init)
    }
  }, [eleves])

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = Object.entries(notes)
        .filter(([, v]) => v !== '')
        .map(([eleveId, note]) => ({ eleve_id: Number(eleveId), note: parseFloat(note) }))

      if (isOffline) {
        payload.forEach(p => {
          offlineStore.addNote({ compositionId, eleveId: p.eleve_id, note: p.note })
        })
        return { saved: payload.length, offline: true }
      }

      const { data } = await api.post('/notes/batch', {
        composition_id: compositionId,
        notes: payload,
      })
      return data
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      setSaved(true)
      qc.invalidateQueries({ queryKey: ['composition-notes', compositionId] })
      qc.invalidateQueries({ queryKey: ['dashboard-enseignant'] })
    },
    onError: (err: any) => Alert.alert('Erreur', err.message ?? 'Impossible d\'enregistrer les notes.'),
  })

  const noteCount = Object.values(notes).filter(v => v !== '').length
  const moyCalc   = noteCount > 0
    ? (Object.values(notes).filter(v => v !== '').reduce((s, v) => s + parseFloat(v), 0) / noteCount).toFixed(2)
    : null

  const renderItem = ({ item }: { item: any }) => {
    const eleve  = item.eleve ?? item
    const eleveId = eleve.id
    const val    = notes[eleveId] ?? ''
    const parsed = parseFloat(val)
    const appr   = val !== '' && !isNaN(parsed) ? getAppreciation(parsed) : null
    const isValid = val === '' || (!isNaN(parsed) && parsed >= 0 && parsed <= 20)

    return (
      <View style={[styles.eleveRow, !isValid && styles.eleveRowError]}>
        {/* Avatar */}
        <View style={[styles.avatar, { backgroundColor: eleve.sexe === 'F' ? '#FCE7F3' : '#DBEAFE' }]}>
          <Text style={[styles.avatarText, { color: eleve.sexe === 'F' ? '#9D174D' : '#1E3A8A' }]}>
            {eleve.prenom?.[0]}{eleve.nom?.[0]}
          </Text>
        </View>

        {/* Nom */}
        <View style={{ flex: 1 }}>
          <Text style={styles.eleveName} numberOfLines={1}>{eleve.nom} {eleve.prenom}</Text>
          <Text style={styles.elevemat}>{eleve.matricule}</Text>
        </View>

        {/* Saisie note */}
        <TextInput
          style={[styles.noteInput, !isValid && styles.noteInputError]}
          value={val}
          onChangeText={v => setNotes(p => ({ ...p, [eleveId]: v }))}
          keyboardType="decimal-pad"
          placeholder="/20"
          placeholderTextColor={Colors.gray[300]}
          maxLength={5}
          selectTextOnFocus
        />

        {/* Appréciation */}
        {appr && (
          <View style={[styles.apprBadge, { backgroundColor: appr.bg }]}>
            <Text style={[styles.apprText, { color: appr.text }]}>{appr.label}</Text>
          </View>
        )}
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { paddingTop: insets.top }]}>

      <Header
        title={composition?.matiere ?? 'Saisie des notes'}
        subtitle={composition ? `${composition.periode === 'trim1' ? '1er' : composition.periode === 'trim2' ? '2ème' : '3ème'} Trimestre · Coeff. ${composition.coefficient}` : undefined}
        showBack
        showMessages={false}
      />
      <OfflineBanner />

      {/* Stats rapides */}
      {(noteCount > 0 || eleves.length > 0) && (
        <View style={styles.statsBar}>
          <Text style={styles.statsText}>{noteCount}/{eleves.length} notes saisies</Text>
          {moyCalc && <Text style={styles.statsText}>Moy. provisoire : <Text style={{ fontWeight: '700', color: Colors.primary[700] }}>{moyCalc}/20</Text></Text>}
        </View>
      )}

      {isLoading ? (
        <View style={{ padding: Spacing[4], gap: Spacing[2] }}>
          {[...Array(8)].map((_, i) => <Skeleton key={i} height={64} />)}
        </View>
      ) : (
        <FlatList
          data={eleves}
          keyExtractor={item => String(item.eleve?.id ?? item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ItemSeparatorComponent={() => <View style={{ height: Spacing[2] }} />}
        />
      )}

      {/* Footer valider */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing[2] }]}>
        {saved ? (
          <View style={styles.savedBanner}>
            <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
            <Text style={styles.savedText}>Notes enregistrées {isOffline ? '(hors ligne)' : ''}</Text>
          </View>
        ) : (
          <Button
            title={mutation.isPending ? 'Enregistrement...' : `Valider ${noteCount} note(s)`}
            onPress={() => mutation.mutate()}
            loading={mutation.isPending}
            disabled={noteCount === 0}
            icon="save-outline"
          />
        )}
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: Colors.background },
  statsBar: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: Spacing[4], paddingVertical: Spacing[2],
    backgroundColor: Colors.primary[50], borderBottomWidth: 1, borderBottomColor: Colors.primary[100],
  },
  statsText:    { fontSize: 12, color: Colors.primary[800] },
  list:         { padding: Spacing[4], paddingBottom: 100 },
  eleveRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[3],
    backgroundColor: Colors.surface, borderRadius: BorderRadius.xl,
    padding: Spacing[3], borderWidth: 1, borderColor: Colors.border,
  },
  eleveRowError: { borderColor: Colors.error, backgroundColor: '#FEF2F2' },
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '700' },
  eleveName:  { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  elevemat:   { fontSize: 10, color: Colors.gray[400], marginTop: 1 },
  noteInput: {
    width: 56, height: 40,
    borderWidth: 2, borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    textAlign: 'center', fontSize: 16, fontWeight: '700',
    color: Colors.textPrimary, backgroundColor: Colors.gray[50],
  },
  noteInputError: { borderColor: Colors.error },
  apprBadge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: BorderRadius.full },
  apprText:  { fontSize: 9, fontWeight: '700' },
  footer: {
    padding: Spacing[4],
    backgroundColor: Colors.surface,
    borderTopWidth: 1, borderTopColor: Colors.border,
  },
  savedBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing[2], backgroundColor: '#F0FDF4',
    borderRadius: BorderRadius.xl, padding: Spacing[4],
    borderWidth: 2, borderColor: Colors.primary[200],
  },
  savedText: { fontSize: 15, fontWeight: '700', color: Colors.success },
})
