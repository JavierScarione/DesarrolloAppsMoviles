import { Session } from '@supabase/supabase-js'
import {
    Slot,
    useRouter,
    useSegments,
} from 'expo-router'
import { useEffect, useState } from 'react'
import {
    ActivityIndicator,
    StyleSheet,
    View,
} from 'react-native'
import { supabase } from '../lib/supabase'

export default function RootLayout() {
  const router = useRouter()
  const segments = useSegments()

  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return

      setSession(data.session)
      setLoading(false)
    })

    const {
      data: listener,
    } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession)
        setLoading(false)
      }
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (loading) return

    const currentScreen = segments[0]

    const isAuthScreen =
      currentScreen === 'login' ||
      currentScreen === 'register' ||
      currentScreen === 'confirmation' ||
      currentScreen === 'forgot-password' ||
      currentScreen === 'reset-password'

    if (session && isAuthScreen) {
      router.replace('/home')
      return
    }

    if (!session && currentScreen === 'home') {
      router.replace('/login')
    }
  }, [session, loading, segments])

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator
          size="large"
          color="#4032C4"
        />
      </View>
    )
  }

  return <Slot />
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
})