// src/screens/enseignant/AppelScreen.tsx
import React, { useState, useEffect } from 'react'
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, Vibration,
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
import { Button, OfflineBanner, Skeleton, Badge } from '@/components/ui'
import { Colors, Spacing, BorderRadius } from '@/utils/theme'

interface EleveRow {
  id: number; matricule: string; nom: string; prenom: string; sexe: 'M' | 'F'
}

interface AppelState {
  present:  boolean
  justifie: boolean
  motif:    string
}

export function AppelScreen() {
  const insets    = useSafeAreaInsets()
  const route     = useRoute<any>()
  const nav       = useNavigation<any>()
  const qc        = useQueryClient()
  const { isOffline } = useNetworkStatus()
  const offlineStore  = useOfflineStore()

  const date = route.params?.date ?? new Date().toISOString().split('T')[0]

  const [appels, setAppels]   = useState<Record<number, AppelState>>({})
  const [saved,  setSaved]    = useState(false)

  // Récupérer la classeId du dashboard
  const { data: dashData } = useQuery({
    queryKey: ['dashboard-enseignant'],
    queryFn:  () => api.get('/dashboard/enseignant').then(r => r.data.data),
  })
  const classeId = dashData?.classe?.id

  // Charger les élèves (réseau ou cache local)
  const { data: eleves = [], isLoading } = useQuery<EleveRow[]>({
    queryKey: ['eleves-classe', classeId],
    queryFn: async () => {
      if (isOffline || !classeId) {
        return offlineStore.eleves
          .filter(e => e.classeId === classeId)
          .map(e => ({ id: e.id, matricule: e.matricule, nom: e.nom, prenom: e.prenom, sexe: e.sexe }))
      }
      const { data } = await api.get(`/classes/${classeId}/eleves`)
      // Mettre en cache localement
      offlineStore.setEleves(data.data.map((e: any) => ({
        id: e.id, matricule: e.matricule, nom: e.nom,
        prenom: e.prenom, sexe: e.sexe, classeId, statut: e.statut,
      })))
      return data.data
    },
    enabled: !!classeId,
  })

  // Vérifier appel existant
  const { data: existant } = useQuery({
    queryKey: ['appel-date', classeId, date],
    queryFn:  () => api.get(`/appels/${classeId}/${date}`).then(r => r.data),
    enabled:  !!classeId && !isOffline,
  })

  // Initialiser les états
  useEffect(() => {
    const init: Record<number, AppelState> = {}
    if (existant?.data?.length) {
      existant.data.forEach((a: any) => {
        init[a.eleve_id] = { present: a.present, justifie: a.justifie ?? false, motif: a.motif ?? '' }
      })
    } else {
      eleves.forEach(e => { init[e.id] = { present: true, justifie: false, motif: '' } })
    }
    setAppels(init)
  }, [eleves, existant])

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = eleves.map(e => ({
        eleve_id: e.id,
        present:  appels[e.id]?.present ?? true,
        justifie: appels[e.id]?.justifie ?? false,
        motif:    appels[e.id]?.motif || undefined,
      }))

      if (isOffline) {
        // Sauvegarder localement
        payload.forEach(a => {
          offlineStore.addAppel({
            eleveId:  a.eleve_id,
            classeId: classeId!,
            date,
            present:  a.present,
            justifie: a.justifie,
            motif:    a.motif,
          })
        })
        return { offline: true, count: payload.length }
      }

      const { data } = await api.post('/appels/batch', {
        classe_id: classeId,
        date,
        offline: false,
        appels: payload,
      })
      return data
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      setSaved(true)
      qc.invalidateQueries({ queryKey: ['dashboard-enseignant'] })
    },
    onError: (err: any) => {
      Alert.alert('Erreur', err.message ?? 'Impossible de valider l\'appel.')
    },
  })

  const toggle = (eleveId: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    setAppels(prev => ({
      ...prev,
      [eleveId]: { ...prev[eleveId], present: !prev[eleveId]?.present },
    }))
  }

  const nbPresents = Object.values(appels).filter(a => a.present).length
  const nbAbsents  = eleves.length - nbPresents

  const renderEleve = ({ item: eleve }: { item: EleveRow }) => {
    const state   = appels[eleve.id] ?? { present: true }
    const present = state.present
    return (
      <TouchableOpacity
        onPress={() => toggle(eleve.id)}
        style={[styles.eleveRow, !present && styles.eleveRowAbsent]}
        activeOpacity={0.8}>
        {/* Avatar */}
        <View style={[styles.avatar, { backgroundColor: eleve.sexe === 'F' ? '#FCE7F3' : '#DBEAFE' }]}>
          <Text style={[styles.avatarText, { color: eleve.sexe === 'F' ? '#9D174D' : '#1E3A8A' }]}>
            {eleve.prenom[0]}{eleve.nom[0]}
          </Text>
        </View>
        {/* Infos */}
        <View style={{ flex: 1 }}>
          <Text style={styles.eleveName}>{eleve.nom} {eleve.prenom}</Text>
          <Text style={styles.eleveMat}>{eleve.matricule}</Text>
        </View>
        {/* Badge */}
        <View style={[styles.presenceBadge, present ? styles.presentBadge : styles.absentBadge]}>
          <Ionicons
            name={present ? 'checkmark' : 'close'}
            size={14}
            color={present ? Colors.success : Colors.error}
          />
          <Text style={[styles.presenceText, { color: present ? Colors.success : Colors.error }]}>
            {present ? 'Présent' : 'Absent'}
          </Text>
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Header title={`Appel du ${date}`} showBack showMessages={false} />
      <OfflineBanner />

      {/* Résumé */}
      <View style={styles.summary}>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryNumber, { color: Colors.success }]}>{nbPresents}</Text>
          <Text style={styles.summaryLabel}>Présents</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryNumber, { color: Colors.error }]}>{nbAbsents}</Text>
          <Text style={styles.summaryLabel}>Absents</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryNumber, { color: Colors.gray[600] }]}>{eleves.length}</Text>
          <Text style={styles.summaryLabel}>Total</Text>
        </View>
      </View>

      <Text style={styles.hint}>Appuyez sur un élève pour basculer présent/absent</Text>

      {/* Liste élèves */}
      {isLoading ? (
        <View style={{ padding: Spacing[4], gap: Spacing[2] }}>
          {[...Array(8)].map((_, i) => <Skeleton key={i} height={64} />)}
        </View>
      ) : (
        <FlatList
          data={eleves}
          keyExtractor={e => String(e.id)}
          renderItem={renderEleve}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ height: Spacing[2] }} />}
        />
      )}

      {/* Bouton valider fixe */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing[4] }]}>
        {saved ? (
          <View style={styles.savedBtn}>
            <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
            <Text style={styles.savedText}>
              Appel enregistré{isOffline ? ' (hors ligne)' : ''}
            </Text>
          </View>
        ) : (
          <Button
            title={mutation.isPending ? 'Enregistrement...' : `Valider l'appel (${eleves.length} élèves)`}
            onPress={() => mutation.mutate()}
            loading={mutation.isPending}
            icon="checkmark-circle-outline"
          />
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  summary: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface,
    marginHorizontal: Spacing[4], marginTop: Spacing[3],
    borderRadius: BorderRadius.xl, padding: Spacing[4],
    borderWidth: 1, borderColor: Colors.border,
  },
  summaryItem:   { flex: 1, alignItems: 'center' },
  summaryNumber: { fontSize: 28, fontWeight: '800' },
  summaryLabel:  { fontSize: 11, color: Colors.gray[500], fontWeight: '500' },
  summaryDivider:{ width: 1, height: 36, backgroundColor: Colors.border },
  hint: {
    fontSize: 11, color: Colors.gray[400], textAlign: 'center',
    paddingHorizontal: Spacing[4], marginTop: Spacing[2], marginBottom: Spacing[1],
  },
  list: { padding: Spacing[4], paddingBottom: 100 },
  eleveRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[3],
    backgroundColor: Colors.surface, borderRadius: BorderRadius.xl,
    padding: Spacing[3], borderWidth: 1, borderColor: Colors.border,
  },
  eleveRowAbsent: { backgroundColor: '#FFF5F5', borderColor: '#FECACA' },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText:  { fontSize: 14, fontWeight: '700' },
  eleveName:   { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  eleveMat:    { fontSize: 11, color: Colors.gray[400], marginTop: 1 },
  presenceBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: Spacing[3], paddingVertical: Spacing[1],
    borderRadius: BorderRadius.full,
  },
  presentBadge: { backgroundColor: '#F0FDF4' },
  absentBadge:  { backgroundColor: '#FEF2F2' },
  presenceText: { fontSize: 12, fontWeight: '600' },
  footer: {
    padding: Spacing[4],
    backgroundColor: Colors.surface,
    borderTopWidth: 1, borderTopColor: Colors.border,
  },
  savedBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing[2], backgroundColor: '#F0FDF4',
    borderRadius: BorderRadius.xl, padding: Spacing[4],
    borderWidth: 2, borderColor: Colors.primary[200],
  },
  savedText: { fontSize: 15, fontWeight: '700', color: Colors.success },
})
