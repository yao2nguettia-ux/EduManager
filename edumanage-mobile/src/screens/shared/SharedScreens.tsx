// src/screens/shared/ElevesScreen.tsx
import React, { useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import api from '@/api/client'
import { Header } from '@/components/layout/Header'
import { OfflineBanner, Skeleton, EmptyState } from '@/components/ui'
import { Colors, Spacing, BorderRadius } from '@/utils/theme'

export function ElevesScreen() {
  const insets   = useSafeAreaInsets()
  const nav      = useNavigation<any>()
  const route    = useRoute<any>()
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const classeId = route.params?.classeId
  const titre    = route.params?.classeNiveau ? `Élèves — ${route.params.classeNiveau}` : 'Élèves'

  let timer: ReturnType<typeof setTimeout>
  const handleSearch = (v: string) => {
    setSearch(v)
    clearTimeout(timer)
    timer = setTimeout(() => setDebounced(v), 300)
  }

  const { data, isLoading } = useQuery({
    queryKey: ['eleves', classeId, debounced],
    queryFn: () => {
      const p = new URLSearchParams({ per_page: '50' })
      if (classeId)   p.set('classe_id', String(classeId))
      if (debounced)  p.set('q', debounced)
      return api.get(`/eleves?${p}`).then(r => r.data)
    },
  })

  const renderItem = ({ item: e }: { item: any }) => (
    <TouchableOpacity
      onPress={() => nav.navigate('EleveFiche', { eleveId: e.id })}
      style={styles.card} activeOpacity={0.8}>
      <View style={[styles.avatar, { backgroundColor: e.sexe === 'F' ? '#FCE7F3' : '#DBEAFE' }]}>
        <Text style={[styles.avatarText, { color: e.sexe === 'F' ? '#9D174D' : '#1E3A8A' }]}>
          {e.prenom?.[0]}{e.nom?.[0]}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.nom}>{e.nom} {e.prenom}</Text>
        <Text style={styles.meta}>{e.matricule} · {e.sexe === 'F' ? 'Fille' : 'Garçon'}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={Colors.gray[300]} />
    </TouchableOpacity>
  )

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Header title={titre} showBack />
      <OfflineBanner />
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={16} color={Colors.gray[400]} />
        <TextInput
          style={styles.searchInput}
          value={search} onChangeText={handleSearch}
          placeholder="Nom, prénom ou matricule..."
          placeholderTextColor={Colors.gray[300]}
        />
      </View>
      {data?.meta && <Text style={styles.count}>{data.meta.total} élève(s)</Text>}
      {isLoading
        ? <View style={{ padding: Spacing[4], gap: Spacing[2] }}>{[...Array(8)].map((_, i) => <Skeleton key={i} height={64} />)}</View>
        : (
          <FlatList
            data={data?.data}
            keyExtractor={e => String(e.id)}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            ItemSeparatorComponent={() => <View style={{ height: Spacing[2] }} />}
            ListEmptyComponent={<EmptyState icon="people-outline" message="Aucun élève trouvé." />}
          />
        )
      }
    </View>
  )
}

