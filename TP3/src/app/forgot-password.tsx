import * as Linking from 'expo-linking'
import { useRouter } from 'expo-router'
import React, { useState } from 'react'
import {
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native'

import AuthButton from '../components/AuthButton'
import AuthInput from '../components/AuthInput'
import { supabase } from '../lib/supabase'
import { isValidEmail } from '../utils/validation'

const COOLDOWN = 60

export default function ForgotPasswordScreen() {
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  React.useEffect(() => {
    if (seconds <= 0) return

    const timer = setInterval(() => {
      setSeconds((current) => current - 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [seconds])

  const canSubmit =
    isValidEmail(email.trim()) &&
    !loading &&
    seconds === 0

  async function handleResetRequest() {
    if (!canSubmit) return

    setLoading(true)
    setError('')
    setMessage('')

    const redirectTo =
      Linking.createURL('reset-password')

    const { error: resetError } =
      await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo,
        }
      )

    setLoading(false)
    setSeconds(COOLDOWN)

    if (resetError) {
      /*
       * Siempre mostramos el mismo mensaje.
       * No revelamos si el email existe.
       */
      setMessage(
        'Si el email existe en nuestro sistema, vas a recibir instrucciones'
      )

      return
    }

    setMessage(
      'Si el email existe en nuestro sistema, vas a recibir instrucciones'
    )
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={
        Platform.OS === 'ios'
          ? 'padding'
          : undefined
      }
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
          >
            <Text style={styles.backText}>
              ‹
            </Text>
          </Pressable>

          <Text style={styles.headerTitle}>
            Forgot password
          </Text>
        </View>

        <View style={styles.content}>
          <View style={styles.iconCircle}>
            <Text style={styles.icon}>
              ?
            </Text>
          </View>

          <Text style={styles.title}>
            Forgot your password?
          </Text>

          <Text style={styles.subtitle}>
            Enter your email and we'll send you
            instructions to reset your password.
          </Text>

          <Text style={styles.label}>
            Email
          </Text>

          <AuthInput
            value={email}
            onChangeText={(value) => {
              setEmail(value)
              setMessage('')
              setError('')
            }}
            placeholder="Enter your email"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
            error={
              email.length > 0 &&
              !isValidEmail(email)
            }
          />

          {error.length > 0 && (
            <Text style={styles.error}>
              {error}
            </Text>
          )}

          {message.length > 0 && (
            <View style={styles.successBox}>
              <Text style={styles.success}>
                {message}
              </Text>
            </View>
          )}

          <AuthButton
            title={
              seconds > 0
                ? `Send again in ${seconds}s`
                : 'Send instructions'
            }
            onPress={handleResetRequest}
            disabled={!canSubmit}
            loading={loading}
          />

          <Pressable
            onPress={() => router.replace('/login')}
            style={styles.backLogin}
          >
            <Text style={styles.backLoginText}>
              Back to sign in
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  scroll: {
    flexGrow: 1,
    paddingBottom: 30,
  },

  header: {
    height: 105,
    backgroundColor: '#4032C4',
    paddingTop: 48,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
  },

  backText: {
    color: '#FFFFFF',
    fontSize: 34,
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    marginLeft: 8,
  },

  content: {
    paddingHorizontal: 28,
    paddingTop: 50,
  },

  iconCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#F1F0FA',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 25,
  },

  icon: {
    color: '#4032C4',
    fontSize: 45,
    fontWeight: '800',
  },

  title: {
    color: '#4032C4',
    fontSize: 23,
    fontWeight: '800',
    textAlign: 'center',
  },

  subtitle: {
    color: '#777777',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 25,
  },

  label: {
    color: '#777777',
    fontSize: 12,
    marginBottom: 7,
  },

  error: {
    color: '#D93652',
    fontSize: 12,
    marginTop: 8,
  },

  successBox: {
    backgroundColor: '#F0F8F5',
    borderRadius: 10,
    padding: 12,
    marginVertical: 14,
  },

  success: {
    color: '#317A60',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },

  backLogin: {
    alignSelf: 'center',
    marginTop: 22,
  },

  backLoginText: {
    color: '#4032C4',
    fontWeight: '700',
    fontSize: 13,
  },
})