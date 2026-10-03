import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { supabase } from '../../src/lib/supabase';

type Reading = {
  moisture_pct: number;
  temp_c: number;
  measured_at: string;
};

type Plot = {
  id: string;
  name: string;
  crop: string | null;
  threshold_min: number;
  threshold_max: number;
  stations: {
    id: string;
    name: string;
    readings: Reading[];
  }[];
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
      label: 'Sin conexión',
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

export default function LotesScreen() {
  const [plots, setPlots] = useState<Plot[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadPlots() {
    try {
      setLoading(true);

      const { data, error } = await supabase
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
            readings (
              moisture_pct,
              temp_c,
              measured_at
            )
          )
        `)
        .order('name');

      if (error) {
        throw error;
      }

      setPlots((data ?? []) as Plot[]);
    } catch (error) {
      console.error(
        'Error cargando lotes:',
        error
      );

      Alert.alert(
        'Error',
        'No se pudieron cargar los lotes.'
      );
    } finally {
      setLoading(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadPlots();
    }, [])
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color="#2E7D32"
        />

        <Text style={styles.loadingText}>
          Cargando lotes...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Lotes
      </Text>

      <Text style={styles.subtitle}>
        Estancia Didáctica Concordia
      </Text>

      <FlatList
        data={plots}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const station =
            item.stations?.[0];

          const readings =
            station?.readings ?? [];

          const reading =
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
            reading,
            item.threshold_min,
            item.threshold_max
          );

          return (
            <Pressable
              style={styles.card}
              onPress={() =>
                router.push({
                  pathname:
                    '/detalle-lote',
                  params: {
                    id: item.id,
                  },
                })
              }
            >
              <View style={styles.headerRow}>
                <View style={styles.nameContainer}>
                  <Text style={styles.plotName}>
                    {item.name}
                  </Text>

                  <Text style={styles.crop}>
                    Cultivo:{' '}
                    {item.crop ??
                      'Sin especificar'}
                  </Text>
                </View>

                <View style={styles.status}>
                  <Text style={styles.statusIcon}>
                    {status.icon}
                  </Text>

                  <Text
                    style={[
                      styles.statusText,
                      {
                        color:
                          status.color,
                      },
                    ]}
                  >
                    {status.label}
                  </Text>
                </View>
              </View>

              <View style={styles.separator} />

              <View style={styles.dataRow}>
                <View style={styles.dataBox}>
                  <Text style={styles.label}>
                    Humedad
                  </Text>

                  <Text style={styles.value}>
                    {reading
                      ? `${reading.moisture_pct}%`
                      : '--'}
                  </Text>
                </View>

                <View style={styles.dataBox}>
                  <Text style={styles.label}>
                    Temperatura
                  </Text>

                  <Text style={styles.value}>
                    {reading
                      ? `${reading.temp_c} °C`
                      : '--'}
                  </Text>
                </View>

                <View style={styles.dataBox}>
                  <Text style={styles.label}>
                    Estación
                  </Text>

                  <Text
                    style={styles.station}
                    numberOfLines={1}
                  >
                    {station?.name ?? '--'}
                  </Text>
                </View>
              </View>

              <View style={styles.thresholdRow}>
                <Text>
                  Mín: {item.threshold_min}%
                </Text>

                <Text>
                  Máx: {item.threshold_max}%
                </Text>

                <Text style={styles.detail}>
                  Ver detalle →
                </Text>
              </View>
            </Pressable>
          );
        }}
      />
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
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    marginTop: 10,
    color: '#555',
  },

  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2E7D32',
    textAlign: 'center',
  },

  subtitle: {
    marginTop: 4,
    marginBottom: 18,
    color: '#555',
    textAlign: 'center',
  },

  list: {
    paddingBottom: 30,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 17,
    marginBottom: 14,
    elevation: 3,
  },

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  nameContainer: {
    flex: 1,
  },

  plotName: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#222',
  },

  crop: {
    marginTop: 4,
    color: '#666',
  },

  status: {
    alignItems: 'center',
    marginLeft: 10,
  },

  statusIcon: {
    fontSize: 22,
  },

  statusText: {
    fontWeight: 'bold',
    marginTop: 2,
  },

  separator: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 14,
  },

  dataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  dataBox: {
    alignItems: 'center',
    flex: 1,
  },

  label: {
    color: '#777',
    fontSize: 12,
  },

  value: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginTop: 3,
  },

  station: {
    fontSize: 13,
    fontWeight: 'bold',
    marginTop: 5,
    color: '#444',
    maxWidth: 95,
  },

  thresholdRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    fontSize: 12,
  },

  detail: {
    color: '#2E7D32',
    fontWeight: 'bold',
  },
});