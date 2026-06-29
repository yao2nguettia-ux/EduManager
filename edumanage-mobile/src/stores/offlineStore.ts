// src/stores/offlineStore.ts
import { create } from 'zustand'
import AsyncStorage from '@react-native-async-storage/async-storage'

export type SyncStatus = 'pending' | 'synced' | 'conflict'

export interface LocalAppel {
  localId:    string   // UUID généré localement
  eleveId:    number
  classeId:   number
  date:       string
  present:    boolean
  justifie:   boolean
  motif?:     string
  syncStatus: SyncStatus
  createdAt:  string
}

export interface LocalNote {
  localId:       string
  compositionId: number
  eleveId:       number
  note:          number
  observation?:  string
  syncStatus:    SyncStatus
  createdAt:     string
}

export interface CachedEleve {
  id:        number
  matricule: string
  nom:       string
  prenom:    string
  sexe:      'M' | 'F'
  classeId:  number
  statut:    string
}

interface OfflineState {
  appels:       LocalAppel[]
  notes:        LocalNote[]
  eleves:       CachedEleve[]
  lastSyncAt:   string | null
  isSyncing:    boolean

  addAppel:     (a: Omit<LocalAppel, 'localId' | 'createdAt' | 'syncStatus'>) => void
  addNote:      (n: Omit<LocalNote, 'localId' | 'createdAt' | 'syncStatus'>) => void
  setEleves:    (eleves: CachedEleve[]) => void
  markSynced:   (localId: string) => void
  markConflict: (localId: string) => void
  setIsSyncing: (v: boolean) => void
  setLastSync:  (ts: string) => void
  getPendingCount: () => number
  loadFromStorage: () => Promise<void>
  saveToStorage:   () => Promise<void>
}

const STORAGE_KEY = 'edumanage_offline_data'

const uuid = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`

export const useOfflineStore = create<OfflineState>((set, get) => ({
  appels:     [],
  notes:      [],
  eleves:     [],
  lastSyncAt: null,
  isSyncing:  false,

  addAppel: (data) => {
    const appel: LocalAppel = {
      ...data,
      localId:    uuid(),
      syncStatus: 'pending',
      createdAt:  new Date().toISOString(),
    }
    set(s => ({ appels: [...s.appels.filter(a => !(a.eleveId === data.eleveId && a.date === data.date)), appel] }))
    get().saveToStorage()
  },

  addNote: (data) => {
    const note: LocalNote = {
      ...data,
      localId:    uuid(),
      syncStatus: 'pending',
      createdAt:  new Date().toISOString(),
    }
    set(s => ({ notes: [...s.notes.filter(n => !(n.compositionId === data.compositionId && n.eleveId === data.eleveId)), note] }))
    get().saveToStorage()
  },

  setEleves:    (eleves) => { set({ eleves }); get().saveToStorage() },
  setIsSyncing: (v)      => set({ isSyncing: v }),
  setLastSync:  (ts)     => { set({ lastSyncAt: ts }); get().saveToStorage() },

  markSynced: (localId) => {
    set(s => ({
      appels: s.appels.map(a => a.localId === localId ? { ...a, syncStatus: 'synced' } : a),
      notes:  s.notes.map(n => n.localId === localId  ? { ...n, syncStatus: 'synced' } : n),
    }))
    get().saveToStorage()
  },

  markConflict: (localId) => {
    set(s => ({
      appels: s.appels.map(a => a.localId === localId ? { ...a, syncStatus: 'conflict' } : a),
    }))
    get().saveToStorage()
  },

  getPendingCount: () => {
    const s = get()
    return s.appels.filter(a => a.syncStatus === 'pending').length +
           s.notes.filter(n => n.syncStatus === 'pending').length
  },

  loadFromStorage: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY)
      if (raw) {
        const data = JSON.parse(raw)
        set({ appels: data.appels ?? [], notes: data.notes ?? [], eleves: data.eleves ?? [], lastSyncAt: data.lastSyncAt ?? null })
      }
    } catch { /* ignore */ }
  },

  saveToStorage: async () => {
    try {
      const s = get()
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
        appels: s.appels, notes: s.notes, eleves: s.eleves, lastSyncAt: s.lastSyncAt,
      }))
    } catch { /* ignore */ }
  },
}))
