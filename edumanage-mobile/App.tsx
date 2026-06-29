// App.tsx — Point d'entrée principal EduManage CI Mobile
import React, { useEffect } from 'react'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import * as SplashScreen from 'expo-splash-screen'
import * as Notifications from 'expo-notifications'
import { RootNavigator } from '@/navigation'
import { useOfflineStore } from '@/stores/offlineStore'
import { SyncService } from '@/services/SyncService'

// Garder le splash screen jusqu'à ce que l'app soit prête
SplashScreen.preventAutoHideAsync()

// Configuration des notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge:  true,
  }),
})

// QueryClient global
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry:                 2,
      staleTime:             2 * 60_000,
      refetchOnWindowFocus:  false,
      refetchOnReconnect:    true,
    },
  },
})

export default function App() {
  const loadFromStorage = useOfflineStore(s => s.loadFromStorage)

  useEffect(() => {
    const init = async () => {
      // Charger les données offline depuis AsyncStorage
      await loadFromStorage()

      // Démarrer la synchronisation automatique
      SyncService.start()

      // Masquer le splash screen
      await SplashScreen.hideAsync()
    }

    init()

    return () => {
      SyncService.stop()
    }
  }, [])

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="dark" />
          <RootNavigator />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
