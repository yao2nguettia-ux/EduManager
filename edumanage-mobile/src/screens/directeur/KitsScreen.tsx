// src/screens/directeur/KitsScreen.tsx
import React, { useState } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, TextInput,
  StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import api from '@/api/client'
import { useAuthStore } from '@/stores/authStore'
import { Header } from '@/components/layout/Header'
import { Card, Button, OfflineBanner, Skeleton, EmptyState } from '@/components/ui'
import { Colors, Spacing, BorderRadius } from '@/utils/theme'

export function KitsScreen() {
  const insets  = useSafeAreaInsets()
  const qc      = useQueryClient()
  const user    = useAuthStore(s => s.user)
  const ecoleId = user?.ecole_id
  const [tab, setTab]   = useState<'inventaire' | 'reception'>('inventaire')
  const [form, setForm] = useState({ article: '', quantite_recue: '', observations: '' })

  const { data, isLoading } = useQuery({
    queryKey: ['kits', ecoleId],
    queryFn: () => api.get(`/kits/${ecoleId}`).then(r => r.data),
    enabled: !!ecoleId,
  })

  const reception = useMutation({
    mutationFn: () => api.post('/kits', {
      ecole_id:       ecoleId,
      article:        form.article,
      quantite_recue: Number(form.quantite_recue),
      observations:   form.observations || undefined,
      date_reception: new Date().toISOString().split('T')[0],
    }),
    onSuccess: () => {
      Alert.alert('✅', 'Réception enregistrée.')
      setForm({ article: '', quantite_recue: '', observations: '' })
      setTab('inventaire')
      qc.invalidateQueries({ queryKey: ['kits', ecoleId] })
    },
    onError: (err: any) => Alert.alert('Erreur', err.message ?? 'Impossible d\'enregistrer.'),
  })

  const distribuer = (kitArticle: string, disponible: number) => {
    Alert.prompt(
      'Distribution',
      `Article: ${kitArticle}\nDisponible: ${disponible}\n\nQuantité à distribuer:`,
      async (qteStr) => {
        const qte = parseInt(qteStr ?? '0')
        if (!qte || qte <= 0 || qte > disponible) {
          Alert.alert('Erreur', `Quantité invalide (max: ${disponible})`)
          return
        }
        // On doit passer par le premier kit de cet article
        const lignes = data?.details?.filter((k: any) => k.article === kitArticle)
        const kitId  = lignes?.[0]?.id
        if (!kitId) return
        try {
          await api.post(`/kits/${kitId}/distribuer`, {
            quantite: qte,
            date_distribution: new Date().toISOString().split('T')[0],
          })
          qc.invalidateQueries({ queryKey: ['kits', ecoleId] })
          Alert.alert('✅', `${qte} ${kitArticle} distribué(s).`)
        } catch (err: any) {
          Alert.alert('Erreur', err.message ?? 'Erreur.')
        }
      },
      'plain-text',
      '',
      'number-pad'
    )
  }

  const renderInventaire = ({ item }: { item: any }) => {
    const pct  = item.total_recu > 0 ? Math.round((item.total_distribue / item.total_recu) * 100) : 0
    const dispo = item.disponible
    return (
      <View style={styles.kitCard}>
        <View style={styles.kitHeader}>
          <Text style={styles.kitArticle} numberOfLines={1}>{item.article}</Text>
          <View style={[styles.dispoBadge, { backgroundColor: dispo > 0 ? '#DCFCE7' : '#FEE2E2' }]}>
            <Text style={[styles.dispoText, { color: dispo > 0 ? '#15803D' : '#991B1B' }]}>
              {dispo > 0 ? `${dispo} dispo.` : 'Épuisé'}
            </Text>
          </View>
        </View>

        <View style={styles.kitMeta}>
          <Text style={styles.kitMetaText}>Reçu: {item.total_recu}</Text>
          <Text style={styles.kitMetaText}>Distribué: {item.total_distribue}</Text>
          <Text style={styles.kitMetaText}>{pct}%</Text>
        </View>

        {/* Barre progression */}
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${pct}%` as any, backgroundColor: pct === 100 ? Colors.error : Colors.primary[600] }]} />
        </View>

        {dispo > 0 && (
          <TouchableOpacity
            onPress={() => distribuer(item.article, dispo)}
            style={styles.distribuerBtn}>
            <Ionicons name="gift-outline" size={15} color={Colors.primary[700]} />
            <Text style={styles.distribuerText}>Distribuer</Text>
          </TouchableOpacity>
        )}
      </View>
    )
  }

  const inputCls = styles.input

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Header title="Kits scolaires" />
        <OfflineBanner />

        {/* Tabs */}
        <View style={styles.tabs}>
          {(['inventaire', 'reception'] as const).map(t => (
            <TouchableOpacity key={t} onPress={() => setTab(t)}
              style={[styles.tab, tab === t && styles.tabActive]}>
              <Ionicons
                name={t === 'inventaire' ? 'cube-outline' : 'add-circle-outline'}
                size={16}
                color={tab === t ? Colors.primary[700] : Colors.gray[400]}
              />
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                {t === 'inventaire' ? 'Inventaire' : 'Nouvelle réception'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'inventaire' ? (
          isLoading ? (
            <View style={{ padding: Spacing[4], gap: Spacing[2] }}>
              {[...Array(4)].map((_, i) => <Skeleton key={i} height={100} />)}
            </View>
          ) : (
            <FlatList
              data={data?.inventaire ?? []}
              keyExtractor={item => item.article}
              renderItem={renderInventaire}
              contentContainerStyle={styles.list}
              ListEmptyComponent={<EmptyState icon="cube-outline" message="Aucun kit enregistré." />}
              ItemSeparatorComponent={() => <View style={{ height: Spacing[2] }} />}
            />
          )
        ) : (
          <ScrollView contentContainerStyle={{ padding: Spacing[4], gap: Spacing[3] }} keyboardShouldPersistTaps="handled">
            <Card>
              <Text style={styles.formTitle}>Enregistrer une réception</Text>

              <Text style={styles.label}>Article *</Text>
              <TextInput
                style={inputCls}
                value={form.article}
                onChangeText={v => setForm(p => ({ ...p, article: v }))}
                placeholder="Ex: Cahier 96 pages, Stylo bille..."
                placeholderTextColor={Colors.gray[300]}
              />

              <Text style={[styles.label, { marginTop: Spacing[3] }]}>Quantité reçue *</Text>
              <TextInput
                style={inputCls}
                value={form.quantite_recue}
                onChangeText={v => setForm(p => ({ ...p, quantite_recue: v }))}
                keyboardType="number-pad"
                placeholder="Ex: 500"
                placeholderTextColor={Colors.gray[300]}
              />

              <Text style={[styles.label, { marginTop: Spacing[3] }]}>Observations</Text>
              <TextInput
                style={[inputCls, { height: 80 }]}
                value={form.observations}
                onChangeText={v => setForm(p => ({ ...p, observations: v }))}
                placeholder="Source, état, remarques..."
                placeholderTextColor={Colors.gray[300]}
                multiline
                textAlignVertical="top"
              />

              <View style={{ marginTop: Spacing[4] }}>
                <Button
                  title="Confirmer la réception"
                  onPress={() => reception.mutate()}
                  loading={reception.isPending}
                  disabled={!form.article || !form.quantite_recue}
                  icon="checkmark-circle-outline"
                />
              </View>
            </Card>
          </ScrollView>
        )}
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1, borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  tab: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing[2], paddingVertical: Spacing[3],
    borderBottomWidth: 2, borderBottomColor: 'transparent',
  },
  tabActive:     { borderBottomColor: Colors.primary[700] },
  tabText:       { fontSize: 12, fontWeight: '500', color: Colors.gray[400] },
  tabTextActive: { color: Colors.primary[700], fontWeight: '600' },
  list:          { padding: Spacing[4], paddingBottom: 80 },
  kitCard: {
    backgroundColor: Colors.surface, borderRadius: BorderRadius.xl,
    padding: Spacing[4], borderWidth: 1, borderColor: Colors.border,
    gap: Spacing[2],
  },
  kitHeader:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kitArticle:   { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, flex: 1, marginRight: Spacing[2] },
  dispoBadge:   { paddingHorizontal: 10, paddingVertical: 4, borderRadius: BorderRadius.full },
  dispoText:    { fontSize: 11, fontWeight: '700' },
  kitMeta:      { flexDirection: 'row', gap: Spacing[4] },
  kitMetaText:  { fontSize: 12, color: Colors.gray[500] },
  progressBar: {
    height: 6, backgroundColor: Colors.gray[100],
    borderRadius: BorderRadius.full, overflow: 'hidden',
  },
  progressFill: { height: 6, borderRadius: BorderRadius.full },
  distribuerBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing[2], paddingVertical: Spacing[2],
    backgroundColor: Colors.primary[50], borderRadius: BorderRadius.lg,
    borderWidth: 1, borderColor: Colors.primary[200],
  },
  distribuerText: { fontSize: 13, fontWeight: '600', color: Colors.primary[700] },
  formTitle:      { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing[4] },
  label:          { fontSize: 12, fontWeight: '500', color: Colors.gray[600], marginBottom: 4 },
  input: {
    borderWidth: 1, borderColor: Colors.border, borderRadius: BorderRadius.lg,
    padding: Spacing[3], fontSize: 14, color: Colors.textPrimary,
    backgroundColor: Colors.gray[50],
  },
})
