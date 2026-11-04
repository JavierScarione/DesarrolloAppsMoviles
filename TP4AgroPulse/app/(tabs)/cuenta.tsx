import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { supabase } from '../../src/lib/supabase';

type UserInfo = {
  id: string;
  email: string;
};

type Membership = {
  role: string | null;
  organization_id: string;
};

type Organization = {
  id: string;
  name: string;
};

export default function CuentaScreen() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [membership, setMembership] =
    useState<Membership | null>(null);
  const [organization, setOrganization] =
    useState<Organization | null>(null);

  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    loadAccount();
  }, []);

  async function loadAccount() {
    try {
      setLoading(true);

      const {
        data: { user: currentUser },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!currentUser) {
        setUser(null);
        return;
      }

      setUser({
        id: currentUser.id,
        email: currentUser.email ?? '',
      });

      const { data: membershipData, error: membershipError } =
        await supabase
          .from('memberships')
          .select('role, organization_id')
          .eq('user_id', currentUser.id)
          .limit(1)
          .maybeSingle();

      if (membershipError) {
        console.error(
          'Error obteniendo membresía:',
          membershipError
        );
      }

      if (membershipData) {
        setMembership(membershipData as Membership);

        const { data: organizationData, error: organizationError } =
          await supabase
            .from('organizations')
            .select('id, name')
            .eq(
              'id',
              membershipData.organization_id
            )
            .maybeSingle();

        if (organizationError) {
          console.error(
            'Error obteniendo establecimiento:',
            organizationError
          );
        }

        if (organizationData) {
          setOrganization(
            organizationData as Organization
          );
        }
      }
    } catch (error) {
      console.error('Error cargando cuenta:', error);

      Alert.alert(
        'Error',
        'No se pudieron cargar los datos de la cuenta.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    Alert.alert(
      'Cerrar sesión',
      '¿Querés cerrar la sesión actual?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoggingOut(true);

              const { error } =
                await supabase.auth.signOut();

              if (error) {
                throw error;
              }

              router.replace('/');
            } catch (error) {
              console.error(
                'Error cerrando sesión:',
                error
              );

              Alert.alert(
                'Error',
                'No se pudo cerrar la sesión.'
              );
            } finally {
              setLoggingOut(false);
            }
          },
        },
      ]
    );
  }

  function getRoleLabel(role: string | null | undefined) {
    switch (role) {
      case 'productor':
        return 'Productor';

      case 'operator':
      case 'operador':
        return 'Operador';

      case 'advisor':
      case 'asesor':
        return 'Asesor';

      case 'worker':
        return 'Worker';

      default:
        return role || 'Sin rol';
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color="#2E7D32"
        />

        <Text style={styles.loadingText}>
          Cargando cuenta...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Cuenta</Text>

        <Text style={styles.subtitle}>
          Información de la sesión y del establecimiento.
        </Text>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.email?.charAt(0).toUpperCase() || '?'}
            </Text>
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>
              Usuario AgroPulse
            </Text>

            <Text style={styles.email}>
              {user?.email || 'Sin correo'}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Datos de acceso
          </Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>
              Correo
            </Text>

            <Text style={styles.infoValue}>
              {user?.email || 'No disponible'}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>
              Rol
            </Text>

            <Text style={styles.infoValue}>
              {getRoleLabel(membership?.role)}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>
              Usuario ID
            </Text>

            <Text
              style={styles.infoValueSmall}
              numberOfLines={1}
            >
              {user?.id || 'No disponible'}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Establecimiento
          </Text>

          <View style={styles.organizationIcon}>
            <Text style={styles.organizationIconText}>
              ⌂
            </Text>
          </View>

          <Text style={styles.organizationName}>
            {organization?.name ||
              'Sin establecimiento'}
          </Text>

          <Text style={styles.organizationDescription}>
            Organización asociada a tu cuenta actual.
          </Text>
        </View>

        <View style={styles.permissionsCard}>
          <Text style={styles.cardTitle}>
            Permisos
          </Text>

          {membership?.role === 'productor' ? (
            <>
              <Text style={styles.permission}>
                ✓ Consultar lotes y lecturas
              </Text>

              <Text style={styles.permission}>
                ✓ Configurar umbrales
              </Text>

              <Text style={styles.permission}>
                ✓ Emitir comandos de riego
              </Text>
            </>
          ) : membership?.role === 'operator' ||
            membership?.role === 'operador' ? (
            <>
              <Text style={styles.permission}>
                ✓ Consultar lotes y lecturas
              </Text>

              <Text style={styles.permission}>
                ✓ Emitir comandos de riego
              </Text>
            </>
          ) : membership?.role === 'advisor' ||
            membership?.role === 'asesor' ? (
            <>
              <Text style={styles.permission}>
                ✓ Consultar lotes y lecturas
              </Text>

              <Text style={styles.permissionDisabled}>
                • Sin permisos para regar
              </Text>
            </>
          ) : (
            <Text style={styles.permissionDisabled}>
              No se pudo determinar el detalle de permisos.
            </Text>
          )}
        </View>

        <Pressable
          style={[
            styles.logoutButton,
            loggingOut && styles.disabledButton,
          ]}
          onPress={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? (
            <ActivityIndicator color="#C62828" />
          ) : (
            <Text style={styles.logoutText}>
              Cerrar sesión
            </Text>
          )}
        </Pressable>

        <Text style={styles.version}>
          AgroPulse · TP4 · Desarrollo y Arquitectura en
          aplicaciones móviles
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E8F5E9',
  },

  content: {
    padding: 20,
    paddingTop: 55,
    paddingBottom: 100,
  },

  center: {
    flex: 1,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    marginTop: 12,
    color: '#555',
    fontSize: 15,
  },

  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#1B5E20',
  },

  subtitle: {
    marginTop: 7,
    marginBottom: 22,
    color: '#666',
    fontSize: 15,
  },

  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 3,
    marginBottom: 15,
  },

  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2E7D32',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },

  avatarText: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: 'bold',
  },

  profileInfo: {
    flex: 1,
  },

  profileName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#222',
  },

  email: {
    marginTop: 4,
    fontSize: 14,
    color: '#666',
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    elevation: 3,
    marginBottom: 15,
  },

  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 15,
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },

  infoLabel: {
    color: '#666',
    fontSize: 14,
  },

  infoValue: {
    color: '#222',
    fontSize: 14,
    fontWeight: '600',
    maxWidth: '62%',
    textAlign: 'right',
  },

  infoValueSmall: {
    color: '#555',
    fontSize: 11,
    maxWidth: '65%',
    textAlign: 'right',
  },

  organizationIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },

  organizationIconText: {
    color: '#2E7D32',
    fontSize: 27,
    fontWeight: 'bold',
  },

  organizationName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#222',
  },

  organizationDescription: {
    marginTop: 5,
    color: '#777',
    fontSize: 14,
    lineHeight: 19,
  },

  permissionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    elevation: 3,
    marginBottom: 20,
  },

  permission: {
    color: '#2E7D32',
    fontSize: 14,
    marginBottom: 10,
    lineHeight: 20,
  },

  permissionDisabled: {
    color: '#888',
    fontSize: 14,
    marginBottom: 10,
    lineHeight: 20,
  },

  logoutButton: {
    height: 52,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C62828',
    alignItems: 'center',
    justifyContent: 'center',
  },

  disabledButton: {
    opacity: 0.6,
  },

  logoutText: {
    color: '#C62828',
    fontSize: 16,
    fontWeight: 'bold',
  },

  version: {
    textAlign: 'center',
    color: '#999',
    fontSize: 11,
    marginTop: 20,
    lineHeight: 16,
  },
});