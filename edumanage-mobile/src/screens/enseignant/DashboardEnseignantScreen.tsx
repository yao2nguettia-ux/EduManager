// src/screens/enseignant/DashboardEnseignantScreen.tsx
import React from 'react'
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, RefreshControl,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import api from '@/api/client'
import { Header } from '@/components/layout/Header'
import { Card, StatCard, Badge, OfflineBanner, Skeleton, EmptyState } from '@/components/ui'
import { Colors, Spacing, BorderRadius, Typography } from '@/utils/theme'

export function DashboardEnseignantScreen() {
  const insets = useSafeAreaInsets()
  const nav    = useNavigation<any>()
  const today  = new Date().toISOString().split('T')[0]

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['dashboard-enseignant'],
    queryFn: () => api.get('/dashboard/enseignant').then(r => r.data.data),
    refetchInterval: 60_000,
  })

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Header
        title="Ma classe"
        subtitle={data?.classe ? `${data.classe.niveau} · ${data.classe.ecole_nom}` : undefined}
      />
      <OfflineBanner />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.primary[600]} />}>

        {isLoading ? (
          <View style={{ gap: Spacing[3] }}>
            <Skeleton height={100} />
            <Skeleton height={80} />
            <Skeleton height={60} />
          </View>
        ) : !data?.classe ? (
          <EmptyState icon="school-outline" message="Aucune classe affectée cette année." />
        ) : (
          <>
            {/* Carte classe */}
            <View style={styles.classeCard}>
              <Text style={styles.classeLabel}>MA CLASSE</Text>
              <Text style={styles.classeNiveau}>{data.classe.niveau}</Text>
              <Text style={styles.classeEcole}>{data.classe.ecole_nom} · {data.total_eleves} élèves</Text>
            </View>

            {/* Bouton appel du jour */}
            <TouchableOpacity
              onPress={() => nav.navigate('Appel', { date: today })}
              style={[
                styles.appelBtn,
                data.appel_fait_aujourd_hui ? styles.appelBtnDone : styles.appelBtnTodo,
              ]}
              activeOpacity={0.85}>
              <Ionicons
                name={data.appel_fait_aujourd_hui ? 'checkmark-circle' : 'clipboard-outline'}
                size={24}
                color={data.appel_fait_aujourd_hui ? Colors.success : '#fff'}
              />
              <View>
                <Text style={[
                  styles.appelBtnText,
                  { color: data.appel_fait_aujourd_hui ? Colors.success : '#fff' },
                ]}>
                  {data.appel_fait_aujourd_hui ? 'Appel fait aujourd\'hui' : 'Faire l\'appel maintenant'}
                </Text>
                <Text style={[
                  styles.appelBtnSub,
                  { color: data.appel_fait_aujourd_hui ? Colors.primary[600] : 'rgba(255,255,255,0.7)' },
                ]}>
                  {today}
                </Text>
              </View>
              {!data.appel_fait_aujourd_hui && (
                <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.7)" style={{ marginLeft: 'auto' }} />
              )}
            </TouchableOpacity>

            {/* Stats du jour */}
            <View style={styles.statsRow}>
              <StatCard icon="person-add-outline"   label="Présents"     value={data.presents_aujourd_hui}  color="green"  small />
              <StatCard icon="person-remove-outline" label="Absents"      value={data.absents_aujourd_hui}   color="red"    small />
              <StatCard icon="trending-up-outline"   label="Moy. classe"  value={data.moyenne_classe ? `${data.moyenne_classe}/20` : '—'} color="blue" small />
            </View>

            {/* Compositions à noter */}
            {(data.compositions_en_attente?.length ?? 0) > 0 && (
              <Card>
                <Text style={styles.sectionTitle}>📝 Notes à saisir</Text>
                {data.compositions_en_attente.map((c: any) => (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => nav.navigate('SaisieNotes', { compositionId: c.id })}
                    style={styles.compositionRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.compositionMatiere}>{c.matiere}</Text>
                      <Text style={styles.compositionMeta}>
                        {c.periode === 'trim1' ? '1er Trim.' : c.periode === 'trim2' ? '2ème Trim.' : '3ème Trim.'}
                        {' · '}Coeff. {c.coefficient}
                        {' · '}<Text style={{ color: Colors.warning }}>{c.eleves_sans_note} sans note</Text>
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={Colors.gray[300]} />
                  </TouchableOpacity>
                ))}
              </Card>
            )}

            {/* Élèves à risque */}
            {(data.eleves_risque?.length ?? 0) > 0 && (
              <Card style={{ borderColor: '#FECACA', borderWidth: 1 }}>
                <Text style={[styles.sectionTitle, { color: Colors.error }]}>
                  ⚠️ Élèves à risque ({data.eleves_risque.length})
                </Text>
                {data.eleves_risque.slice(0, 5).map((e: any) => (
                  <TouchableOpacity
                    key={e.id}
                    onPress={() => nav.navigate('EleveFiche', { eleveId: e.id })}
                    style={styles.risqueRow}>
                    <View style={styles.risqueAvatar}>
                      <Text style={styles.risqueAvatarText}>{e.prenom?.[0]}{e.nom?.[0]}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.risqueNom}>{e.prenom} {e.nom}</Text>
                      <Text style={styles.risqueMeta}>{e.nb_absences} absences · {e.taux_presence}% présence</Text>
                    </View>
                    <Badge label={`${e.taux_presence}%`} variant="red" size="sm" />
                  </TouchableOpacity>
                ))}
              </Card>
            )}

            {/* Actions rapides */}
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => nav.navigate('Notes')}>
                <Ionicons name="book-outline" size={22} color={Colors.primary[700]} />
                <Text style={styles.actionLabel}>Compositions</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={() => nav.navigate('Eleves')}>
                <Ionicons name="people-outline" size={22} color={Colors.primary[700]} />
                <Text style={styles.actionLabel}>Mes élèves</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={() => nav.navigate('Rapports')}>
                <Ionicons name="bar-chart-outline" size={22} color={Colors.primary[700]} />
                <Text style={styles.actionLabel}>Rapports</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll:    { padding: Spacing[4], gap: Spacing[3], paddingBottom: Spacing[10] },

  classeCard: {
    backgroundColor: '#2563EB',
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[5],
  },
  classeLabel:  { fontSize: 10, fontWeight: '600', color: 'rgba(255,255,255,0.6)', letterSpacing: 1, textTransform: 'uppercase' },
  classeNiveau: { fontSize: 40, fontWeight: '800', color: '#fff', lineHeight: 48 },
  classeEcole:  { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 2 },

  appelBtn: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[3],
    padding: Spacing[4], borderRadius: BorderRadius['2xl'],
  },
  appelBtnTodo: { backgroundColor: Colors.primary[700] },
  appelBtnDone: { backgroundColor: Colors.primary[50], borderWidth: 2, borderColor: Colors.primary[200] },
  appelBtnText: { fontSize: 15, fontWeight: '700' },
  appelBtnSub:  { fontSize: 12, marginTop: 2 },

  statsRow: { flexDirection: 'row', gap: Spacing[2] },

  sectionTitle: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing[3] },

  compositionRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: Spacing[3],
    borderTopWidth: 1, borderTopColor: Colors.border,
  },
  compositionMatiere: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  compositionMeta:    { fontSize: 11, color: Colors.gray[500], marginTop: 2 },

  risqueRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[3],
    paddingVertical: Spacing[2],
    borderTopWidth: 1, borderTopColor: '#FEE2E2',
  },
  risqueAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center',
  },
  risqueAvatarText: { fontSize: 12, fontWeight: '700', color: Colors.error },
  risqueNom:        { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  risqueMeta:       { fontSize: 11, color: Colors.gray[500] },

  actionsRow: { flexDirection: 'row', gap: Spacing[3] },
  actionBtn: {
    flex: 1, alignItems: 'center', gap: Spacing[2],
    backgroundColor: Colors.surface, borderRadius: BorderRadius.xl,
    padding: Spacing[4], borderWidth: 1, borderColor: Colors.border,
  },
  actionLabel: { fontSize: 11, fontWeight: '600', color: Colors.gray[600] },
})
