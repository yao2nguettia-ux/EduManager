// src/services/SyncService.ts
import NetInfo from '@react-native-community/netinfo'
import api from '@/api/client'
import { useOfflineStore } from '@/stores/offlineStore'

export class SyncService {
  private static intervalId: ReturnType<typeof setInterval> | null = null
  private static INTERVAL = 30_000

  static async isOnline(): Promise<boolean> {
    const state = await NetInfo.fetch()
    return state.isConnected === true && state.isInternetReachable !== false
  }

  // ── Push données locales vers le serveur ───────────────────────────
  static async push(): Promise<{ pushed: number; conflicts: number; errors: number }> {
    const result = { pushed: 0, conflicts: 0, errors: 0 }
    const store  = useOfflineStore.getState()

    const pendingAppels = store.appels.filter(a => a.syncStatus === 'pending')
    const pendingNotes  = store.notes.filter(n => n.syncStatus === 'pending')

    if (pendingAppels.length > 0) {
      try {
        const { data } = await api.post('/sync/push', {
          appels: pendingAppels.map(a => ({
            local_id:  a.localId,
            eleve_id:  a.eleveId,
            classe_id: a.classeId,
            date:      a.date,
            present:   a.present,
            justifie:  a.justifie,
            motif:     a.motif,
            saisi_offline: true,
          })),
        })

        for (const res of data.results ?? []) {
          if (res.status === 'synced')   { store.markSynced(res.localId);   result.pushed++ }
          if (res.status === 'conflict') { store.markConflict(res.localId); result.conflicts++ }
          if (res.status === 'error')    { result.errors++ }
        }
      } catch { result.errors += pendingAppels.length }
    }

    if (pendingNotes.length > 0) {
      // Grouper par compositionId
      const byComp = new Map<number, typeof pendingNotes>()
      pendingNotes.forEach(n => {
        const arr = byComp.get(n.compositionId) ?? []
        arr.push(n)
        byComp.set(n.compositionId, arr)
      })

      for (const [compositionId, notes] of byComp) {
        try {
          await api.post('/notes/batch', {
            composition_id: compositionId,
            offline: true,
            notes: notes.map(n => ({ eleve_id: n.eleveId, note: n.note, observation: n.observation })),
          })
          notes.forEach(n => { store.markSynced(n.localId); result.pushed++ })
        } catch { result.errors += notes.length }
      }
    }

    return result
  }

  // ── Pull nouvelles données depuis le serveur ───────────────────────
  static async pull(): Promise<void> {
    const store    = useOfflineStore.getState()
    const lastSync = store.lastSyncAt ?? '2000-01-01T00:00:00Z'

    try {
      const { data } = await api.get(`/sync/pull/${encodeURIComponent(lastSync)}`)

      if (data.eleves?.length) {
        store.setEleves(data.eleves.map((e: any) => ({
          id: e.id, matricule: e.matricule, nom: e.nom, prenom: e.prenom,
          sexe: e.sexe, classeId: e.classe_id, statut: e.statut,
        })))
      }
      store.setLastSync(data.timestamp ?? new Date().toISOString())
    } catch { /* silencieux si offline */ }
  }

  // ── Sync complète ──────────────────────────────────────────────────
  static async sync(): Promise<void> {
    const online = await this.isOnline()
    if (!online) return

    const store = useOfflineStore.getState()
    store.setIsSyncing(true)
    try {
      await Promise.all([this.push(), this.pull()])
    } finally {
      store.setIsSyncing(false)
    }
  }

  // ── Auto-sync ──────────────────────────────────────────────────────
  static start(): void {
    // Écouter les changements de connexion
    NetInfo.addEventListener(state => {
      if (state.isConnected) void this.sync()
    })

    // Sync périodique
    this.intervalId = setInterval(() => void this.sync(), this.INTERVAL)

    // Sync initiale
    void this.sync()
  }

  static stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
  }
}
