// src/screens/iepp/EcolesScreen.tsx
import React, { useState } from 'react'
import { View, TextInput, FlatList, TouchableOpacity, StyleSheet, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { useQuery } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import api from '@/api/client'
import { Header } from '@/components/layout/Header'
import { OfflineBanner, Skeleton, EmptyState, Badge } from '@/components/ui'
import { Colors, Spacing, BorderRadius } from '@/utils/theme'

export function EcolesScreen() {
  const insets = useSafeAreaInsets()
  const nav    = useNavigation<any>()
  const [search, setSearch]           = useState('')
  const [debounced, setDebounced]     = useState('')
  let timer: ReturnType<typeof setTimeout>

  const handleSearch = (v: string) => {
    setSearch(v)
    clearTimeout(timer)
    timer = setTimeout(() => setDebounced(v), 350)
  }

  const { data, isLoading } = useQuery({
    queryKey: ['ecoles', debounced],
    queryFn: async () => {
      if (debounced.length >= 2) {
        const { data } = await api.get(`/ecoles/search?q=${encodeURIComponent(debounced)}`)
        return data.data
      }
      const { data } = await api.get('/ecoles?per_page=50')
      return data.data
    },
  })

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      onPress={() => nav.navigate('EcoleDetail', { ecoleId: item.id })}
      style={styles.ecoleCard}
      activeOpacity={0.8}>
      <View style={styles.ecoleLeft}>
        <View style={styles.ecoleCode}>
          <Text style={styles.ecoleCodeText}>{item.code}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.ecoleNom} numberOfLines={2}>{item.nom}</Text>
          <Text style={styles.ecoleMeta}>{item.circonscription}</Text>
        </View>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <Badge label={item.statut === 'active' ? 'Active' : 'Inactive'} variant={item.statut === 'active' ? 'green' : 'gray'} size="sm" />
        <Ionicons name="chevron-forward" size={16} color={Colors.gray[300]} />
      </View>
    </TouchableOpacity>
  )

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Header title="Mes écoles" />
      <OfflineBanner />

      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={18} color={Colors.gray[400]} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={handleSearch}
          placeholder="Nom ou code (EDY-001)..."
          placeholderTextColor={Colors.gray[300]}
          clearButtonMode="while-editing"
        />
      </View>

      {isLoading ? (
        <View style={{ padding: Spacing[4], gap: Spacing[2] }}>
          {[...Array(8)].map((_, i) => <Skeleton key={i} height={72} />)}
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ height: Spacing[2] }} />}
          ListEmptyComponent={<EmptyState icon="school-outline" message="Aucune école trouvée." />}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: Colors.background },
  searchContainer: {
    flexDirection: 'row', alignItems: 'center',
    margin: Spacing[4], marginBottom: Spacing[2],
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1, borderColor: Colors.border,
  },
  searchIcon:  { marginLeft: Spacing[3] },
  searchInput: {
    flex: 1, padding: Spacing[3],
    fontSize: 14, color: Colors.textPrimary,
  },
  list: { padding: Spacing[4], paddingBottom: 80 },
  ecoleCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, borderRadius: BorderRadius.xl,
    padding: Spacing[4], borderWidth: 1, borderColor: Colors.border,
  },
  ecoleLeft:     { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], flex: 1, marginRight: Spacing[2] },
  ecoleCode: {
    backgroundColor: Colors.primary[50],
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing[2], paddingVertical: Spacing[1],
  },
  ecoleCodeText: { fontSize: 11, fontWeight: '700', color: Colors.primary[700], fontFamily: 'monospace' },
  ecoleNom:      { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  ecoleMeta:     { fontSize: 11, color: Colors.gray[500], marginTop: 2 },
})
