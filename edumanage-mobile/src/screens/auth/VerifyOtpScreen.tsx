// src/screens/auth/VerifyOtpScreen.tsx
import React, { useState, useRef } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, Keyboard,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import { useAuth } from '@/hooks'
import { Button } from '@/components/ui'
import { Colors, Spacing, BorderRadius, Typography } from '@/utils/theme'
import { useAuthStore } from '@/stores/authStore'
import api from '@/api/client'

export function VerifyOtpScreen() {
  const insets        = useSafeAreaInsets()
  const nav           = useNavigation<any>()
  const { verifyOtp, getInitialRoute } = useAuth()
  const pendingUserId = useAuthStore(s => s.pendingUserId)

  const [otp,     setOtp]     = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')
  const [resent,  setResent]  = useState(false)
  const inputs = useRef<(TextInput | null)[]>([])

  const handleChange = (val: string, idx: number) => {
    if (!/^\d*$/.test(val)) return
    const next = [...otp]
    next[idx] = val.slice(-1)
    setOtp(next)
    if (val && idx < 5) inputs.current[idx + 1]?.focus()
    if (!val && idx > 0) inputs.current[idx - 1]?.focus()
  }

  const handleVerify = async () => {
    const code = otp.join('')
    if (code.length < 6) { setError('Entrez les 6 chiffres.'); return }
    if (!pendingUserId)  { nav.navigate('Auth'); return }
    setError('')
    setLoading(true)
    Keyboard.dismiss()
    try {
      const { user } = await verifyOtp(pendingUserId, code)
      nav.reset({ index: 0, routes: [{ name: getInitialRoute(user.role) }] })
    } catch (err: any) {
      setError(err.message ?? 'Code OTP invalide ou expiré.')
      setOtp(['', '', '', '', '', ''])
      inputs.current[0]?.focus()
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    try {
      await api.post('/auth/resend-otp', { user_id: pendingUserId })
      setResent(true)
      setOtp(['', '', '', '', '', ''])
      inputs.current[0]?.focus()
    } catch (err: any) {
      Alert.alert('Erreur', err.message ?? 'Impossible de renvoyer le code.')
    }
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + Spacing[8] }]}>
      <View style={styles.logoArea}>
        <View style={styles.iconBox}>
          <Ionicons name="phone-portrait-outline" size={40} color={Colors.primary[700]} />
        </View>
        <Text style={styles.title}>Vérification OTP</Text>
        <Text style={styles.subtitle}>Entrez le code à 6 chiffres reçu par SMS</Text>
      </View>

      <View style={styles.form}>
        {resent && (
          <View style={styles.successBox}>
            <Ionicons name="checkmark-circle-outline" size={16} color={Colors.success} />
            <Text style={styles.successText}>Nouveau code envoyé.</Text>
          </View>
        )}
        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={16} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Inputs OTP */}
        <View style={styles.otpRow}>
          {otp.map((digit, idx) => (
            <TextInput
              key={idx}
              ref={r => { inputs.current[idx] = r }}
              style={[styles.otpInput, digit ? styles.otpInputFilled : null]}
              value={digit}
              onChangeText={v => handleChange(v, idx)}
              keyboardType="number-pad"
              maxLength={1}
              textAlign="center"
              selectTextOnFocus
            />
          ))}
        </View>

        <Button title="Valider le code" onPress={handleVerify} loading={loading} />

        <TouchableOpacity onPress={handleResend} style={styles.resendBtn}>
          <Text style={styles.resendText}>
            Pas reçu ? <Text style={styles.resendLink}>Renvoyer le code</Text>
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={16} color={Colors.gray[500]} />
          <Text style={styles.backText}>Retour à la connexion</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container:  { flex: 1, backgroundColor: Colors.primary[900], padding: Spacing[5] },
  logoArea:   { alignItems: 'center', marginBottom: Spacing[8] },
  iconBox: {
    width: 80, height: 80, borderRadius: 24,
    backgroundColor: Colors.primary[50],
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[4],
  },
  title:    { fontSize: 24, fontWeight: '700', color: '#fff', marginBottom: Spacing[2] },
  subtitle: { fontSize: 13, color: Colors.primary[300], textAlign: 'center' },
  form: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[6],
    gap: Spacing[4],
  },
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: '#FEF2F2', borderRadius: BorderRadius.lg,
    padding: Spacing[3], borderWidth: 1, borderColor: '#FECACA',
  },
  errorText:  { color: Colors.error, fontSize: 13, flex: 1 },
  successBox: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: '#F0FDF4', borderRadius: BorderRadius.lg,
    padding: Spacing[3], borderWidth: 1, borderColor: '#BBF7D0',
  },
  successText: { color: Colors.success, fontSize: 13 },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing[2],
  },
  otpInput: {
    flex: 1, height: 56,
    borderWidth: 2, borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    fontSize: 24, fontWeight: '700',
    color: Colors.textPrimary,
    backgroundColor: Colors.gray[50],
  },
  otpInputFilled: { borderColor: Colors.primary[600], backgroundColor: Colors.primary[50] },
  resendBtn:  { alignItems: 'center' },
  resendText: { fontSize: 13, color: Colors.gray[500] },
  resendLink: { color: Colors.primary[700], fontWeight: '600' },
  backBtn:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  backText:   { fontSize: 13, color: Colors.gray[500] },
})
