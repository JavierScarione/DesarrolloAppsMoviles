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

import { supabase } from '../../src/lib/supabase';

type Plot = {
  id: string;
  name: string;
  crop?: string | null;
  min_moisture?: number | null;
  max_moisture?: number | null;
};

type Station = {
  id: string;
  plot_id?: string | null;
};

type Reading = {
  id: string;
  station_id?: string | null;
  plot_id?: string | null;
  moisture_pct: number | null;
  temp_c: number | null;
  measured_at: string;
};

type AlertItem = {
  id: string;
  plotId: string;
  plotName: string;
  type: 'dry' | 'stale';
  title: string;
  message: string;
  createdAt: string;
};

export default function AlertasScreen() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAlerts = useCallback(async () => {
    try {
      setError(null);

      /*
       * 1. Cargamos los lotes.
       */
      const { data: plotsData, error: plotsError } = await supabase
        .from('plots')
        .select('*')
        .order('name');

      if (plotsError) {
        throw plotsError;
      }

      const plots = (plotsData || []) as Plot[];

      if (plots.length === 0) {
        setAlerts([]);
        return;
      }

      /*
       * 2. Cargamos las estaciones.
       *
       * Las lecturas están relacionadas con las estaciones mediante
       * station_id. Cada estación pertenece a un lote mediante plot_id.
       */
      const plotIds = plots.map((plot) => plot.id);

      const { data: stationsData, error: stationsError } = await supabase
        .from('stations')
        .select('id, plot_id')
        .in('plot_id', plotIds);

      if (stationsError) {
        throw stationsError;
      }

      const stations = (stationsData || []) as Station[];

      /*
       * Creamos una relación:
       *
       * station_id -> plot_id
       */
      const stationToPlot = new Map<string, string>();

      stations.forEach((station) => {
        if (station.id && station.plot_id) {
          stationToPlot.set(station.id, station.plot_id);
        }
      });

      /*
       * 3. Cargamos las lecturas.
       */
      const { data: readingsData, error: readingsError } = await supabase
        .from('readings')
        .select('*')
        .order('measured_at', {
          ascending: false,
        });

      if (readingsError) {
        throw readingsError;
      }

      const readings = (readingsData || []) as Reading[];

      buildAlerts(
        plots,
        readings,
        stationToPlot
      );
    } catch (err) {
      console.error('Error cargando alertas:', err);

      setError(
        'No se pudieron cargar las alertas. Revisá la conexión e intentá nuevamente.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  function buildAlerts(
    plots: Plot[],
    readings: Reading[],
    stationToPlot: Map<string, string>
  ) {
    const result: AlertItem[] = [];

    plots.forEach((plot) => {
      /*
       * Buscamos todas las lecturas que pertenecen al lote.
       *
       * Primero usamos plot_id por si la tabla lo tiene.
       * Si no, usamos station_id -> plot_id.
       */
      const plotReadings = readings
        .filter((reading) => {
          if (reading.plot_id === plot.id) {
            return true;
          }

          if (
            reading.station_id &&
            stationToPlot.get(reading.station_id) === plot.id
          ) {
            return true;
          }

          return false;
        })
        .sort(
          (a, b) =>
            new Date(b.measured_at).getTime() -
            new Date(a.measured_at).getTime()
        );

      /*
       * Tomamos únicamente la lectura más reciente.
       */
      const latest = plotReadings[0];

      /*
       * Si el lote no tiene ninguna lectura, no generamos
       * una alerta artificial.
       */
      if (!latest) {
        return;
      }

      const measuredAt = new Date(latest.measured_at);

      const ageMinutes =
        (Date.now() - measuredAt.getTime()) / (1000 * 60);

      /*
       * RF-20:
       * una lectura con más de 15 minutos se considera stale.
       *
       * Esta condición tiene prioridad sobre humedad baja,
       * igual que en el semáforo del mapa.
       */
      if (ageMinutes > 15) {
        result.push({
          id: `stale-${plot.id}`,
          plotId: plot.id,
          plotName: plot.name,
          type: 'stale',
          title: 'Estación sin datos',
          message: `La última lectura fue hace ${formatAge(ageMinutes)}.`,
          createdAt: latest.measured_at,
        });

        return;
      }

      /*
       * RF-19:
       * humedad por debajo del umbral mínimo.
       */
      const minimum = plot.min_moisture ?? 25;
      const moisture = latest.moisture_pct;

      if (moisture !== null && moisture < minimum) {
        result.push({
          id: `dry-${plot.id}`,
          plotId: plot.id,
          plotName: plot.name,
          type: 'dry',
          title: 'Humedad baja',
          message: `Humedad ${moisture}% por debajo del umbral mínimo de ${minimum}%.`,
          createdAt: latest.measured_at,
        });
      }
    });

    /*
     * Las alertas más recientes aparecen primero.
     */
    result.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

    setAlerts(result);
  }

  function formatAge(minutes: number) {
    if (minutes < 60) {
      return `${Math.floor(minutes)} min`;
    }

    const hours = Math.floor(minutes / 60);

    if (hours < 24) {
      return `${hours} h`;
    }

    const days = Math.floor(hours / 24);

    return `${days} día${days === 1 ? '' : 's'}`;
  }

  /*
   * En lugar de useFocusEffect usamos useEffect.
   *
   * Así no necesitamos instalar @react-navigation/native.
   *
   * La pantalla carga las alertas al entrar.
   */
  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  async function handleRefresh() {
    setRefreshing(true);
    await loadAlerts();
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2E7D32" />

        <Text style={styles.loadingText}>
          Cargando alertas...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorIcon}>!</Text>

        <Text style={styles.errorTitle}>
          No se pudieron cargar las alertas
        </Text>

        <Text style={styles.errorText}>
          {error}
        </Text>

        <Pressable
          style={styles.retryButton}
          onPress={() => {
            setLoading(true);
            loadAlerts();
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
            onRefresh={handleRefresh}
            colors={['#2E7D32']}
          />
        }
      >
        <Text style={styles.title}>
          Alertas
        </Text>

        <Text style={styles.subtitle}>
          Situaciones que requieren atención en los lotes.
        </Text>

        {alerts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>
              ✓
            </Text>

            <Text style={styles.emptyTitle}>
              No hay alertas activas
            </Text>

            <Text style={styles.emptyText}>
              Todos los lotes están funcionando dentro de
              las condiciones conocidas.
            </Text>
          </View>
        ) : (
          alerts.map((alert) => (
            <Pressable
              key={alert.id}
              style={[
                styles.alertCard,
                alert.type === 'dry'
                  ? styles.dryCard
                  : styles.staleCard,
              ]}
              onPress={() =>
                router.push({
                  pathname: '/detalle-lote',
                  params: {
                    id: alert.plotId,
                  },
                })
              }
            >
              <View
                style={[
                  styles.alertIcon,
                  alert.type === 'dry'
                    ? styles.dryIcon
                    : styles.staleIcon,
                ]}
              >
                <Text style={styles.alertIconText}>
                  {alert.type === 'dry' ? '!' : '◷'}
                </Text>
              </View>

              <View style={styles.alertBody}>
                <Text style={styles.plotName}>
                  {alert.plotName}
                </Text>

                <Text style={styles.alertTitle}>
                  {alert.title}
                </Text>

                <Text style={styles.alertMessage}>
                  {alert.message}
                </Text>

                <Text style={styles.alertDate}>
                  {new Date(
                    alert.createdAt
                  ).toLocaleString('es-AR')}
                </Text>
              </View>
            </Pressable>
          ))
        )}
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
    paddingBottom: 90,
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

  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    elevation: 3,
  },

  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#E8F5E9',
    color: '#2E7D32',
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 15,
    overflow: 'hidden',
  },

  emptyTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 8,
  },

  emptyText: {
    textAlign: 'center',
    color: '#666',
    lineHeight: 20,
  },

  alertCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 13,
    flexDirection: 'row',
    elevation: 3,
    borderLeftWidth: 5,
  },

  dryCard: {
    borderLeftColor: '#C62828',
  },

  staleCard: {
    borderLeftColor: '#757575',
  },

  alertIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },

  dryIcon: {
    backgroundColor: '#FFEBEE',
  },

  staleIcon: {
    backgroundColor: '#EEEEEE',
  },

  alertIconText: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#555',
  },

  alertBody: {
    flex: 1,
  },

  plotName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222',
  },

  alertTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginTop: 3,
  },

  alertMessage: {
    color: '#666',
    fontSize: 14,
    lineHeight: 19,
    marginTop: 4,
  },

  alertDate: {
    color: '#999',
    fontSize: 12,
    marginTop: 8,
  },

  errorIcon: {
    width: 55,
    height: 55,
    borderRadius: 28,
    backgroundColor: '#FFEBEE',
    color: '#C62828',
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 32,
    fontWeight: 'bold',
    overflow: 'hidden',
    marginBottom: 15,
  },

  errorTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#222',
    textAlign: 'center',
  },

  errorText: {
    marginTop: 8,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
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
    fontSize: 15,
  },
});