// ── EleveFicheScreen ──────────────────────────────────────────────────
export function EleveFicheScreen() {
  const insets  = useSafeAreaInsets()
  const route   = useRoute<any>()
  const { eleveId } = route.params

  const { data: eleve }    = useQuery({ queryKey: ['eleve', eleveId], queryFn: () => api.get(`/eleves/${eleveId}`).then(r => r.data.data) })
  const { data: absences } = useQuery({ queryKey: ['eleve-abs', eleveId], queryFn: () => api.get(`/eleves/${eleveId}/absences`).then(r => r.data), enabled: !!eleveId })
  const { data: notes }    = useQuery({ queryKey: ['eleve-notes', eleveId], queryFn: () => api.get(`/eleves/${eleveId}/notes`).then(r => r.data.data), enabled: !!eleveId })

  return (
    <View style={[{ flex: 1, backgroundColor: Colors.background }, { paddingTop: insets.top }]}>
      <Header title={eleve ? `${eleve.prenom} ${eleve.nom}` : 'Fiche élève'} showBack />
      <FlatList
        data={notes ?? []}
        keyExtractor={n => String(n.id)}
        ListHeaderComponent={() => (
          <View style={{ gap: Spacing[3] }}>
            {eleve && (
              <View style={styles.ficheCard}>
                <View style={[styles.avatar, { width: 60, height: 60, borderRadius: 30, backgroundColor: eleve.sexe === 'F' ? '#FCE7F3' : '#DBEAFE', marginBottom: Spacing[3] }]}>
                  <Text style={[styles.avatarText, { fontSize: 22, color: eleve.sexe === 'F' ? '#9D174D' : '#1E3A8A' }]}>{eleve.prenom?.[0]}{eleve.nom?.[0]}</Text>
                </View>
                <Text style={styles.ficheNom}>{eleve.nom} {eleve.prenom}</Text>
                <Text style={styles.ficheMeta}>{eleve.matricule} · {eleve.classe?.niveau}</Text>
                <View style={{ flexDirection: 'row', gap: Spacing[4], marginTop: Spacing[3] }}>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={styles.kpiVal}>{absences?.stats?.total_absences ?? 0}</Text>
                    <Text style={styles.kpiLbl}>Absences</Text>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={styles.kpiVal}>{absences?.stats?.taux_presence ?? 100}%</Text>
                    <Text style={styles.kpiLbl}>Présence</Text>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={styles.kpiVal}>{notes?.length ?? 0}</Text>
                    <Text style={styles.kpiLbl}>Notes</Text>
                  </View>
                </View>
              </View>
            )}
            <Text style={[styles.nom, { paddingHorizontal: Spacing[4] }]}>Notes</Text>
          </View>
        )}
        renderItem={({ item: n }) => (
          <View style={[styles.card, { marginHorizontal: Spacing[4], marginBottom: Spacing[2] }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.nom}>{n.composition?.matiere}</Text>
              <Text style={styles.meta}>{n.composition?.periode}</Text>
            </View>
            <Text style={{ fontSize: 18, fontWeight: '800', color: Colors.primary[700] }}>{n.note}/20</Text>
          </View>
        )}
        contentContainerStyle={{ padding: Spacing[4], gap: Spacing[2], paddingBottom: 80 }}
        ListEmptyComponent={<EmptyState icon="school-outline" message="Aucune note saisie." />}
      />
    </View>
  )
}

// ── ProfilScreen ──────────────────────────────────────────────────────
export function ProfilScreen() {
  const insets = useSafeAreaInsets()
  const { user, logout } = require('@/stores/authStore').useAuthStore()
  const nav    = require('@react-navigation/native').useNavigation<any>()
  const doLogout = async () => {
    await logout()
    nav.reset({ index: 0, routes: [{ name: 'Auth' }] })
  }

  const ROLE_LABELS: Record<string, string> = {
    admin: 'Administrateur DSI', iepp: 'Inspecteur IEPP',
    directeur: 'Directeur/Directrice', enseignant: 'Enseignant(e)', parent: 'Parent',
  }

  return (
    <View style={[{ flex: 1, backgroundColor: Colors.background }, { paddingTop: insets.top }]}>
      <Header title="Mon profil" showMessages={false} />
      <View style={{ padding: Spacing[4], gap: Spacing[4] }}>
        <View style={[styles.ficheCard, { alignItems: 'center' }]}>
          <View style={[styles.avatar, { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.primary[100], marginBottom: Spacing[3] }]}>
            <Text style={{ fontSize: 28, fontWeight: '800', color: Colors.primary[700] }}>{user?.prenom?.[0]}{user?.nom?.[0]}</Text>
          </View>
          <Text style={styles.ficheNom}>{user?.nom} {user?.prenom}</Text>
          <Text style={styles.ficheMeta}>{ROLE_LABELS[user?.role ?? ''] ?? user?.role}</Text>
          {user?.ecole && <Text style={[styles.ficheMeta, { marginTop: 4 }]}>{user.ecole.nom}</Text>}
        </View>

        <TouchableOpacity onPress={doLogout}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], backgroundColor: '#FEE2E2', borderRadius: BorderRadius.xl, padding: Spacing[4] }}>
          <Ionicons name="log-out-outline" size={20} color={Colors.error} />
          <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.error }}>Se déconnecter</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

