import { useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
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
import PasswordChecklist from '../components/PasswordChecklist'
import { supabase } from '../lib/supabase'
import { isValidEmail, isValidPassword } from '../utils/validation'

export default function RegisterScreen() {
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const passwordValid = isValidPassword(password)

  const passwordsMatch =
    password.length > 0 &&
    password === confirmPassword

  const canSubmit = useMemo(() => {
    return (
      isValidEmail(email.trim()) &&
      passwordValid &&
      passwordsMatch &&
      acceptedTerms &&
      !loading
    )
  }, [
    email,
    passwordValid,
    passwordsMatch,
    acceptedTerms,
    loading,
  ])

  async function handleRegister() {
    if (!canSubmit) return

    setLoading(true)
    setError('')

    const {
      data,
      error: registerError,
    } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          email: email.trim(),
        },
        emailRedirectTo:
          'ibanktp://confirm',
      },
    })

    if (registerError) {
      /*
       * No mostramos si el email ya existe.
       * Esto evita enumeración de usuarios.
       */
      setError(
        'Revisá tu email para continuar'
      )

      setLoading(false)
      return
    }

    if (data.user?.email) {
      router.replace({
        pathname: '/confirmation',
        params: {
          email: data.user.email,
        },
      })
    } else {
      router.replace({
        pathname: '/confirmation',
        params: {
          email: email.trim(),
        },
      })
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
            Sign up
          </Text>
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>
            Welcome to us.
          </Text>

          <Text style={styles.subtitle}>
            Hello there, create new account
          </Text>

          <View style={styles.illustration}>
            <View style={styles.phone}>
              <Text style={styles.phoneIcon}>
                $
              </Text>
            </View>

            <View style={styles.dotGreen} />
            <View style={styles.dotBlue} />
            <View style={styles.dotRed} />
            <View style={styles.dotOrange} />
          </View>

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
            error={
              email.length > 0 &&
              !isValidEmail(email)
            }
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
              placeholder="Enter password"
              secureTextEntry={!showPassword}
              editable={!loading}
              error={
                password.length > 0 &&
                !passwordValid
              }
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

          <PasswordChecklist
            password={password}
          />

          <Text style={styles.label}>
            Confirm password
          </Text>

          <View style={styles.passwordContainer}>
            <AuthInput
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value)
                setError('')
              }}
              placeholder="Confirm password"
              secureTextEntry={!showConfirmPassword}
              editable={!loading}
              error={
                confirmPassword.length > 0 &&
                !passwordsMatch
              }
            />

            <Pressable
              style={styles.eye}
              onPress={() =>
                setShowConfirmPassword(
                  !showConfirmPassword
                )
              }
              disabled={loading}
            >
              <Text style={styles.eyeText}>
                {showConfirmPassword ? 'Hide' : 'Show'}
              </Text>
            </Pressable>
          </View>

          <Pressable
            style={styles.termsRow}
            onPress={() =>
              setAcceptedTerms(!acceptedTerms)
            }
            disabled={loading}
          >
            <View
              style={[
                styles.checkbox,
                acceptedTerms &&
                  styles.checkboxSelected,
              ]}
            >
              {acceptedTerms && (
                <Text style={styles.checkboxText}>
                  ✓
                </Text>
              )}
            </View>

            <Text style={styles.termsText}>
              By creating an account you agree to our{' '}
              <Text style={styles.termsLink}>
                Term and Conditions
              </Text>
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
            title="Sign up"
            onPress={handleRegister}
            disabled={!canSubmit}
            loading={loading}
          />

          <View style={styles.signInRow}>
            <Text style={styles.signInText}>
              Have an account?
            </Text>

            <Pressable
              onPress={() => router.push('/login')}
              disabled={loading}
            >
              <Text style={styles.signInLink}>
                Sign in
              </Text>
            </Pressable>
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
    height: 108,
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
  },

  content: {
    paddingHorizontal: 28,
    paddingTop: 17,
  },

  title: {
    fontSize: 23,
    color: '#4032C4',
    fontWeight: '800',
  },

  subtitle: {
    fontSize: 11,
    color: '#666666',
    marginTop: 3,
  },

  illustration: {
    height: 125,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  phone: {
    width: 52,
    height: 75,
    borderRadius: 8,
    backgroundColor: '#7168D9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  phoneIcon: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
  },

  dotGreen: {
    position: 'absolute',
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#39CBA5',
    left: 75,
    top: 58,
  },

  dotBlue: {
    position: 'absolute',
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#199CEB',
    right: 82,
    top: 70,
  },

  dotRed: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FF5272',
    right: 54,
    top: 35,
  },

  dotOrange: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFA824',
    left: 105,
    bottom: 14,
  },

  label: {
    color: '#777777',
    fontSize: 12,
    marginTop: 10,
    marginBottom: 6,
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

  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 14,
    marginBottom: 16,
  },

  checkbox: {
    width: 17,
    height: 17,
    borderWidth: 2,
    borderColor: '#4032C4',
    borderRadius: 3,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  checkboxSelected: {
    backgroundColor: '#4032C4',
  },

  checkboxText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },

  termsText: {
    flex: 1,
    color: '#777777',
    fontSize: 11,
    lineHeight: 16,
  },

  termsLink: {
    color: '#4032C4',
    fontWeight: '700',
  },

  errorBox: {
    backgroundColor: '#FFF1F3',
    padding: 11,
    borderRadius: 10,
    marginBottom: 12,
  },

  errorText: {
    color: '#D93652',
    fontSize: 12,
    textAlign: 'center',
  },

  signInRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },

  signInText: {
    color: '#777777',
    fontSize: 12,
    marginRight: 5,
  },

  signInLink: {
    color: '#4032C4',
    fontWeight: '700',
    fontSize: 12,
  },
})