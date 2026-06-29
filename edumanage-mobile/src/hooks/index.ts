// src/hooks/index.ts
import { useState, useEffect, useCallback } from 'react'
import NetInfo from '@react-native-community/netinfo'
import { useAuthStore } from '@/stores/authStore'
import { useOfflineStore } from '@/stores/offlineStore'
import { SyncService } from '@/services/SyncService'
import api from '@/api/client'
import * as SecureStore from 'expo-secure-store'

// ════════════════════════════════════════════════════════════════════
// useNetworkStatus
// ════════════════════════════════════════════════════════════════════
export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true)
  const [type, setType]         = useState<string>('unknown')

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOnline(state.isConnected === true)
      setType(state.type)
    })
    // Vérification initiale
    NetInfo.fetch().then(s => { setIsOnline(s.isConnected === true); setType(s.type) })
    return () => unsubscribe()
  }, [])

  return { isOnline, isOffline: !isOnline, connectionType: type }
}

// ════════════════════════════════════════════════════════════════════
// useAuth
// ════════════════════════════════════════════════════════════════════
export function useAuth() {
  const { user, token, isAuthenticated, setToken, setUser, setPendingUserId, logout } = useAuthStore()

  const login = useCallback(async (telephone: string, password: string) => {
    const { data } = await api.post('/auth/login', { telephone, password })
    setPendingUserId(data.user_id)
    return data
  }, [setPendingUserId])

  const verifyOtp = useCallback(async (userId: number, otp: string) => {
    const { data } = await api.post('/auth/verify-otp', { user_id: userId, otp })
    // Sauvegarder le token dans SecureStore
    await SecureStore.setItemAsync('auth_token', data.token)
    setToken(data.token)
    setUser(data.user)
    return data
  }, [setToken, setUser])

  const doLogout = useCallback(async () => {
    try { await api.post('/auth/logout') } catch { /* ignore */ }
    await logout()
  }, [logout])

  const getInitialRoute = useCallback((role: string) => {
    switch (role) {
      case 'admin':
      case 'iepp':       return 'IeppTabs'
      case 'directeur':  return 'DirecteurTabs'
      case 'enseignant': return 'EnseignantTabs'
      default:           return 'Auth'
    }
  }, [])

  return { user, token, isAuthenticated, login, verifyOtp, logout: doLogout, getInitialRoute }
}

// ════════════════════════════════════════════════════════════════════
// useSync
// ════════════════════════════════════════════════════════════════════
export function useSync() {
  const { isOffline } = useNetworkStatus()
  const { isSyncing, lastSyncAt, getPendingCount } = useOfflineStore()
  const [pendingCount, setPendingCount] = useState(0)

  useEffect(() => {
    setPendingCount(getPendingCount())
  }, [getPendingCount])

  const triggerSync = useCallback(async () => {
    await SyncService.sync()
    setPendingCount(getPendingCount())
  }, [getPendingCount])

  return { isOffline, isSyncing, lastSyncAt, pendingCount, triggerSync }
}

// ════════════════════════════════════════════════════════════════════
// useUnreadMessages
// ════════════════════════════════════════════════════════════════════
export function useUnreadMessages() {
  const [count, setCount] = useState(0)
  const { isOffline }     = useNetworkStatus()

  const refresh = useCallback(async () => {
    if (isOffline) return
    try {
      const { data } = await api.get('/messages/unread-count')
      setCount(data.count ?? 0)
    } catch { /* ignore */ }
  }, [isOffline])

  useEffect(() => {
    void refresh()
    const id = setInterval(refresh, 30_000)
    return () => clearInterval(id)
  }, [refresh])

  return { count, refresh }
}
