import { useRouter } from 'expo-router'
import {
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native'

import { supabase } from '../lib/supabase'

export default function HomeScreen() {
  const router = useRouter()

  async function logout() {
    await supabase.auth.signOut()
    router.replace('/login')
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          iBank
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Welcome!
          </Text>

          <Text style={styles.cardText}>
            You are successfully signed in.
          </Text>
        </View>

        <Pressable
          onPress={logout}
          style={styles.button}
        >
          <Text style={styles.buttonText}>
            Sign out
          </Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F7F7FB',
  },

  header: {
    height: 110,
    backgroundColor: '#4032C4',
    paddingTop: 55,
    paddingHorizontal: 25,
    justifyContent: 'center',
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },

  content: {
    padding: 25,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 25,
    elevation: 2,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  cardTitle: {
    color: '#4032C4',
    fontSize: 24,
    fontWeight: '800',
  },

  cardText: {
    color: '#777777',
    fontSize: 14,
    marginTop: 8,
  },

  button: {
    marginTop: 25,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#4032C4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
})