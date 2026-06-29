// src/screens/enseignant/CompositionsScreen.tsx
import React, { useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import api from '@/api/client'
import { Header } from '@/components/layout/Header'
import { OfflineBanner, EmptyState, Skeleton, Badge } from '@/components/ui'
import { Colors, Spacing, BorderRadius } from '@/utils/theme'

const PERIODE_COLORS: Record<string, { bg: string; text: string }> = {
  trim1: { bg: '#DBEAFE', text: '#1E40AF' },
  trim2: { bg: '#EDE9FE', text: '#6D28D9' },
  trim3: { bg: '#DCFCE7', text: '#15803D' },
}
const PERIODE_LABELS: Record<string, string> = {
  trim1: '1er Trimestre', trim2: '2ème Trimestre', trim3: '3ème Trimestre',
}

export function CompositionsScreen() {
  const insets = useSafeAreaInsets()
  const nav    = useNavigation<any>()
  const [periode, setPeriode] = useState<string | null>(null)

  const { data: dashData } = useQuery({
    queryKey: ['dashboard-enseignant'],
    queryFn: () => api.get('/dashboard/enseignant').then(r => r.data.data),
  })
  const classeId = dashData?.classe?.id

  const { data: compositions = [], isLoading } = useQuery<any[]>({
    queryKey: ['compositions', classeId, periode],
    queryFn: async () => {
      const params = new URLSearchParams({ classe_id: String(classeId) })
      if (periode) params.set('periode', periode)
      const { data } = await api.get(`/compositions?${params}`)
      return data.data
    },
    enabled: !!classeId,
  })

  const renderItem = ({ item: c }: { item: any }) => {
    const pc = PERIODE_COLORS[c.periode] ?? PERIODE_COLORS.trim1
    return (
      <TouchableOpacity
        onPress={() => nav.navigate('SaisieNotes', { compositionId: c.id })}
        style={styles.compCard}
        activeOpacity={0.8}>
        <View style={[styles.periodeTag, { backgroundColor: pc.bg }]}>
          <Text style={[styles.periodeText, { color: pc.text }]}>{PERIODE_LABELS[c.periode]}</Text>
        </View>
        <Text style={styles.matiere}>{c.matiere}</Text>
        <Text style={styles.titre}>{c.titre}</Text>
        <View style={styles.compFooter}>
          <Text style={styles.compMeta}>Coeff. {c.coefficient} · /{c.bareme}</Text>
          {c.notes_count !== undefined && (
            <Badge
              label={`${c.notes_count} notes`}
              variant={c.notes_count === 0 ? 'orange' : 'green'}
              size="sm"
            />
          )}
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.gray[300]} style={styles.chevron} />
      </TouchableOpacity>
    )
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Header title="Compositions" />
      <OfflineBanner />

      {/* Filtres période */}
      <View style={styles.filterRow}>
        {[null, 'trim1', 'trim2', 'trim3'].map(p => (
          <TouchableOpacity
            key={p ?? 'all'}
            onPress={() => setPeriode(p)}
            style={[styles.filterBtn, periode === p && styles.filterBtnActive]}>
            <Text style={[styles.filterText, periode === p && styles.filterTextActive]}>
              {p === null ? 'Tous' : p === 'trim1' ? 'Trim. 1' : p === 'trim2' ? 'Trim. 2' : 'Trim. 3'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <View style={{ padding: Spacing[4], gap: Spacing[2] }}>
          {[...Array(5)].map((_, i) => <Skeleton key={i} height={96} />)}
        </View>
      ) : (
        <FlatList
          data={compositions}
          keyExtractor={c => String(c.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<EmptyState icon="book-outline" message="Aucune composition pour cette période." />}
          ItemSeparatorComponent={() => <View style={{ height: Spacing[2] }} />}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container:  { flex: 1, backgroundColor: Colors.background },
  filterRow: {
    flexDirection: 'row', gap: Spacing[2],
    padding: Spacing[4], paddingBottom: Spacing[2],
  },
  filterBtn: {
    flex: 1, paddingVertical: Spacing[2],
    borderRadius: BorderRadius.lg, borderWidth: 1,
    borderColor: Colors.border, alignItems: 'center',
    backgroundColor: Colors.surface,
  },
  filterBtnActive: { backgroundColor: Colors.primary[700], borderColor: Colors.primary[700] },
  filterText:      { fontSize: 12, fontWeight: '500', color: Colors.gray[500] },
  filterTextActive:{ color: '#fff' },
  list:            { padding: Spacing[4], paddingBottom: 80 },
  compCard: {
    backgroundColor: Colors.surface, borderRadius: BorderRadius.xl,
    padding: Spacing[4], borderWidth: 1, borderColor: Colors.border,
    position: 'relative',
  },
  periodeTag:  { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginBottom: Spacing[2] },
  periodeText: { fontSize: 10, fontWeight: '700' },
  matiere:     { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  titre:       { fontSize: 13, color: Colors.gray[500], marginTop: 2 },
  compFooter:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing[3] },
  compMeta:    { fontSize: 12, color: Colors.gray[400] },
  chevron:     { position: 'absolute', right: Spacing[4], top: '50%' },
})
