import * as Linking from 'expo-linking'
import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import {
    ActivityIndicator,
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
import { isValidPassword } from '../utils/validation'

export default function ResetPasswordScreen() {
  const router = useRouter()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] =
    useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const [loading, setLoading] = useState(false)
  const [checkingLink, setCheckingLink] = useState(true)
  const [validRecovery, setValidRecovery] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    let mounted = true

    const subscription =
      supabase.auth.onAuthStateChange(
        async (event, session) => {
          if (!mounted) return

          if (
            event === 'PASSWORD_RECOVERY' &&
            session
          ) {
            setValidRecovery(true)
            setCheckingLink(false)
          }
        }
      )

    async function checkInitialSession() {
      const initialUrl =
        await Linking.getInitialURL()

      /*
       * La pantalla puede abrirse desde el deep link.
       * Supabase debe establecer la sesión de recuperación.
       */
      if (initialUrl) {
        setTimeout(async () => {
          const {
            data,
          } = await supabase.auth.getSession()

          if (
            mounted &&
            data.session
          ) {
            setValidRecovery(true)
          }

          if (mounted) {
            setCheckingLink(false)
          }
        }, 1000)
      } else {
        setTimeout(async () => {
          const {
            data,
          } = await supabase.auth.getSession()

          if (
            mounted &&
            data.session
          ) {
            setValidRecovery(true)
          }

          if (mounted) {
            setCheckingLink(false)
          }
        }, 1000)
      }
    }

    checkInitialSession()

    return () => {
      mounted = false
      subscription.data.subscription.unsubscribe()
    }
  }, [])

  const passwordValid =
    isValidPassword(password)

  const passwordsMatch =
    password.length > 0 &&
    password === confirmPassword

  const canSubmit =
    passwordValid &&
    passwordsMatch &&
    !loading

  async function handleUpdatePassword() {
    if (!canSubmit) return

    setLoading(true)
    setError('')
    setSuccess(false)

    const {
      error: updateError,
    } = await supabase.auth.updateUser({
      password,
    })

    if (updateError) {
      setError(
        'No se pudo cambiar la contraseña. El enlace puede haber expirado.'
      )

      setLoading(false)
      return
    }

    await supabase.auth.signOut()

    setSuccess(true)
    setLoading(false)
  }

  if (checkingLink) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator
          size="large"
          color="#4032C4"
        />

        <Text style={styles.loadingText}>
          Verificando enlace...
        </Text>
      </View>
    )
  }

  if (!validRecovery && !success) {
    return (
      <View style={styles.invalidScreen}>
        <View style={styles.invalidIcon}>
          <Text style={styles.invalidIconText}>
            !
          </Text>
        </View>

        <Text style={styles.invalidTitle}>
          Link inválido o expirado
        </Text>

        <Text style={styles.invalidText}>
          El enlace para cambiar la contraseña ya no
          es válido. Solicitá un nuevo enlace.
        </Text>

        <Pressable
          onPress={() =>
            router.replace('/forgot-password')
          }
          style={styles.invalidButton}
        >
          <Text style={styles.invalidButtonText}>
            Solicitar nuevo enlace
          </Text>
        </Pressable>
      </View>
    )
  }

  if (success) {
    return (
      <View style={styles.successScreen}>
        <View style={styles.successIcon}>
          <Text style={styles.successIconText}>
            ✓
          </Text>
        </View>

        <Text style={styles.successTitle}>
          Password changed successfully!
        </Text>

        <Text style={styles.successText}>
          Your password has been successfully changed.
          Please use your new password when signing in.
        </Text>

        <AuthButton
          title="OK"
          onPress={() =>
            router.replace('/login')
          }
        />
      </View>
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
            onPress={() => router.replace('/login')}
          >
            <Text style={styles.back}>
              ‹
            </Text>
          </Pressable>

          <Text style={styles.headerTitle}>
            New password
          </Text>
        </View>

        <View style={styles.content}>
          <View style={styles.iconCircle}>
            <Text style={styles.icon}>
              🔒
            </Text>
          </View>

          <Text style={styles.title}>
            Create new password
          </Text>

          <Text style={styles.subtitle}>
            Your new password must be different
            from your previous password.
          </Text>

          <Text style={styles.label}>
            New password
          </Text>

          <View style={styles.passwordContainer}>
            <AuthInput
              value={password}
              onChangeText={(value) => {
                setPassword(value)
                setError('')
              }}
              placeholder="Enter new password"
              secureTextEntry={!showPassword}
              editable={!loading}
              error={
                password.length > 0 &&
                !passwordValid
              }
            />

            <Pressable
              onPress={() =>
                setShowPassword(!showPassword)
              }
              style={styles.eye}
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
              placeholder="Confirm new password"
              secureTextEntry={!showConfirm}
              editable={!loading}
              error={
                confirmPassword.length > 0 &&
                !passwordsMatch
              }
            />

            <Pressable
              onPress={() =>
                setShowConfirm(!showConfirm)
              }
              style={styles.eye}
            >
              <Text style={styles.eyeText}>
                {showConfirm ? 'Hide' : 'Show'}
              </Text>
            </Pressable>
          </View>

          {error.length > 0 && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>
                {error}
              </Text>
            </View>
          )}

          <AuthButton
            title="Change password"
            onPress={handleUpdatePassword}
            disabled={!canSubmit}
            loading={loading}
          />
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

  loadingScreen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    color: '#777777',
    marginTop: 15,
    fontSize: 13,
  },

  invalidScreen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },

  invalidIcon: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#FFF1F3',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 25,
  },

  invalidIconText: {
    color: '#D93652',
    fontSize: 42,
    fontWeight: '800',
  },

  invalidTitle: {
    color: '#4032C4',
    fontSize: 23,
    fontWeight: '800',
    textAlign: 'center',
  },

  invalidText: {
    color: '#777777',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 12,
    marginBottom: 25,
  },

  invalidButton: {
    backgroundColor: '#4032C4',
    height: 52,
    width: '100%',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  invalidButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  successScreen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },

  successIcon: {
    width: 95,
    height: 95,
    borderRadius: 48,
    backgroundColor: '#F1F0FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 25,
  },

  successIconText: {
    color: '#4032C4',
    fontSize: 45,
    fontWeight: '800',
  },

  successTitle: {
    color: '#4032C4',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 12,
  },

  successText: {
    color: '#777777',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 30,
  },

  header: {
    height: 105,
    backgroundColor: '#4032C4',
    paddingTop: 48,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
  },

  back: {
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
    paddingTop: 35,
  },

  iconCircle: {
    width: 85,
    height: 85,
    borderRadius: 43,
    backgroundColor: '#F1F0FA',
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },

  icon: {
    fontSize: 38,
  },

  title: {
    color: '#4032C4',
    fontSize: 23,
    fontWeight: '800',
    textAlign: 'center',
  },

  subtitle: {
    color: '#777777',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 15,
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

  errorBox: {
    backgroundColor: '#FFF1F3',
    borderRadius: 10,
    padding: 11,
    marginTop: 15,
    marginBottom: 15,
  },

  errorText: {
    color: '#D93652',
    fontSize: 12,
    textAlign: 'center',
  },
})