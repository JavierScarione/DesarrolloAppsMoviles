import { router, useLocalSearchParams } from 'expo-router';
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

import { supabase } from '../src/lib/supabase';

type Reading = {
  id: string;
  moisture_pct: number;
  temp_c: number;
  rain_mm: number | null;
  measured_at: string;
};

type Station = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  readings: Reading[];
};

type Valve = {
  id: string;
  name: string;
  status: 'open' | 'closed';
};

type Plot = {
  id: string;
  name: string;
  crop: string | null;
  threshold_min: number;
  threshold_max: number;
  stations: Station[];
  valves: Valve[];
};

function getStatus(
  reading: Reading | null,
  min: number,
  max: number
) {
  if (!reading) {
    return {
      label: 'Sin lectura',
      color: '#757575',
      icon: '⚪',
    };
  }

  const age =
    Date.now() -
    new Date(reading.measured_at).getTime();

  if (age > 15 * 60 * 1000) {
    return {
      label: 'Lectura desactualizada',
      color: '#757575',
      icon: '⚪',
    };
  }

  if (reading.moisture_pct < min) {
    return {
      label: 'Seco',
      color: '#D32F2F',
      icon: '🔴',
    };
  }

  if (reading.moisture_pct <= max) {
    return {
      label: 'Óptimo',
      color: '#2E7D32',
      icon: '🟢',
    };
  }

  return {
    label: 'Húmedo',
    color: '#1976D2',
    icon: '🔵',
  };
}

function formatDate(date: string) {
  return new Date(date).toLocaleString(
    'es-AR'
  );
}

