import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { supabase } from '../src/lib/supabase';

type Membership = {
  organization_id: string;
  role: string;
};

type Organization = {
  id: string;
  name: string;
  region: string | null;
};

type Reading = {
  measured_at: string;
};

export default function DiagnosticoScreen() {
  const [userId, setUserId] = useState<string | null>(
    null
  );

  const [role, setRole] = useState<string | null>(
    null
  );

  const [organization, setOrganization] =
    useState<Organization | null>(null);

  const [lastTick, setLastTick] =
    useState<Reading | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(
    null
  );

  const loadDiagnostic = useCallback(async () => {
    try {
      setError(null);

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        throw new Error(
          'No hay una sesión iniciada.'
        );
      }

      setUserId(user.id);

      const { data: membershipData, error: membershipError } =
        await supabase
          .from('memberships')
          .select('organization_id, role')
          .eq('user_id', user.id)
          .limit(1)
          .maybeSingle();

      if (membershipError) {
        throw membershipError;
      }

      if (!membershipData) {
        setOrganization(null);
        setRole(null);
        setLastTick(null);
        return;
      }

      const membership =
        membershipData as Membership;

      setRole(membership.role);

      const { data: organizationData, error: organizationError } =
        await supabase
          .from('organizations')
          .select('id, name, region')
          .eq(
            'id',
            membership.organization_id
          )
          .maybeSingle();

      if (organizationError) {
        throw organizationError;
      }

      setOrganization(
        organizationData as Organization | null
      );

      /*
       * Buscamos la lectura más reciente.
       *
       * Como las lecturas representan los ticks del
       * simulador, la fecha de measured_at nos permite
       * calcular el lag aparente.
       */
      const { data: readingData, error: readingError } =
        await supabase
          .from('readings')
          .select('measured_at')
          .order('measured_at', {
            ascending: false,
          })
          .limit(1)
          .maybeSingle();

      if (readingError) {
        throw readingError;
      }

      setLastTick(
        readingData as Reading | null
      );
    } catch (err) {
      console.error(
        'Error cargando diagnóstico:',
        err
      );

      setError(
        'No se pudo cargar la información de diagnóstico.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDiagnostic();
  }, [loadDiagnostic]);

  function getLagText() {
    if (!lastTick) {
      return 'Sin datos';
    }

    const milliseconds =
      Date.now() -
      new Date(
        lastTick.measured_at
      ).getTime();

    const seconds = Math.max(
      0,
      Math.floor(milliseconds / 1000)
    );

    if (seconds < 60) {
      return `${seconds} s`;
    }

    const minutes = Math.floor(
      seconds / 60
    );

    if (minutes < 60) {
      return `${minutes} min`;
    }

    const hours = Math.floor(
      minutes / 60
    );

    return `${hours} h`;
  }

  function getLastTickText() {
    if (!lastTick) {
      return 'Sin lecturas';
    }

    return new Date(
      lastTick.measured_at
    ).toLocaleString('es-AR');
  }

  function getRoleText() {
    switch (role) {
      case 'producer':
        return 'Productor';

      case 'operator':
        return 'Operador de riego';

      case 'advisor':
        return 'Asesor';

      default:
        return role ?? 'Sin rol';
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
          Cargando diagnóstico...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Ionicons
          name="alert-circle-outline"
          size={55}
          color="#C62828"
        />

        <Text style={styles.errorTitle}>
          Error
        </Text>

        <Text style={styles.errorText}>
          {error}
        </Text>

        <Pressable
          style={styles.retryButton}
          onPress={() => {
            setLoading(true);
            loadDiagnostic();
          }}
        >
          <Text style={styles.retryText}>
            Reintentar
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await loadDiagnostic();
            }}
            colors={['#2E7D32']}
          />
        }
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color="#222"
            />
          </Pressable>

          <View>
            <Text style={styles.title}>
              Diagnóstico
            </Text>

            <Text style={styles.subtitle}>
              Estado de conexión y telemetría
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons
              name="person-circle-outline"
              size={30}
              color="#2E7D32"
            />

            <Text style={styles.cardTitle}>
              Usuario
            </Text>
          </View>

          <Text style={styles.label}>
            ID de usuario
          </Text>

          <Text style={styles.value}>
            {userId ?? 'No disponible'}
          </Text>

          <Text style={styles.label}>
            Rol
          </Text>

          <Text style={styles.value}>
            {getRoleText()}
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons
              name="business-outline"
              size={30}
              color="#2E7D32"
            />

            <Text style={styles.cardTitle}>
              Establecimiento
            </Text>
          </View>

          <Text style={styles.value}>
            {organization?.name ??
              'Sin establecimiento'}
          </Text>

          {organization?.region ? (
            <Text style={styles.region}>
              Región: {organization.region}
            </Text>
          ) : null}
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons
              name="pulse-outline"
              size={30}
              color="#2E7D32"
            />

            <Text style={styles.cardTitle}>
              Telemetría
            </Text>
          </View>

          <Text style={styles.label}>
            Último tick recibido
          </Text>

          <Text style={styles.value}>
            {getLastTickText()}
          </Text>

          <Text style={styles.label}>
            Lag aparente
          </Text>

          <Text style={styles.lagValue}>
            {getLagText()}
          </Text>
        </View>

        <View style={styles.infoCard}>
          <Ionicons
            name="information-circle-outline"
            size={24}
            color="#1565C0"
          />

          <Text style={styles.infoText}>
            El diagnóstico es una vista académica
            para observar el estado de la sesión y
            la antigüedad de la última lectura.
          </Text>
        </View>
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
    paddingTop: 45,
    paddingBottom: 100,
  },

  center: {
    flex: 1,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },

  loadingText: {
    marginTop: 12,
    color: '#555',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    elevation: 2,
  },

  title: {
    fontSize: 29,
    fontWeight: 'bold',
    color: '#1B5E20',
  },

  subtitle: {
    color: '#666',
    marginTop: 3,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 15,
    elevation: 3,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 17,
  },

  cardTitle: {
    marginLeft: 9,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#222',
  },

  label: {
    color: '#777',
    fontSize: 13,
    marginTop: 9,
  },

  value: {
    color: '#222',
    fontSize: 15,
    marginTop: 4,
  },

  region: {
    color: '#777',
    marginTop: 5,
  },

  lagValue: {
    color: '#2E7D32',
    fontSize: 25,
    fontWeight: 'bold',
    marginTop: 4,
  },

  infoCard: {
    backgroundColor: '#E3F2FD',
    borderRadius: 15,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },

  infoText: {
    flex: 1,
    marginLeft: 10,
    color: '#315B7A',
    lineHeight: 20,
  },

  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#222',
    marginTop: 12,
  },

  errorText: {
    marginTop: 8,
    color: '#666',
    textAlign: 'center',
  },

  retryButton: {
    marginTop: 20,
    backgroundColor: '#2E7D32',
    borderRadius: 10,
    paddingHorizontal: 25,
    paddingVertical: 13,
  },

  retryText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});