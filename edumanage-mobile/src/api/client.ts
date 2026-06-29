// src/api/client.ts
import axios, { type AxiosInstance } from 'axios'
import * as SecureStore from 'expo-secure-store'
import Constants from 'expo-constants'

const API_URL = Constants.expoConfig?.extra?.API_URL ?? 'https://edumanage.ci/api/v1'

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 20_000,
  headers: {
    'Content-Type': 'application/json',
    Accept:         'application/json',
  },
})

// Intercepteur requête : ajouter le Bearer token depuis SecureStore
api.interceptors.request.use(async config => {
  try {
    const token = await SecureStore.getItemAsync('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  } catch { /* SecureStore peut échouer en dev */ }
  return config
})

// Intercepteur réponse : gestion 401
api.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      await SecureStore.deleteItemAsync('auth_token')
      // La navigation vers /login est gérée par le store
    }
    if (error.response?.data?.error) {
      error.message = error.response.data.error
    } else if (error.response?.data?.message) {
      error.message = error.response.data.message
    }
    return Promise.reject(error)
  }
)

export default api

export const endpoints = {
  auth: {
    register:  '/auth/register',
    login:     '/auth/login',
    verifyOtp: '/auth/verify-otp',
    resendOtp: '/auth/resend-otp',
    logout:    '/auth/logout',
    me:        '/auth/me',
  },
  ecoles:       (id?: number) => id ? `/ecoles/${id}` : '/ecoles',
  classes:      (id?: number) => id ? `/classes/${id}` : '/classes',
  enseignants:  (id?: number) => id ? `/enseignants/${id}` : '/enseignants',
  eleves:       (id?: number) => id ? `/eleves/${id}` : '/eleves',
  appels:       { batch: '/appels/batch' },
  notes:        { batch: '/notes/batch' },
  compositions: '/compositions',
  messages:     { inbox: '/messages', unread: '/messages/unread-count' },
  sync:         { push: '/sync/push', pull: (ts: string) => `/sync/pull/${encodeURIComponent(ts)}` },
  dashboard:    {
    iepp:       '/dashboard/iepp',
    directeur:  '/dashboard/directeur',
    enseignant: '/dashboard/enseignant',
  },
  rapports: {
    ecole:          (id: number, p: string) => `/rapports/ecole/${id}?periode=${p}`,
    circonscription:(p: string)             => `/rapports/circonscription?periode=${p}`,
  },
}
