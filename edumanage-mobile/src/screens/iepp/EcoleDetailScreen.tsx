// src/screens/iepp/EcoleDetailScreen.tsx
import React from 'react'
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, RefreshControl, Linking,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRoute, useNavigation } from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import api from '@/api/client'
import { Header } from '@/components/layout/Header'
import { Card, StatCard, OfflineBanner, Skeleton, Badge } from '@/components/ui'
import { Colors, Spacing, BorderRadius } from '@/utils/theme'

export function EcoleDetailScreen() {
  const insets = useSafeAreaInsets()
  const route  = useRoute<any>()
  const nav    = useNavigation<any>()
  const { ecoleId } = route.params

  const { data: ecole, isLoading: loadEcole, refetch, isRefetching } = useQuery({
    queryKey: ['ecole', ecoleId],
    queryFn: () => api.get(`/ecoles/${ecoleId}`).then(r => r.data.data),
  })

  const { data: stats } = useQuery({
    queryKey: ['ecole-stats', ecoleId],
    queryFn: () => api.get(`/ecoles/${ecoleId}/stats`).then(r => r.data.data),
  })

  const { data: classesData } = useQuery({
    queryKey: ['ecole-classes', ecoleId],
    queryFn: () => api.get(`/ecoles/${ecoleId}/classes`).then(r => r.data.data),
  })

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Header
        title={ecole?.nom ?? 'École'}
        subtitle={ecole?.code}
        showBack
      />
      <OfflineBanner />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.primary[600]} />}>

        {loadEcole ? (
          <View style={{ gap: Spacing[3] }}>
            {[...Array(5)].map((_, i) => <Skeleton key={i} height={60} />)}
          </View>
        ) : (
          <>
            {/* Carte identité école */}
            <View style={styles.identiteCard}>
              <View style={styles.identiteHeader}>
                <View>
                  <Text style={styles.identiteCode}>{ecole?.code}</Text>
                  <Text style={styles.identiteNom}>{ecole?.nom}</Text>
                </View>
                <Badge
                  label={ecole?.statut === 'active' ? 'Active' : 'Inactive'}
                  variant={ecole?.statut === 'active' ? 'green' : 'gray'}
                />
              </View>
              <View style={styles.identiteMeta}>
                <View style={styles.metaItem}>
                  <Ionicons name="location-outline" size={14} color={Colors.primary[300]} />
                  <Text style={styles.metaText}>{ecole?.circonscription} · {ecole?.region?.nom}</Text>
                </View>
                {ecole?.telephone && (
                  <TouchableOpacity
                    style={styles.metaItem}
                    onPress={() => Linking.openURL(`tel:${ecole.telephone}`)}>
                    <Ionicons name="call-outline" size={14} color={Colors.primary[300]} />
                    <Text style={[styles.metaText, { textDecorationLine: 'underline' }]}>{ecole.telephone}</Text>
                  </TouchableOpacity>
                )}
                {ecole?.adresse && (
                  <View style={styles.metaItem}>
                    <Ionicons name="home-outline" size={14} color={Colors.primary[300]} />
                    <Text style={styles.metaText}>{ecole.adresse}</Text>
                  </View>
                )}
              </View>
            </View>

            {/* Stats */}
            {stats && (
              <View style={styles.statsGrid}>
                <StatCard icon="grid-outline"    label="Classes"       value={stats.total_classes}     color="blue" />
                <StatCard icon="people-outline"  label="Élèves"        value={stats.total_eleves}      color="purple" />
                <StatCard icon="woman-outline"   label="Filles"        value={stats.filles}            color="orange" />
                <StatCard icon="man-outline"     label="Garçons"       value={stats.garcons}           color="blue" />
                <StatCard icon="person-outline"  label="Enseignants"   value={stats.total_enseignants} color="green" />
                <StatCard icon="trending-up-outline" label="Présence 30j" value={stats.taux_presence_30j != null ? `${stats.taux_presence_30j}%` : null} color={stats.taux_presence_30j >= 85 ? 'green' : stats.taux_presence_30j >= 70 ? 'orange' : 'red'} />
              </View>
            )}

            {/* Classes */}
            {classesData?.length > 0 && (
              <Card>
                <Text style={styles.sectionTitle}>Classes</Text>
                {classesData.map((c: any) => (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => nav.navigate('Eleves', { classeId: c.id, classeNiveau: c.niveau })}
                    style={styles.classeRow}>
                    <View style={styles.classeNiveauBadge}>
                      <Text style={styles.classeNiveauText}>{c.niveau}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.classeLabel}>{c.niveau} — {c.eleves_count ?? 0} élèves</Text>
                      <Text style={styles.classeMeta}>{c.annee_scolaire}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={Colors.gray[300]} />
                  </TouchableOpacity>
                ))}
              </Card>
            )}

            {/* Rapports */}
            <Card>
              <Text style={styles.sectionTitle}>Rapports</Text>
              {['trim1', 'trim2', 'trim3'].map(p => (
                <TouchableOpacity
                  key={p}
                  style={styles.rapportRow}
                  onPress={() => {
                    const url = `${require('@/api/client').default.defaults.baseURL}/rapports/ecole/${ecoleId}?periode=${p}`
                    Linking.openURL(url)
                  }}>
                  <Ionicons name="document-text-outline" size={18} color={Colors.primary[600]} />
                  <Text style={styles.rapportLabel}>
                    Rapport {p === 'trim1' ? '1er' : p === 'trim2' ? '2ème' : '3ème'} Trimestre (PDF)
                  </Text>
                  <Ionicons name="download-outline" size={16} color={Colors.gray[400]} />
                </TouchableOpacity>
              ))}
            </Card>
          </>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll:    { padding: Spacing[4], gap: Spacing[3], paddingBottom: 80 },
  identiteCard: {
    backgroundColor: Colors.primary[800],
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[5],
    gap: Spacing[3],
  },
  identiteHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  identiteCode:    { fontSize: 12, fontWeight: '700', color: Colors.primary[300], letterSpacing: 1 },
  identiteNom:     { fontSize: 18, fontWeight: '700', color: '#fff', marginTop: 4, maxWidth: '85%' },
  identiteMeta:    { gap: Spacing[2] },
  metaItem:        { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  metaText:        { fontSize: 12, color: Colors.primary[200] },
  statsGrid:       { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2] },
  sectionTitle:    { fontSize: 13, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing[3] },
  classeRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[3],
    paddingVertical: Spacing[3],
    borderTopWidth: 1, borderTopColor: Colors.border,
  },
  classeNiveauBadge: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: Colors.primary[50],
    alignItems: 'center', justifyContent: 'center',
  },
  classeNiveauText: { fontSize: 12, fontWeight: '800', color: Colors.primary[700] },
  classeLabel:      { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  classeMeta:       { fontSize: 11, color: Colors.gray[400], marginTop: 2 },
  rapportRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[3],
    paddingVertical: Spacing[3],
    borderTopWidth: 1, borderTopColor: Colors.border,
  },
  rapportLabel: { flex: 1, fontSize: 13, color: Colors.textPrimary },
})
