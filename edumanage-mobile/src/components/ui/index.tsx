// src/components/ui/index.tsx
import React from 'react'
import {
  View, Text, TouchableOpacity, ActivityIndicator,
  StyleSheet, type ViewStyle, type TextStyle,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/utils/theme'
import { useSync } from '@/hooks'

// ── Card ──────────────────────────────────────────────────────────────
export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <View style={[styles.card, style]}>
      {children}
    </View>
  )
}

// ── StatCard ──────────────────────────────────────────────────────────
interface StatCardProps {
  icon:    string
  label:   string
  value:   string | number | null | undefined
  color?:  'blue' | 'green' | 'purple' | 'orange' | 'red' | 'amber'
  small?:  boolean
  urgent?: boolean
}

const statColors = {
  blue:   { bg: '#EFF6FF', icon: '#2563EB', value: '#1E3A8A' },
  green:  { bg: '#F0FDF4', icon: '#16A34A', value: '#14532D' },
  purple: { bg: '#FAF5FF', icon: '#7C3AED', value: '#4C1D95' },
  orange: { bg: '#FFF7ED', icon: '#EA580C', value: '#7C2D12' },
  red:    { bg: '#FEF2F2', icon: '#DC2626', value: '#7F1D1D' },
  amber:  { bg: '#FFFBEB', icon: '#D97706', value: '#78350F' },
}

export function StatCard({ icon, label, value, color = 'blue', small = false, urgent = false }: StatCardProps) {
  const c = statColors[color]
  return (
    <View style={[
      styles.statCard,
      { backgroundColor: c.bg },
      urgent && styles.statCardUrgent,
    ]}>
      <View style={styles.statCardHeader}>
        <Ionicons name={icon as any} size={small ? 16 : 20} color={c.icon} />
        {urgent && <View style={styles.urgentDot} />}
      </View>
      <Text style={[styles.statValue, { color: c.value, fontSize: small ? 20 : 26 }]}>
        {value ?? '—'}
      </Text>
      <Text style={[styles.statLabel, { fontSize: small ? 10 : 11 }]}>{label}</Text>
    </View>
  )
}

// ── Badge ─────────────────────────────────────────────────────────────
interface BadgeProps {
  label: string
  variant?: 'green' | 'red' | 'orange' | 'blue' | 'gray'
  size?:    'sm' | 'md'
}

const badgeColors = {
  green:  { bg: '#DCFCE7', text: '#15803D' },
  red:    { bg: '#FEE2E2', text: '#DC2626' },
  orange: { bg: '#FEF3C7', text: '#D97706' },
  blue:   { bg: '#DBEAFE', text: '#2563EB' },
  gray:   { bg: '#F3F4F6', text: '#6B7280' },
}

export function Badge({ label, variant = 'gray', size = 'md' }: BadgeProps) {
  const c = badgeColors[variant]
  return (
    <View style={[styles.badge, { backgroundColor: c.bg, paddingVertical: size === 'sm' ? 2 : 3 }]}>
      <Text style={[styles.badgeText, { color: c.text, fontSize: size === 'sm' ? 9 : 11 }]}>
        {label}
      </Text>
    </View>
  )
}

// ── Button ────────────────────────────────────────────────────────────
interface ButtonProps {
  title:      string
  onPress:    () => void
  variant?:   'primary' | 'secondary' | 'ghost' | 'danger'
  loading?:   boolean
  disabled?:  boolean
  icon?:      string
  fullWidth?: boolean
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, fullWidth = true }: ButtonProps) {
  const variantStyles = {
    primary:   { bg: Colors.primary[700], text: '#fff', border: Colors.primary[700] },
    secondary: { bg: '#fff', text: Colors.primary[700], border: Colors.primary[700] },
    ghost:     { bg: 'transparent', text: Colors.gray[700], border: 'transparent' },
    danger:    { bg: '#DC2626', text: '#fff', border: '#DC2626' },
  }
  const vs = variantStyles[variant]

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        { backgroundColor: vs.bg, borderColor: vs.border, opacity: (disabled || loading) ? 0.5 : 1 },
        fullWidth && { width: '100%' },
      ]}
      activeOpacity={0.8}>
      {loading
        ? <ActivityIndicator color={vs.text} size="small" />
        : (
          <View style={styles.buttonInner}>
            {icon && <Ionicons name={icon as any} size={18} color={vs.text} style={{ marginRight: 6 }} />}
            <Text style={[styles.buttonText, { color: vs.text }]}>{title}</Text>
          </View>
        )
      }
    </TouchableOpacity>
  )
}

