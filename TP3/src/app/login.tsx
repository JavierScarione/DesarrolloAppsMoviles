import { useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import {
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View
} from 'react-native'

import AuthButton from '../components/AuthButton'
import AuthInput from '../components/AuthInput'
import { getAuthErrorMessage } from '../lib/authErrors'
import { supabase } from '../lib/supabase'
import { isValidEmail } from '../utils/validation'

export default function LoginScreen() {
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const [error, setError] = useState('')

  const canSubmit = useMemo(() => {
    return (
      isValidEmail(email.trim()) &&
      password.length > 0 &&
      !loading
    )
  }, [email, password, loading])

  async function handleLogin() {
    if (!canSubmit) return

    setLoading(true)
    setError('')

    const {
      data,
      error: loginError,
    } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (loginError) {
      const message = getAuthErrorMessage(loginError)

      if (
        message === 'Tu email todavía no fue confirmado'
      ) {
        router.push({
          pathname: '/confirmation',
          params: {
            email: email.trim(),
          },
        })
      } else {
        setError(message)
      }

      setLoading(false)
      return
    }

    if (data.session) {
      router.replace('/home')
    }

    setLoading(false)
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
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>

          <Text style={styles.headerTitle}>
            Sign in
          </Text>
        </View>

        <View style={styles.content}>
          <View style={styles.illustration}>
            <View style={styles.illustrationCircle}>
              <Text style={styles.illustrationIcon}>
                $
              </Text>
            </View>

            <View style={styles.dotOne} />
            <View style={styles.dotTwo} />
            <View style={styles.dotThree} />
          </View>

          <Text style={styles.title}>
            Welcome back!
          </Text>

          <Text style={styles.subtitle}>
            Sign in to continue to your account
          </Text>

          <View style={styles.form}>
            <Text style={styles.label}>
              Email
            </Text>

            <AuthInput
              value={email}
              onChangeText={(value) => {
                setEmail(value)
                setError('')
              }}
              placeholder="Enter your email"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              error={!!error}
            />

            <Text style={styles.label}>
              Password
            </Text>

            <View style={styles.passwordContainer}>
              <AuthInput
                value={password}
                onChangeText={(value) => {
                  setPassword(value)
                  setError('')
                }}
                placeholder="Enter your password"
                secureTextEntry={!showPassword}
                editable={!loading}
                error={!!error}
              />

              <Pressable
                style={styles.eye}
                onPress={() =>
                  setShowPassword(!showPassword)
                }
                disabled={loading}
              >
                <Text style={styles.eyeText}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() =>
                router.push('/forgot-password')
              }
              disabled={loading}
              style={styles.forgotButton}
            >
              <Text style={styles.forgotText}>
                Forgot password?
              </Text>
            </Pressable>

            {error.length > 0 && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>
                  {error}
                </Text>
              </View>
            )}

            <AuthButton
              title="Sign in"
              onPress={handleLogin}
              disabled={!canSubmit}
              loading={loading}
            />

            <View style={styles.registerRow}>
              <Text style={styles.registerText}>
                Don't have an account?
              </Text>

              <Pressable
                onPress={() => router.push('/register')}
                disabled={loading}
              >
                <Text style={styles.registerLink}>
                  Sign up
                </Text>
              </Pressable>
            </View>
          </View>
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
    paddingBottom: 35,
  },

  header: {
    height: 105,
    backgroundColor: '#4032C4',
    paddingTop: 48,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
  },

  backButton: {
    width: 35,
    height: 35,
    justifyContent: 'center',
  },

  backText: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '300',
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    marginLeft: 3,
  },

  content: {
    marginTop: -1,
    paddingHorizontal: 28,
  },

  illustration: {
    height: 145,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  illustrationCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: '#F1F0FA',
    alignItems: 'center',
    justifyContent: 'center',
  },

  illustrationIcon: {
    fontSize: 42,
    color: '#4032C4',
    fontWeight: '800',
  },

  dotOne: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FF5272',
    right: 65,
    top: 35,
  },

  dotTwo: {
    position: 'absolute',
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#36C9A5',
    left: 75,
    top: 80,
  },

  dotThree: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFA824',
    right: 95,
    bottom: 18,
  },

  title: {
    color: '#4032C4',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 8,
  },

  subtitle: {
    color: '#888888',
    fontSize: 13,
    marginTop: 5,
    marginBottom: 22,
  },

  form: {
    width: '100%',
  },

  label: {
    color: '#777777',
    fontSize: 12,
    marginBottom: 7,
    marginTop: 12,
  },

  passwordContainer: {
    position: 'relative',
  },

  eye: {
    position: 'absolute',
    right: 15,
    top: 17,
  },

  eyeText: {
    color: '#4032C4',
    fontSize: 12,
    fontWeight: '700',
  },

  forgotButton: {
    alignSelf: 'flex-end',
    marginTop: 11,
    marginBottom: 17,
  },

  forgotText: {
    color: '#4032C4',
    fontSize: 13,
    fontWeight: '700',
  },

  errorBox: {
    backgroundColor: '#FFF1F3',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },

  errorText: {
    color: '#D93652',
    fontSize: 12,
    textAlign: 'center',
  },

  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
  },

  registerText: {
    color: '#777777',
    fontSize: 12,
    marginRight: 5,
  },

  registerLink: {
    color: '#4032C4',
    fontSize: 12,
    fontWeight: '700',
  },
})