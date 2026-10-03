import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { supabase } from '../../src/lib/supabase';

type AlertItem = {
  id: string;
  plot_id: string;
  type: string;
  payload: unknown;
  created_at: string;
  read_at: string | null;
  plots?: {
    name: string;
  } | null;
};

export default function AlertasScreen() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadAlerts() {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('alerts')
        .select(`
          id,
          plot_id,
          type,
          payload,
          created_at,
          read_at,
          plots (
            name
          )
        `)
        .order('created_at', {
          ascending: false,
        });

      if (error) {
        throw error;
      }

      const formattedAlerts: AlertItem[] = (data ?? []).map(
        (item) => ({
          id: item.id,
          plot_id: item.plot_id,
          type: item.type,
          payload: item.payload,
          created_at: item.created_at,
          read_at: item.read_at,
          plots: Array.isArray(item.plots)
            ? item.plots[0] ?? null
            : item.plots ?? null,
        })
      );

      setAlerts(formattedAlerts);
    } catch (error) {
      console.error(
        'Error cargando alertas:',
        error
      );
    } finally {
      setLoading(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadAlerts();
    }, [])
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color="#2E7D32"
        />

        <Text style={styles.loading}>
          Cargando alertas...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Alertas
      </Text>

      <Text style={styles.subtitle}>
        Eventos importantes de los lotes
      </Text>

      {alerts.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>
            ✓
          </Text>

          <Text style={styles.emptyTitle}>
            No hay alertas
          </Text>

          <Text style={styles.emptyText}>
            No existen alertas pendientes.
          </Text>
        </View>
      ) : (
        <FlatList
          data={alerts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View
              style={[
                styles.card,
                !item.read_at && styles.unread,
              ]}
            >
              <View style={styles.iconContainer}>
                <Text style={styles.icon}>
                  ⚠️
                </Text>
              </View>

              <View style={styles.alertContent}>
                <Text style={styles.alertTitle}>
                  {item.type}
                </Text>

                <Text style={styles.plotName}>
                  Lote:{' '}
                  {item.plots?.name ??
                    'Desconocido'}
                </Text>

                <Text style={styles.date}>
                  {new Date(
                    item.created_at
                  ).toLocaleString('es-AR')}
                </Text>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E8F5E9',
    paddingTop: 55,
    paddingHorizontal: 15,
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
  },

  loading: {
    marginTop: 10,
    color: '#555',
  },

  title: {
    textAlign: 'center',
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2E7D32',
  },

  subtitle: {
    textAlign: 'center',
    color: '#666',
    marginTop: 4,
    marginBottom: 20,
  },

  list: {
    paddingBottom: 30,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 15,
    marginBottom: 12,
    flexDirection: 'row',
    elevation: 2,
  },

  unread: {
    borderLeftWidth: 5,
    borderLeftColor: '#D32F2F',
  },

  iconContainer: {
    width: 45,
    alignItems: 'center',
    justifyContent: 'center',
  },

  icon: {
    fontSize: 25,
  },

  alertContent: {
    flex: 1,
  },

  alertTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#333',
  },

  plotName: {
    marginTop: 4,
    color: '#555',
  },

  date: {
    marginTop: 7,
    fontSize: 12,
    color: '#888',
  },

  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 80,
  },

  emptyIcon: {
    fontSize: 55,
    color: '#2E7D32',
  },

  emptyTitle: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginTop: 10,
  },

  emptyText: {
    marginTop: 5,
    color: '#666',
    textAlign: 'center',
  },
});