// ── OfflineBanner ─────────────────────────────────────────────────────
export function OfflineBanner() {
  const { isOffline, pendingCount, isSyncing, triggerSync } = useSync()
  if (!isOffline && pendingCount === 0) return null

  return (
    <View style={[styles.offlineBanner, { backgroundColor: isOffline ? '#FEF3C7' : '#EFF6FF' }]}>
      <Ionicons
        name={isOffline ? 'wifi-outline' : isSyncing ? 'sync-outline' : 'cloud-upload-outline'}
        size={14}
        color={isOffline ? '#D97706' : '#2563EB'}
      />
      <Text style={[styles.offlineText, { color: isOffline ? '#92400E' : '#1E40AF' }]}>
        {isOffline
          ? `Hors ligne${pendingCount > 0 ? ` · ${pendingCount} en attente` : ''}`
          : isSyncing ? 'Synchronisation...' : `${pendingCount} donnée(s) à synchroniser`
        }
      </Text>
      {!isOffline && pendingCount > 0 && !isSyncing && (
        <TouchableOpacity onPress={triggerSync}>
          <Text style={{ color: '#2563EB', fontSize: 11, fontWeight: '600', marginLeft: 8 }}>Sync</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

// ── EmptyState ────────────────────────────────────────────────────────
export function EmptyState({ icon, message }: { icon: string; message: string }) {
  return (
    <View style={styles.emptyState}>
      <Ionicons name={icon as any} size={48} color={Colors.gray[300]} />
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  )
}

// ── LoadingSkeleton ───────────────────────────────────────────────────
export function Skeleton({ height = 60, style }: { height?: number; style?: ViewStyle }) {
  return <View style={[styles.skeleton, { height }, style]} />
}

// ── Styles ────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius:    BorderRadius.xl,
    padding:         Spacing[4],
    ...Shadows.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statCard: {
    borderRadius: BorderRadius.xl,
    padding:      Spacing[3],
    flex:         1,
  },
  statCardUrgent: {
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  statCardHeader: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
    marginBottom:   Spacing[2],
  },
  urgentDot: {
    width: 8, height: 8,
    borderRadius: 4,
    backgroundColor: '#F59E0B',
  },
  statValue: {
    fontWeight: '700',
    marginBottom: 2,
  },
  statLabel: {
    color:      Colors.gray[500],
    fontWeight: '500',
  },
  badge: {
    paddingHorizontal: 8,
    borderRadius:      BorderRadius.full,
    alignSelf:         'flex-start',
  },
  badgeText: {
    fontWeight: '600',
  },
  button: {
    paddingVertical:   14,
    paddingHorizontal: 20,
    borderRadius:      BorderRadius.xl,
    borderWidth:       1,
    alignItems:        'center',
    justifyContent:    'center',
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems:    'center',
  },
  buttonText: {
    fontSize:   14,
    fontWeight: '600',
  },
  offlineBanner: {
    flexDirection:  'row',
    alignItems:     'center',
    paddingHorizontal: Spacing[4],
    paddingVertical:   Spacing[2],
    gap:            Spacing[2],
  },
  offlineText: {
    fontSize:   11,
    fontWeight: '500',
    flex:       1,
  },
  emptyState: {
    flex:           1,
    alignItems:     'center',
    justifyContent: 'center',
    paddingVertical: Spacing[16],
    gap:             Spacing[3],
  },
  emptyText: {
    color:    Colors.gray[400],
    fontSize: Typography.fontSizes.sm,
  },
  skeleton: {
    backgroundColor: Colors.gray[100],
    borderRadius:    BorderRadius.lg,
    marginBottom:    Spacing[2],
  },
})
