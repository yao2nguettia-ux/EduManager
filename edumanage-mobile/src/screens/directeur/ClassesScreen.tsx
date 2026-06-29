// src/screens/directeur/ClassesScreen.tsx
import React from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import api from '@/api/client'
import { Header } from '@/components/layout/Header'
import { OfflineBanner, Skeleton, Badge, EmptyState } from '@/components/ui'
import { Colors, Spacing, BorderRadius } from '@/utils/theme'

export function ClassesScreen() {
  const insets = useSafeAreaInsets()
  const nav    = useNavigation<any>()

  const { data: classes = [], isLoading } = useQuery<any[]>({
    queryKey: ['classes-directeur'],
    queryFn: () => api.get('/classes?per_page=50').then(r => r.data.data),
  })

  const renderItem = ({ item: c }: { item: any }) => (
    <TouchableOpacity
      onPress={() => nav.navigate('Eleves', { classeId: c.id, classeNiveau: c.niveau })}
      style={styles.card}
      activeOpacity={0.8}>
      <View style={styles.niveauBadge}>
        <Text style={styles.niveauText}>{c.niveau}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.classeTitle}>{c.niveau}</Text>
        <Text style={styles.enseignant}>
          {c.enseignant_actuel
            ? `${c.enseignant_actuel.nom} ${c.enseignant_actuel.prenom}`
            : 'Aucun enseignant'}
        </Text>
        <Text style={styles.meta}>
          {c.eleves_count ?? 0} élèves · {c.annee_scolaire}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.gray[300]} />
    </TouchableOpacity>
  )

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Header title="Mes classes" />
      <OfflineBanner />
      {isLoading
        ? <View style={{ padding: Spacing[4], gap: Spacing[2] }}>{[...Array(6)].map((_, i) => <Skeleton key={i} height={72} />)}</View>
        : (
          <FlatList
            data={classes}
            keyExtractor={c => String(c.id)}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            ItemSeparatorComponent={() => <View style={{ height: Spacing[2] }} />}
            ListEmptyComponent={<EmptyState icon="book-outline" message="Aucune classe trouvée." />}
          />
        )
      }
    </View>
  )
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: Colors.background },
  list:        { padding: Spacing[4], paddingBottom: 80 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[3],
    backgroundColor: Colors.surface, borderRadius: BorderRadius.xl,
    padding: Spacing[4], borderWidth: 1, borderColor: Colors.border,
  },
  niveauBadge: {
    width: 52, height: 52, borderRadius: 14,
    backgroundColor: Colors.primary[50],
    alignItems: 'center', justifyContent: 'center',
  },
  niveauText:   { fontSize: 14, fontWeight: '800', color: Colors.primary[700] },
  classeTitle:  { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  enseignant:   { fontSize: 12, color: Colors.gray[500], marginTop: 2 },
  meta:         { fontSize: 11, color: Colors.gray[400], marginTop: 1 },
})
