import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { supabase } from '../../src/lib/supabase';

type Membership = {
  role: string;
  organizations: {
    name: string;
    region: string;
  } | null;
};

export default function CuentaScreen() {
  const [email, setEmail] =
    useState('');

  const [membership, setMembership] =
    useState<Membership | null>(null);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    loadAccount();
  }, []);

  async function loadAccount() {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        return;
      }

      setEmail(user.email ?? '');

      const { data, error } =
        await supabase
          .from('memberships')
          .select(`
            role,
            organizations (
              name,
              region
            )
          `)
          .eq('user_id', user.id)
          .maybeSingle();

      if (error) {
        throw error;
      }

      setMembership(
        data as Membership | null
      );
    } catch (error) {
      console.error(
        'Error cargando cuenta:',
        error
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    Alert.alert(
      'Cerrar sesión',
      '¿Querés cerrar la sesión?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: async () => {
            const { error } =
              await supabase.auth.signOut();

            if (error) {
              Alert.alert(
                'Error',
                'No se pudo cerrar la sesión.'
              );

              return;
            }

            router.replace('/');
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color="#2E7D32"
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Cuenta
      </Text>

      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {email
            ? email[0].toUpperCase()
            : '?'}
        </Text>
      </View>

      <Text style={styles.email}>
        {email}
      </Text>

      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>
            Rol
          </Text>

          <Text style={styles.value}>
            {membership?.role ??
              'Sin rol'}
          </Text>
        </View>

        <View style={styles.separator} />

        <View style={styles.row}>
          <Text style={styles.label}>
            Organización
          </Text>

          <Text
            style={styles.value}
            numberOfLines={2}
          >
            {membership?.organizations
              ?.name ??
              'Sin organización'}
          </Text>
        </View>

        <View style={styles.separator} />

        <View style={styles.row}>
          <Text style={styles.label}>
            Región
          </Text>

          <Text style={styles.value}>
            {membership?.organizations
              ?.region ??
              'Sin región'}
          </Text>
        </View>
      </View>

      <Pressable
        style={styles.logout}
        onPress={handleLogout}
      >
        <Text style={styles.logoutText}>
          Cerrar sesión
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    paddingTop: 55,
    paddingHorizontal: 20,
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
  },

  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2E7D32',
  },

  avatar: {
    marginTop: 30,
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#2E7D32',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: 'bold',
  },

  email: {
    marginTop: 15,
    fontSize: 17,
    color: '#444',
  },

  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    marginTop: 25,
    padding: 20,
    elevation: 3,
  },

  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  label: {
    color: '#777',
  },

  value: {
    color: '#333',
    fontWeight: 'bold',
    maxWidth: '60%',
    textAlign: 'right',
  },

  separator: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: 16,
  },

  logout: {
    width: '100%',
    height: 52,
    backgroundColor: '#D32F2F',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 25,
  },

  logoutText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});