// ── RapportsScreen ────────────────────────────────────────────────────
export function RapportsScreen() {
  const insets  = useSafeAreaInsets()
  const { user } = require('@/stores/authStore').useAuthStore()
  const apiUrl  = require('@/api/client').default.defaults.baseURL
  const [periode, setPeriode] = useState('trim1')

  const rapports = [
    { title: 'Rapport école (PDF)',          icon: 'bar-chart-outline',    url: `${apiUrl}/rapports/ecole/${user?.ecole_id}?periode=${periode}`,     roles: ['directeur', 'iepp', 'admin'] },
    { title: 'Rapport circonscription (PDF)', icon: 'map-outline',         url: `${apiUrl}/rapports/circonscription?periode=${periode}`,              roles: ['iepp', 'admin'] },
    { title: 'Export élèves (Excel)',          icon: 'people-outline',     url: `${apiUrl}/rapports/eleves/${user?.ecole_id}/export`,                roles: ['directeur', 'iepp', 'admin'] },
  ].filter(r => r.roles.includes(user?.role ?? ''))

  return (
    <View style={[{ flex: 1, backgroundColor: Colors.background }, { paddingTop: insets.top }]}>
      <Header title="Rapports" showMessages={false} />
      <View style={{ padding: Spacing[4], gap: Spacing[4] }}>
        <View style={{ flexDirection: 'row', gap: Spacing[2] }}>
          {['trim1', 'trim2', 'trim3'].map(p => (
            <TouchableOpacity key={p} onPress={() => setPeriode(p)}
              style={{ flex: 1, paddingVertical: Spacing[2], alignItems: 'center', borderRadius: BorderRadius.lg, borderWidth: 1, borderColor: periode === p ? Colors.primary[700] : Colors.border, backgroundColor: periode === p ? Colors.primary[700] : Colors.surface }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: periode === p ? '#fff' : Colors.gray[500] }}>
                {p === 'trim1' ? 'Trim. 1' : p === 'trim2' ? 'Trim. 2' : 'Trim. 3'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {rapports.map(r => (
          <TouchableOpacity key={r.title} onPress={() => require('react-native').Linking.openURL(r.url)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing[4], backgroundColor: Colors.surface, borderRadius: BorderRadius.xl, padding: Spacing[4], borderWidth: 1, borderColor: Colors.border }}>
            <Ionicons name={r.icon as any} size={24} color={Colors.primary[700]} />
            <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: Colors.textPrimary }}>{r.title}</Text>
            <Ionicons name="download-outline" size={18} color={Colors.gray[400]} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: Colors.background },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    margin: Spacing[4], marginBottom: Spacing[2],
    backgroundColor: Colors.surface, borderRadius: BorderRadius.xl,
    padding: Spacing[3], borderWidth: 1, borderColor: Colors.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.textPrimary },
  count:       { paddingHorizontal: Spacing[4], fontSize: 12, color: Colors.gray[400], marginBottom: Spacing[1] },
  list:        { padding: Spacing[4], paddingBottom: 80 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[3],
    backgroundColor: Colors.surface, borderRadius: BorderRadius.xl,
    padding: Spacing[3], borderWidth: 1, borderColor: Colors.border,
  },
  avatar:     { alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontWeight: '700' },
  nom:        { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  meta:       { fontSize: 11, color: Colors.gray[400], marginTop: 2 },
  ficheCard: {
    backgroundColor: Colors.surface, borderRadius: BorderRadius['2xl'],
    padding: Spacing[5], alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border,
  },
  ficheNom:  { fontSize: 20, fontWeight: '700', color: Colors.textPrimary },
  ficheMeta: { fontSize: 13, color: Colors.gray[500], marginTop: 4 },
  kpiVal:    { fontSize: 22, fontWeight: '800', color: Colors.primary[700] },
  kpiLbl:    { fontSize: 11, color: Colors.gray[500], marginTop: 2 },
})
