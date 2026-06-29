// src/stores/authStore.ts
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import * as SecureStore from 'expo-secure-store'

// Storage sécurisé pour Expo
const secureStorage = {
  getItem:    async (key: string) => await SecureStore.getItemAsync(key),
  setItem:    async (key: string, value: string) => await SecureStore.setItemAsync(key, value),
  removeItem: async (key: string) => await SecureStore.deleteItemAsync(key),
}

export interface AuthUser {
  id:            number
  nom:           string
  prenom:        string
  telephone:     string
  email?:        string
  role:          'admin' | 'iepp' | 'directeur' | 'enseignant' | 'parent'
  statut:        string
  ecole_id?:     number
  region_id?:    number
  enseignant_id?:number
  ecole?:        { id: number; nom: string; code: string } | null
}

interface AuthState {
  token:           string | null
  user:            AuthUser | null
  pendingUserId:   number | null
  isAuthenticated: boolean
  isHydrated:      boolean

  setToken:          (token: string) => void
  setUser:           (user: AuthUser) => void
  setPendingUserId:  (id: number) => void
  setHydrated:       (v: boolean) => void
  logout:            () => Promise<void>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token:           null,
      user:            null,
      pendingUserId:   null,
      isAuthenticated: false,
      isHydrated:      false,

      setToken: (token) => set({ token, isAuthenticated: true }),
      setUser:  (user)  => set({ user }),
      setPendingUserId: (id) => set({ pendingUserId: id }),
      setHydrated: (v) => set({ isHydrated: v }),

      logout: async () => {
        await SecureStore.deleteItemAsync('auth_token')
        set({ token: null, user: null, pendingUserId: null, isAuthenticated: false })
      },
    }),
    {
      name:    'edumanage-auth',
      storage: createJSONStorage(() => secureStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true)
      },
      partialize: (state) => ({
        token:           state.token,
        user:            state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
