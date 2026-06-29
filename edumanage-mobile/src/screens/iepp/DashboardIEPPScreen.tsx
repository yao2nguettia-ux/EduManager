// src/screens/iepp/DashboardIEPPScreen.tsx
import React from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import api from '@/api/client'
import { Header } from '@/components/layout/Header'
import { StatCard, OfflineBanner, Card, Skeleton, Badge } from '@/components/ui'
import { Colors, Spacing, BorderRadius } from '@/utils/theme'

export function DashboardIEPPScreen() {
  const insets = useSafeAreaInsets()
  const nav    = useNavigation<any>()
  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['dashboard-iepp'],
    queryFn: () => api.get('/dashboard/iepp').then(r => r.data.data),
    refetchInterval: 5 * 60_000,
  })

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Header title="Tableau de bord IEPP" />
      <OfflineBanner />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.primary[600]} />}>

        {isLoading ? (
          <View style={{ gap: Spacing[3] }}>
            {[...Array(6)].map((_, i) => <Skeleton key={i} height={60} />)}
          </View>
        ) : (
          <>
            {/* Stats */}
            <View style={styles.statsGrid}>
              <StatCard icon="school-outline"     label="Écoles actives"   value={data?.ecoles_actives}    color="blue" />
              <StatCard icon="people-outline"     label="Enseignants"      value={data?.total_enseignants} color="green" />
              <StatCard icon="person-outline"     label="Élèves"           value={data?.total_eleves}      color="purple" />
              <StatCard icon="trending-up-outline" label="Taux présence"   value={data?.taux_presence_moyen != null ? `${data.taux_presence_moyen}%` : null} color="orange" />
            </View>

            {/* Répartition */}
            <Card>
              <Text style={styles.sectionTitle}>Répartition par genre</Text>
              <View style={styles.genderRow}>
                <View style={styles.genderItem}>
                  <View style={[styles.genderDot, { backgroundColor: '#EC4899' }]} />
                  <Text style={styles.genderLabel}>Filles</Text>
                  <Text style={styles.genderValue}>{data?.filles ?? 0}</Text>
                </View>
                <View style={styles.genderItem}>
                  <View style={[styles.genderDot, { backgroundColor: '#3B82F6' }]} />
                  <Text style={styles.genderLabel}>Garçons</Text>
                  <Text style={styles.genderValue}>{data?.garcons ?? 0}</Text>
                </View>
              </View>
            </Card>

            {/* Liste écoles */}
            <Text style={styles.listTitle}>Mes écoles</Text>
            {data?.ecoles?.map((ecole: any) => {
              const taux     = ecole.taux_presence ?? 0
              const variant  = taux >= 85 ? 'green' : taux >= 70 ? 'orange' : 'red'
              return (
                <TouchableOpacity
                  key={ecole.id}
                  onPress={() => nav.navigate('EcoleDetail', { ecoleId: ecole.id })}
                  style={styles.ecoleRow}
                  activeOpacity={0.8}>
                  <View style={styles.ecoleInfo}>
                    <Text style={styles.ecoleNom} numberOfLines={1}>{ecole.nom}</Text>
                    <Text style={styles.ecoleMeta}>{ecole.code} · {ecole.effectif ?? 0} élèves</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing[2] }}>
                    {taux > 0 && <Badge label={`${taux}%`} variant={variant} size="sm" />}
                    <Ionicons name="chevron-forward" size={16} color={Colors.gray[300]} />
                  </View>
                </TouchableOpacity>
              )
            })}
          </>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: Colors.background },
  scroll:      { padding: Spacing[4], gap: Spacing[3], paddingBottom: 80 },
  statsGrid:   { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2] },
  sectionTitle:{ fontSize: 13, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing[3] },
  genderRow:   { flexDirection: 'row', gap: Spacing[8] },
  genderItem:  { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  genderDot:   { width: 10, height: 10, borderRadius: 5 },
  genderLabel: { fontSize: 13, color: Colors.gray[600] },
  genderValue: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  listTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  ecoleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, borderRadius: BorderRadius.xl,
    padding: Spacing[4], borderWidth: 1, borderColor: Colors.border,
  },
  ecoleInfo:  { flex: 1, marginRight: Spacing[3] },
  ecoleNom:   { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  ecoleMeta:  { fontSize: 12, color: Colors.gray[500], marginTop: 2 },
})
