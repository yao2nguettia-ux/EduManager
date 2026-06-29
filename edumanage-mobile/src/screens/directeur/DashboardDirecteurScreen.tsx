// src/screens/directeur/DashboardDirecteurScreen.tsx
import React from 'react'
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, RefreshControl, Alert,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import api from '@/api/client'
import { Header } from '@/components/layout/Header'
import { Card, StatCard, OfflineBanner, Skeleton, Badge } from '@/components/ui'
import { Colors, Spacing, BorderRadius } from '@/utils/theme'

export function DashboardDirecteurScreen() {
  const insets = useSafeAreaInsets()
  const nav    = useNavigation<any>()
  const qc     = useQueryClient()

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['dashboard-directeur'],
    queryFn:  () => api.get('/dashboard/directeur').then(r => r.data.data),
    refetchInterval: 2 * 60_000,
  })

  const valider = useMutation({
    mutationFn: ({ ensId, classeId }: { ensId: number; classeId: number }) =>
      api.post(`/enseignants/${ensId}/valider`, { classe_id: classeId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dashboard-directeur'] })
    },
    onError: (err: any) => Alert.alert('Erreur', err.message ?? 'Impossible de valider.'),
  })

  const refuser = useMutation({
    mutationFn: ({ ensId, classeId }: { ensId: number; classeId: number }) =>
      api.post(`/enseignants/${ensId}/refuser`, { classe_id: classeId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dashboard-directeur'] })
    },
  })

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Header title={data?.ecole?.nom ?? 'Mon école'} subtitle={data?.ecole?.code} />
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
            {/* Carte école */}
            <View style={styles.ecoleCard}>
              <Text style={styles.ecoleLabel}>MON ÉCOLE</Text>
              <Text style={styles.ecoleNom}>{data?.ecole?.nom}</Text>
              <Text style={styles.ecoleMeta}>{data?.ecole?.code} · {data?.ecole?.circonscription}</Text>
            </View>

            {/* KPIs */}
            <View style={styles.statsGrid}>
              <StatCard icon="book-outline"         label="Classes"       value={data?.total_classes}   color="purple" />
              <StatCard icon="people-outline"        label="Élèves"        value={data?.total_eleves}    color="blue" />
              <StatCard icon="trending-up-outline"   label="Présence 30j"  value={data?.taux_presence != null ? `${data.taux_presence}%` : null} color="green" />
              <StatCard icon="alert-circle-outline"  label="En attente"    value={data?.enseignants_en_attente} color="amber" urgent={(data?.enseignants_en_attente ?? 0) > 0} />
            </View>

            {/* Affectations en attente */}
            {(data?.enseignants_en_attente ?? 0) > 0 && (
              <Card style={{ borderColor: '#FDE68A', borderWidth: 1.5 }}>
                <Text style={styles.sectionTitle}>⏳ Affectations à valider</Text>
                {data?.pending_enseignants?.map((aff: any) => (
                  <View key={aff.id} style={styles.affRow}>
                    <View style={styles.affAvatar}>
                      <Text style={styles.affAvatarText}>
                        {aff.enseignant?.prenom?.[0]}{aff.enseignant?.nom?.[0]}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.affNom}>{aff.enseignant?.nom} {aff.enseignant?.prenom}</Text>
                      <Text style={styles.affClasse}>Classe : {aff.classe?.niveau}</Text>
                    </View>
                    <View style={styles.affActions}>
                      <TouchableOpacity
                        onPress={() => valider.mutate({ ensId: aff.enseignant_id, classeId: aff.classe_id })}
                        style={styles.validateBtn}>
                        <Ionicons name="checkmark" size={16} color="#fff" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => Alert.alert('Refuser', 'Confirmer le refus ?', [
                          { text: 'Annuler', style: 'cancel' },
                          { text: 'Refuser', style: 'destructive', onPress: () => refuser.mutate({ ensId: aff.enseignant_id, classeId: aff.classe_id }) },
                        ])}
                        style={styles.refuseBtn}>
                        <Ionicons name="close" size={16} color={Colors.error} />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </Card>
            )}

            {/* Classes */}
            <Card>
              <Text style={styles.sectionTitle}>Mes classes</Text>
              {data?.classes?.map((c: any) => (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => nav.navigate('Eleves', { classeId: c.id, classeNiveau: c.niveau })}
                  style={styles.classeRow}>
                  <View style={[styles.classeIcon, { backgroundColor: Colors.primary[50] }]}>
                    <Text style={styles.classeIconText}>{c.niveau}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.classeNom}>
                      {c.niveau}
                      {c.enseignant_nom ? ` · ${c.enseignant_nom} ${c.enseignant_prenom}` : ' · Sans enseignant'}
                    </Text>
                    <Text style={styles.classeMeta}>{c.effectif} élèves</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    {c.taux_presence != null && (
                      <Badge
                        label={`${c.taux_presence}%`}
                        variant={c.taux_presence >= 85 ? 'green' : c.taux_presence >= 70 ? 'orange' : 'red'}
                        size="sm"
                      />
                    )}
                    {!c.enseignant_nom && <Badge label="Sans enseignant" variant="orange" size="sm" />}
                  </View>
                </TouchableOpacity>
              ))}
            </Card>

            {/* Actions rapides */}
            <View style={styles.actionsGrid}>
              {[
                { icon: 'restaurant-outline', label: 'Cantine', screen: 'Cantine' },
                { icon: 'cube-outline',       label: 'Kits',    screen: 'Kits' },
                { icon: 'people-outline',     label: 'Élèves',  screen: 'Eleves' },
                { icon: 'bar-chart-outline',  label: 'Rapports',screen: 'Rapports' },
              ].map(a => (
                <TouchableOpacity key={a.label} style={styles.actionBtn} onPress={() => nav.navigate(a.screen)}>
                  <Ionicons name={a.icon as any} size={24} color={Colors.primary[700]} />
                  <Text style={styles.actionLabel}>{a.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: Colors.background },
  scroll:      { padding: Spacing[4], gap: Spacing[3], paddingBottom: 80 },
  ecoleCard: {
    backgroundColor: Colors.primary[700], borderRadius: BorderRadius['2xl'], padding: Spacing[5],
  },
  ecoleLabel:  { fontSize: 10, fontWeight: '700', color: Colors.primary[300], letterSpacing: 1, textTransform: 'uppercase' },
  ecoleNom:    { fontSize: 20, fontWeight: '700', color: '#fff', marginTop: 4 },
  ecoleMeta:   { fontSize: 12, color: Colors.primary[300], marginTop: 2 },
  statsGrid:   { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2] },
  sectionTitle:{ fontSize: 13, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing[3] },
  affRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[3],
    paddingVertical: Spacing[3], borderTopWidth: 1, borderTopColor: '#FEF3C7',
  },
  affAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.primary[100], alignItems: 'center', justifyContent: 'center',
  },
  affAvatarText: { fontSize: 13, fontWeight: '700', color: Colors.primary[700] },
  affNom:        { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  affClasse:     { fontSize: 11, color: Colors.gray[500], marginTop: 2 },
  affActions:    { flexDirection: 'row', gap: Spacing[2] },
  validateBtn: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: Colors.primary[700], alignItems: 'center', justifyContent: 'center',
  },
  refuseBtn: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center',
  },
  classeRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[3],
    paddingVertical: Spacing[3], borderTopWidth: 1, borderTopColor: Colors.border,
  },
  classeIcon:     { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  classeIconText: { fontSize: 13, fontWeight: '800', color: Colors.primary[700] },
  classeNom:      { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  classeMeta:     { fontSize: 11, color: Colors.gray[400], marginTop: 2 },
  actionsGrid:    { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2] },
  actionBtn: {
    flex: 1, minWidth: '45%', alignItems: 'center', gap: Spacing[2],
    backgroundColor: Colors.surface, borderRadius: BorderRadius.xl,
    padding: Spacing[4], borderWidth: 1, borderColor: Colors.border,
  },
  actionLabel: { fontSize: 12, fontWeight: '600', color: Colors.gray[600] },
})
