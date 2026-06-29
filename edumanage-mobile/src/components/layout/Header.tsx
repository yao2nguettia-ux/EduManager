// src/components/layout/Header.tsx
import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import { Colors, Typography, Spacing } from '@/utils/theme'
import { useUnreadMessages } from '@/hooks'
import { useAuthStore } from '@/stores/authStore'

interface HeaderProps {
  title:        string
  subtitle?:    string
  showBack?:    boolean
  showMessages?:boolean
  rightAction?: { icon: string; onPress: () => void }
}

export function Header({ title, subtitle, showBack = false, showMessages = true, rightAction }: HeaderProps) {
  const insets    = useSafeAreaInsets()
  const navigation = useNavigation()
  const user      = useAuthStore(s => s.user)
  const { count } = useUnreadMessages()

  return (
    <View style={[styles.container, { paddingTop: insets.top + Spacing[2] }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface} />

      <View style={styles.inner}>
        {/* Gauche */}
        <View style={styles.left}>
          {showBack ? (
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
              <Ionicons name="chevron-back" size={24} color={Colors.gray[700]} />
            </TouchableOpacity>
          ) : (
            <View style={styles.logo}>
              <Text style={styles.logoText}>🎓</Text>
            </View>
          )}
        </View>

        {/* Centre */}
        <View style={styles.center}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {subtitle && <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>}
        </View>

        {/* Droite */}
        <View style={styles.right}>
          {rightAction && (
            <TouchableOpacity onPress={rightAction.onPress} style={styles.iconBtn}>
              <Ionicons name={rightAction.icon as any} size={22} color={Colors.gray[700]} />
            </TouchableOpacity>
          )}
          {showMessages && (
            <TouchableOpacity
              onPress={() => (navigation as any).navigate('Messages')}
              style={styles.iconBtn}>
              <Ionicons name="chatbubble-outline" size={22} color={Colors.gray[700]} />
              {count > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
                </View>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing[3],
    paddingHorizontal: Spacing[4],
  },
  inner: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing[3],
  },
  left:  { width: 40 },
  center:{ flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  logo: {
    width: 36, height: 36,
    backgroundColor: Colors.primary[50],
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText:  { fontSize: 18 },
  title:     { fontSize: Typography.fontSizes.md, fontWeight: '600', color: Colors.textPrimary },
  subtitle:  { fontSize: Typography.fontSizes.xs, color: Colors.textSecondary, marginTop: 1 },
  iconBtn:   { padding: Spacing[1], position: 'relative' },
  badge: {
    position:        'absolute',
    top:             -2,
    right:           -2,
    width:           16,
    height:          16,
    borderRadius:    8,
    backgroundColor: Colors.error,
    alignItems:      'center',
    justifyContent:  'center',
  },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '700' },
})