export default function DetalleLoteScreen() {
  const { id } = useLocalSearchParams<{
    id: string;
  }>();

  const [plot, setPlot] =
    useState<Plot | null>(null);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    loadPlot();
  }, [id]);

  async function loadPlot() {
    if (!id) {
      return;
    }

    try {
      setLoading(true);

      const { data, error } =
        await supabase
          .from('plots')
          .select(`
            id,
            name,
            crop,
            threshold_min,
            threshold_max,
            stations (
              id,
              name,
              lat,
              lng,
              readings (
                id,
                moisture_pct,
                temp_c,
                rain_mm,
                measured_at
              )
            ),
            valves (
              id,
              name,
              status
            )
          `)
          .eq('id', id)
          .single();

      if (error) {
        throw error;
      }

      setPlot(data as Plot);
    } catch (error) {
      console.error(
        'Error cargando lote:',
        error
      );

      Alert.alert(
        'Error',
        'No se pudo cargar el lote.'
      );
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color="#2E7D32"
        />

        <Text>
          Cargando lote...
        </Text>
      </View>
    );
  }

  if (!plot) {
    return (
      <View style={styles.center}>
        <Text>
          No se encontró el lote.
        </Text>
      </View>
    );
  }

  const station = plot.stations?.[0];

  const readings =
    station?.readings ?? [];

  const latest =
    [...readings].sort(
      (a, b) =>
        new Date(
          b.measured_at
        ).getTime() -
        new Date(
          a.measured_at
        ).getTime()
    )[0] ?? null;

  const status = getStatus(
    latest,
    plot.threshold_min,
    plot.threshold_max
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
        >
          <Text style={styles.back}>
            ← Volver
          </Text>
        </Pressable>

        <Text style={styles.title}>
          {plot.name}
        </Text>

        <Text style={styles.crop}>
          {plot.crop ?? 'Sin cultivo'}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statusCard}>
          <Text style={styles.statusIcon}>
            {status.icon}
          </Text>

          <View>
            <Text style={styles.statusTitle}>
              Estado del lote
            </Text>

            <Text
              style={[
                styles.statusLabel,
                {
                  color: status.color,
                },
              ]}
            >
              {status.label}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Última lectura
          </Text>

          <View style={styles.dataGrid}>
            <View style={styles.data}>
              <Text style={styles.dataLabel}>
                Humedad
              </Text>

              <Text style={styles.dataValue}>
                {latest
                  ? `${latest.moisture_pct}%`
                  : '--'}
              </Text>
            </View>

            <View style={styles.data}>
              <Text style={styles.dataLabel}>
                Temperatura
              </Text>

              <Text style={styles.dataValue}>
                {latest
                  ? `${latest.temp_c} °C`
                  : '--'}
              </Text>
            </View>

            <View style={styles.data}>
              <Text style={styles.dataLabel}>
                Lluvia
              </Text>

              <Text style={styles.dataValue}>
                {latest?.rain_mm != null
                  ? `${latest.rain_mm} mm`
                  : '--'}
              </Text>
            </View>
          </View>

          {latest && (
            <Text style={styles.date}>
              Medición:{' '}
              {formatDate(
                latest.measured_at
              )}
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Umbrales de humedad
          </Text>

          <View style={styles.thresholds}>
            <View>
              <Text style={styles.dataLabel}>
                Mínimo
              </Text>

              <Text style={styles.threshold}>
                {plot.threshold_min}%
              </Text>
            </View>

            <View>
              <Text style={styles.dataLabel}>
                Máximo
              </Text>

              <Text style={styles.threshold}>
                {plot.threshold_max}%
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Estación
          </Text>

          <Text style={styles.stationName}>
            {station?.name ?? 'Sin estación'}
          </Text>

          {station && (
            <Text style={styles.coordinates}>
              Lat: {station.lat}
              {'\n'}
              Lng: {station.lng}
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Válvulas
          </Text>

          {plot.valves?.length ? (
            plot.valves.map((valve) => (
              <View
                key={valve.id}
                style={styles.valveRow}
              >
                <Text style={styles.valveName}>
                  {valve.name}
                </Text>

                <Text
                  style={{
                    color:
                      valve.status ===
                      'open'
                        ? '#2E7D32'
                        : '#757575',
                    fontWeight: 'bold',
                  }}
                >
                  {valve.status ===
                  'open'
                    ? 'ABIERTA'
                    : 'CERRADA'}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.empty}>
              No hay válvulas configuradas.
            </Text>
          )}
        </View>

        <Pressable
          style={styles.commandButton}
          onPress={() =>
            Alert.alert(
              'Próximamente',
              'La emisión de comandos de riego se implementará en el siguiente paso.'
            )
          }
        >
          <Text style={styles.commandText}>
            Controlar riego
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E8F5E9',
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
  },

  header: {
    paddingTop: 55,
    paddingHorizontal: 20,
    paddingBottom: 15,
  },

  back: {
    color: '#2E7D32',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },

  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#2E7D32',
    textAlign: 'center',
  },

  crop: {
    textAlign: 'center',
    color: '#666',
    marginTop: 4,
  },

  content: {
    padding: 15,
    paddingBottom: 40,
  },

  statusCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    elevation: 3,
  },

  statusIcon: {
    fontSize: 40,
    marginRight: 15,
  },

  statusTitle: {
    color: '#777',
    fontSize: 14,
  },

  statusLabel: {
    fontSize: 21,
    fontWeight: 'bold',
    marginTop: 3,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    elevation: 2,
  },

  cardTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },

  dataGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  data: {
    alignItems: 'center',
    flex: 1,
  },

  dataLabel: {
    color: '#777',
    fontSize: 13,
  },

  dataValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginTop: 4,
  },

  date: {
    textAlign: 'center',
    color: '#777',
    marginTop: 18,
    fontSize: 12,
  },

  thresholds: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },

  threshold: {
    color: '#2E7D32',
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 4,
  },

  stationName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },

  coordinates: {
    color: '#777',
    marginTop: 7,
    lineHeight: 21,
  },

  valveRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },

  valveName: {
    color: '#444',
  },

  empty: {
    color: '#777',
  },

  commandButton: {
    backgroundColor: '#2E7D32',
    borderRadius: 14,
    height: 55,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },

  commandText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
  },
});