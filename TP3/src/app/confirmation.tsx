import {
    useLocalSearchParams,
    useRouter,
} from 'expo-router'
import { useEffect, useState } from 'react'
import {
    Alert,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native'

import AuthButton from '../components/AuthButton'
import { supabase } from '../lib/supabase'

const COOLDOWN = 60

export default function ConfirmationScreen() {
  const router = useRouter()

  const params = useLocalSearchParams<{
    email?: string
  }>()

  const email = String(params.email || '')

  const [loading, setLoading] = useState(false)
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    if (seconds <= 0) return

    const timer = setInterval(() => {
      setSeconds((current) => current - 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [seconds])

  async function resendEmail() {
    if (!email || seconds > 0 || loading) return

    setLoading(true)

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
    })

    setLoading(false)

    if (error) {
      Alert.alert(
        'No se pudo reenviar',
        'Esperá un momento e intentá nuevamente.'
      )
      return
    }

    setSeconds(COOLDOWN)

    Alert.alert(
      'Email enviado',
      'Revisá tu bandeja de entrada.'
    )
  }

  return (
    <View style={styles.screen}>
      <Pressable
        onPress={() => router.back()}
        style={styles.back}
      >
        <Text style={styles.backText}>‹</Text>
      </Pressable>

      <View style={styles.content}>
        <View style={styles.mailIllustration}>
          <Text style={styles.mailIcon}>✉</Text>
        </View>

        <Text style={styles.title}>
          Check your email
        </Text>

        <Text style={styles.text}>
          We sent a confirmation link to:
        </Text>

        <Text style={styles.email}>
          {email}
        </Text>

        <Text style={styles.text}>
          Please confirm your email to continue.
        </Text>

        <AuthButton
          title={
            seconds > 0
              ? `Resend email (${seconds}s)`
              : 'Resend email'
          }
          onPress={resendEmail}
          loading={loading}
          disabled={seconds > 0 || !email}
        />

        <Pressable
          onPress={() => router.replace('/login')}
          style={styles.loginButton}
        >
          <Text style={styles.loginText}>
            Back to sign in
          </Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 28,
  },

  back: {
    marginTop: 55,
    width: 40,
  },

  backText: {
    color: '#4032C4',
    fontSize: 34,
  },

  content: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 55,
  },

  mailIllustration: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: '#F1F0FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
  },

  mailIcon: {
    fontSize: 48,
    color: '#4032C4',
  },

  title: {
    color: '#4032C4',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 15,
  },

  text: {
    color: '#777777',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },

  email: {
    color: '#292929',
    fontSize: 14,
    fontWeight: '700',
    marginVertical: 8,
    textAlign: 'center',
  },

  loginButton: {
    marginTop: 22,
  },

  loginText: {
    color: '#4032C4',
    fontSize: 13,
    fontWeight: '700',
  },
})