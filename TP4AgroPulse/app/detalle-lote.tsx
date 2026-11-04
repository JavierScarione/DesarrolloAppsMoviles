import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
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

type Plot = {
  id: string;
  name: string;
  crop: string | null;
  geom: any;
  threshold_min: number | null;
  threshold_max: number | null;
};

type Station = {
  id: string;
  plot_id: string;
  name: string | null;
  lat: number | null;
  lng: number | null;
};

type Reading = {
  id: string;
  station_id: string;
  measured_at: string;
  moisture_pct: number;
  temp_c: number | null;
  rain_mm: number | null;
};

type Valve = {
  id: string;
  plot_id: string;
  name: string;
  status: 'open' | 'closed';
};

type PlotStatus =
  | 'optimal'
  | 'dry'
  | 'wet'
  | 'stale';

type LocationState =
  | 'unknown'
  | 'inside'
  | 'outside'
  | 'unavailable';

const STATUS = {
  optimal: {
    label: 'Óptimo',
    color: '#2E7D32',
    background: '#E8F5E9',
  },
  dry: {
    label: 'Seco',
    color: '#D32F2F',
    background: '#FFEBEE',
  },
  wet: {
    label: 'Húmedo',
    color: '#1976D2',
    background: '#E3F2FD',
  },
  stale: {
    label: 'Sin datos',
    color: '#757575',
    background: '#EEEEEE',
  },
};

function getStatus(
  reading: Reading | null,
  min: number,
  max: number
): PlotStatus {
  if (!reading) {
    return 'stale';
  }

  const age =
    (Date.now() -
      new Date(
        reading.measured_at
      ).getTime()) /
    60000;

  if (age > 15) {
    return 'stale';
  }

  if (
    reading.moisture_pct < min
  ) {
    return 'dry';
  }

  if (
    reading.moisture_pct > max
  ) {
    return 'wet';
  }

  return 'optimal';
}

function formatAge(
  date: string | null
) {
  if (!date) {
    return 'Sin lectura';
  }

  const minutes = Math.floor(
    (Date.now() -
      new Date(date).getTime()) /
      60000
  );

  if (minutes < 1) {
    return 'Hace menos de 1 min';
  }

  if (minutes < 60) {
    return `Hace ${minutes} min`;
  }

  const hours = Math.floor(
    minutes / 60
  );

  if (hours < 24) {
    return `Hace ${hours} h`;
  }

  const days = Math.floor(
    hours / 24
  );

  return `Hace ${days} día${
    days === 1 ? '' : 's'
  }`;
}

export default function DetalleLoteScreen() {
  const params =
    useLocalSearchParams<{
      id?: string;
      name?: string;
    }>();

  const plotId = params.id;

  const [plot, setPlot] =
    useState<Plot | null>(null);

  const [station, setStation] =
    useState<Station | null>(null);

  const [readings, setReadings] =
    useState<Reading[]>([]);

  const [valves, setValves] =
    useState<Valve[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [
    locationState,
    setLocationState,
  ] =
    useState<LocationState>(
      'unknown'
    );

  const [
    savingThreshold,
    setSavingThreshold,
  ] =
    useState(false);

  const [minThreshold, setMinThreshold] =
    useState(25);

  const [
    maxThreshold,
    setMaxThreshold,
  ] =
    useState(45);

  async function loadData() {
    if (!plotId) {
      Alert.alert(
        'Error',
        'No se recibió el lote.'
      );
      return;
    }

    try {
      setLoading(true);

      const {
        data: plotData,
        error: plotError,
      } = await supabase
        .from('plots')
        .select(
          'id, name, crop, geom, threshold_min, threshold_max'
        )
        .eq('id', plotId)
        .single();

      if (plotError) {
        throw plotError;
      }

      setPlot(plotData);

      const min =
        Number(
          plotData.threshold_min ??
            25
        );

      const max =
        Number(
          plotData.threshold_max ??
            45
        );

      setMinThreshold(min);
      setMaxThreshold(max);

      const {
        data: stationData,
        error: stationError,
      } = await supabase
        .from('stations')
        .select(
          'id, plot_id, name, lat, lng'
        )
        .eq(
          'plot_id',
          plotId
        )
        .limit(1)
        .maybeSingle();

      if (stationError) {
        throw stationError;
      }

      setStation(
        stationData
      );

      if (stationData) {
        const {
          data: readingsData,
          error: readingsError,
        } = await supabase
          .from('readings')
          .select(
            'id, station_id, measured_at, moisture_pct, temp_c, rain_mm'
          )
          .eq(
            'station_id',
            stationData.id
          )
          .order(
            'measured_at',
            {
              ascending: false,
            }
          )
          .limit(48);

        if (readingsError) {
          throw readingsError;
        }

        setReadings(
          readingsData || []
        );
      }

      const {
        data: valvesData,
        error: valvesError,
      } = await supabase
        .from('valves')
        .select(
          'id, plot_id, name, status'
        )
        .eq(
          'plot_id',
          plotId
        )
        .order('name');

      if (valvesError) {
        throw valvesError;
      }

      setValves(
        valvesData || []
      );
    } catch (error) {
      console.error(
        'Error detalle lote:',
        error
      );

      Alert.alert(
        'Error',
        'No se pudo cargar el detalle del lote.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [plotId]);

  const latestReading =
    readings[0] || null;

  const status = getStatus(
    latestReading,
    minThreshold,
    maxThreshold
  );

  const statusInfo =
    STATUS[status];

  const chartReadings =
    useMemo(() => {
      return [...readings]
        .reverse()
        .slice(-24);
    }, [readings]);

  const maxChartValue =
    Math.max(
      maxThreshold + 10,
      ...chartReadings.map(
        (item) =>
          item.moisture_pct
      ),
      50
    );

  const minChartValue =
    Math.min(
      0,
      ...chartReadings.map(
        (item) =>
          item.moisture_pct
      )
    );

  async function saveThreshold() {
    if (!plot) {
      return;
    }

    if (
      minThreshold < 0 ||
      minThreshold > 100 ||
      maxThreshold < 0 ||
      maxThreshold > 100
    ) {
      Alert.alert(
        'Valor inválido',
        'Los umbrales deben estar entre 0 y 100.'
      );
      return;
    }

    if (
      minThreshold >=
      maxThreshold
    ) {
      Alert.alert(
        'Valores inválidos',
        'El mínimo debe ser menor que el máximo.'
      );
      return;
    }

    try {
      setSavingThreshold(true);

      const {
        error,
      } = await supabase
        .from('plots')
        .update({
          threshold_min:
            minThreshold,
          threshold_max:
            maxThreshold,
        })
        .eq(
          'id',
          plot.id
        );

      if (error) {
        throw error;
      }

      Alert.alert(
        'Guardado',
        'Los umbrales fueron actualizados.'
      );

      await loadData();
    } catch (error) {
      console.error(
        'Error actualizando umbral:',
        error
      );

      Alert.alert(
        'Error',
        'No se pudieron guardar los umbrales.'
      );
    } finally {
      setSavingThreshold(false);
    }
  }

  async function checkLocation() {
    try {
      const {
        status,
      } =
        await Location.requestForegroundPermissionsAsync();

      if (
        status !==
        Location.PermissionStatus.GRANTED
      ) {
        setLocationState(
          'unavailable'
        );

        Alert.alert(
          'Ubicación no disponible',
          'La aplicación no tiene permiso para acceder al GPS.'
        );

        return;
      }

      if (
        !station ||
        station.lat === null ||
        station.lng === null
      ) {
        setLocationState(
          'unavailable'
        );
        return;
      }

      const location =
        await Location.getCurrentPositionAsync(
          {
            accuracy:
              Location.Accuracy.Balanced,
          }
        );

      const distance =
        getDistanceMeters(
          location.coords.latitude,
          location.coords.longitude,
          station.lat,
          station.lng
        );

      setLocationState(
        distance <= 500
          ? 'inside'
          : 'outside'
      );

      Alert.alert(
        'Ubicación',
        distance <= 500
          ? 'Estás cerca de este lote.'
          : 'Tu ubicación está fuera del área del lote.'
      );
    } catch (error) {
      console.error(
        'Error GPS:',
        error
      );

      setLocationState(
        'unavailable'
      );
    }
  }

  function goToCommand() {
    if (!plot) {
      return;
    }

    if (valves.length === 0) {
      Alert.alert(
        'Sin válvulas',
        'Este lote no tiene válvulas configuradas.'
      );
      return;
    }

    router.push({
      pathname:
        '/confirmar-comando',
      params: {
        plotId: plot.id,
        plotName:
          plot.name,
        valveId:
          valves[0].id,
        valveName:
          valves[0].name,
      },
    });
  }

  if (loading) {
    return (
      <View
        style={
          styles.center
        }
      >
        <ActivityIndicator
          size="large"
          color="#2E7D32"
        />

        <Text
          style={
            styles.loadingText
          }
        >
          Cargando lote...
        </Text>
      </View>
    );
  }

  if (!plot) {
    return (
      <View
        style={
          styles.center
        }
      >
        <Text
          style={
            styles.errorTitle
          }
        >
          Lote no encontrado
        </Text>

        <Pressable
          style={
            styles.primaryButton
          }
          onPress={() =>
            router.back()
          }
        >
          <Text
            style={
              styles.primaryButtonText
            }
          >
            Volver
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View
      style={
        styles.container
      }
    >
      <ScrollView
        contentContainerStyle={
          styles.content
        }
      >
        <View
          style={
            styles.topBar
          }
        >
          <Pressable
            onPress={() =>
              router.back()
            }
          >
            <Text
              style={
                styles.backText
              }
            >
              ‹ Volver
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              router.push({
                pathname:
                  '/historial',
                params: {
                  plotId:
                    plot.id,
                  plotName:
                    plot.name,
                },
              })
            }
          >
            <Text
              style={
                styles.historyText
              }
            >
              Historial
            </Text>
          </Pressable>
        </View>

        <View
          style={
            styles.headerCard
          }
        >
          <View
            style={
              styles.headerTitleRow
            }
          >
            <View
              style={
                styles.headerTextContainer
              }
            >
              <Text
                style={
                  styles.title
                }
              >
                {plot.name}
              </Text>

              <Text
                style={
                  styles.crop
                }
              >
                {plot.crop ||
                  'Cultivo no especificado'}
              </Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor:
                    statusInfo.background,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  {
                    color:
                      statusInfo.color,
                  },
                ]}
              >
                ● {statusInfo.label}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={
            styles.readingsCard
          }
        >
          <Text
            style={
              styles.sectionTitle
            }
          >
            Última lectura
          </Text>

          <View
            style={
              styles.readingsRow
            }
          >
            <View
              style={
                styles.readingItem
              }
            >
              <Text
                style={
                  styles.readingLabel
                }
              >
                Humedad
              </Text>

              <Text
                style={
                  styles.readingBig
                }
              >
                {latestReading
                  ? `${latestReading.moisture_pct}%`
                  : '--'}
              </Text>
            </View>

            <View
              style={
                styles.readingItem
              }
            >
              <Text
                style={
                  styles.readingLabel
                }
              >
                Temperatura
              </Text>

              <Text
                style={
                  styles.readingBig
                }
              >
                {latestReading?.temp_c !=
                null
                  ? `${latestReading.temp_c}°C`
                  : '--'}
              </Text>
            </View>

            <View
              style={
                styles.readingItem
              }
            >
              <Text
                style={
                  styles.readingLabel
                }
              >
                Antigüedad
              </Text>

              <Text
                style={
                  styles.readingAge
                }
              >
                {formatAge(
                  latestReading?.measured_at ||
                    null
                )}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={
            styles.chartCard
          }
        >
          <Text
            style={
              styles.sectionTitle
            }
          >
            Humedad — últimas 6 horas
          </Text>

          {chartReadings.length ===
          0 ? (
            <View
              style={
                styles.chartEmpty
              }
            >
              <Text
                style={
                  styles.muted
                }
              >
                No hay suficientes lecturas para mostrar el gráfico.
              </Text>
            </View>
          ) : (
            <View
              style={
                styles.chart
              }
            >
              <View
                style={
                  styles.chartThreshold
                }
              />

              {chartReadings.map(
                (
                  reading,
                  index
                ) => {
                  const range =
                    maxChartValue -
                    minChartValue;

                  const normalized =
                    (reading.moisture_pct -
                      minChartValue) /
                    range;

                  const height =
                    Math.max(
                      8,
                      normalized *
                        125
                    );

                  return (
                    <View
                      key={
                        reading.id
                      }
                      style={
                        styles.barContainer
                      }
                    >
                      <Text
                        style={
                          styles.barValue
                        }
                      >
                        {
                          reading.moisture_pct
                        }
                      </Text>

                      <View
                        style={[
                          styles.bar,
                          {
                            height,
                            backgroundColor:
                              reading.moisture_pct <
                              minThreshold
                                ? '#D32F2F'
                                : reading.moisture_pct >
                                  maxThreshold
                                ? '#1976D2'
                                : '#2E7D32',
                          },
                        ]}
                      />

                      {index %
                        4 ===
                        0 && (
                        <Text
                          style={
                            styles.barLabel
                          }
                        >
                          {new Date(
                            reading.measured_at
                          ).getHours()}
                          h
                        </Text>
                      )}
                    </View>
                  );
                }
              )}
            </View>
          )}
        </View>

        <View
          style={
            styles.thresholdCard
          }
        >
          <Text
            style={
              styles.sectionTitle
            }
          >
            Umbrales de humedad
          </Text>

          <Text
            style={
              styles.muted
            }
          >
            Configuración del lote
          </Text>

          <View
            style={
              styles.thresholdRow
            }
          >
            <View
              style={
                styles.thresholdBox
              }
            >
              <Text
                style={
                  styles.thresholdLabel
                }
              >
                Mínimo
              </Text>

              <View
                style={
                  styles.stepper
                }
              >
                <Pressable
                  style={
                    styles.stepperButton
                  }
                  onPress={() =>
                    setMinThreshold(
                      Math.max(
                        0,
                        minThreshold -
                          1
                      )
                    )
                  }
                >
                  <Text
                    style={
                      styles.stepperText
                    }
                  >
                    −
                  </Text>
                </Pressable>

                <Text
                  style={
                    styles.thresholdValue
                  }
                >
                  {
                    minThreshold
                  }
                  %
                </Text>

                <Pressable
                  style={
                    styles.stepperButton
                  }
                  onPress={() =>
                    setMinThreshold(
                      Math.min(
                        99,
                        minThreshold +
                          1
                      )
                    )
                  }
                >
                  <Text
                    style={
                      styles.stepperText
                    }
                  >
                    +
                  </Text>
                </Pressable>
              </View>
            </View>

            <View
              style={
                styles.thresholdBox
              }
            >
              <Text
                style={
                  styles.thresholdLabel
                }
              >
                Máximo
              </Text>

              <View
                style={
                  styles.stepper
                }
              >
                <Pressable
                  style={
                    styles.stepperButton
                  }
                  onPress={() =>
                    setMaxThreshold(
                      Math.max(
                        1,
                        maxThreshold -
                          1
                      )
                    )
                  }
                >
                  <Text
                    style={
                      styles.stepperText
                    }
                  >
                    −
                  </Text>
                </Pressable>

                <Text
                  style={
                    styles.thresholdValue
                  }
                >
                  {
                    maxThreshold
                  }
                  %
                </Text>

                <Pressable
                  style={
                    styles.stepperButton
                  }
                  onPress={() =>
                    setMaxThreshold(
                      Math.min(
                        100,
                        maxThreshold +
                          1
                      )
                    )
                  }
                >
                  <Text
                    style={
                      styles.stepperText
                    }
                  >
                    +
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          <Pressable
            style={[
              styles.secondaryButton,
              savingThreshold &&
                styles.disabled,
            ]}
            onPress={
              saveThreshold
            }
            disabled={
              savingThreshold
            }
          >
            <Text
              style={
                styles.secondaryButtonText
              }
            >
              {savingThreshold
                ? 'Guardando...'
                : 'Guardar umbrales'}
            </Text>
          </Pressable>
        </View>

        <View
          style={
            styles.valvesCard
          }
        >
          <Text
            style={
              styles.sectionTitle
            }
          >
            Válvulas
          </Text>

          {valves.length ===
          0 ? (
            <Text
              style={
                styles.muted
              }
            >
              Este lote no tiene válvulas configuradas.
            </Text>
          ) : (
            valves.map(
              (valve) => (
                <View
                  key={
                    valve.id
                  }
                  style={
                    styles.valveRow
                  }
                >
                  <View>
                    <Text
                      style={
                        styles.valveName
                      }
                    >
                      {
                        valve.name
                      }
                    </Text>

                    <Text
                      style={
                        styles.valveStatus
                      }
                    >
                      {valve.status ===
                      'open'
                        ? 'Abierta'
                        : 'Cerrada'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.valveBadge,
                      {
                        backgroundColor:
                          valve.status ===
                          'open'
                            ? '#E8F5E9'
                            : '#EEEEEE',
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color:
                          valve.status ===
                          'open'
                            ? '#2E7D32'
                            : '#666666',
                        fontWeight:
                          '700',
                      }}
                    >
                      {valve.status ===
                      'open'
                        ? 'ABIERTA'
                        : 'CERRADA'}
                    </Text>
                  </View>
                </View>
              )
            )
          )}
        </View>

        <View
          style={
            styles.locationCard
          }
        >
          <View
            style={
              styles.locationText
            }
          >
            <Text
              style={
                styles.sectionTitle
              }
            >
              Ubicación
            </Text>

            <Text
              style={
                styles.muted
              }
            >
              {locationState ===
              'inside'
                ? 'Estás cerca de este lote.'
                : locationState ===
                  'outside'
                ? 'Estás fuera del área del lote.'
                : locationState ===
                  'unavailable'
                ? 'Ubicación no disponible.'
                : 'Comprobá tu ubicación respecto del lote.'}
            </Text>
          </View>

          <Pressable
            style={
              styles.locationButton
            }
            onPress={
              checkLocation
            }
          >
            <Text
              style={
                styles.locationButtonText
              }
            >
              Estoy en el lote
            </Text>
          </Pressable>
        </View>

        {status ===
          'dry' && (
          <View
            style={
              styles.recommendation
            }
          >
            <Text
              style={
                styles.recommendationTitle
              }
            >
              Recomendación
            </Text>

            <Text
              style={
                styles.recommendationText
              }
            >
              Humedad bajo umbral:
              considerar riego.
            </Text>
          </View>
        )}

        <Pressable
          style={[
            styles.irrigationButton,
            valves.length === 0 &&
              styles.disabled,
          ]}
          disabled={
            valves.length === 0
          }
          onPress={
            goToCommand
          }
        >
          <Text
            style={
              styles.irrigationButtonText
            }
          >
            Regar lote
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function getDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const R = 6371000;

  const dLat =
    ((lat2 - lat1) *
      Math.PI) /
    180;

  const dLon =
    ((lon2 - lon1) *
      Math.PI) /
    180;

  const a =
    Math.sin(dLat / 2) *
      Math.sin(dLat / 2) +
    Math.cos(
      (lat1 * Math.PI) / 180
    ) *
      Math.cos(
        (lat2 * Math.PI) / 180
      ) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c =
    2 *
    Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );

  return R * c;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F7F2',
  },

  content: {
    padding: 16,
    paddingBottom: 40,
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F7F2',
    padding: 20,
  },

  loadingText: {
    marginTop: 10,
    color: '#666666',
  },

  errorTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 15,
  },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  backText: {
    color: '#2E7D32',
    fontSize: 15,
    fontWeight: '700',
  },

  historyText: {
    color: '#2E7D32',
    fontSize: 14,
    fontWeight: '700',
  },

  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    elevation: 2,
  },

  headerTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  headerTextContainer: {
    flex: 1,
    marginRight: 10,
  },

  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#222222',
  },

  crop: {
    marginTop: 4,
    color: '#777777',
    fontSize: 14,
  },

  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },

  statusBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },

  readingsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#222222',
    marginBottom: 10,
  },

  readingsRow: {
    flexDirection: 'row',
    gap: 8,
  },

  readingItem: {
    flex: 1,
    backgroundColor: '#F5F7F4',
    borderRadius: 12,
    padding: 10,
  },

  readingLabel: {
    fontSize: 10,
    color: '#777777',
  },

  readingBig: {
    fontSize: 22,
    fontWeight: '800',
    color: '#222222',
    marginTop: 5,
  },

  readingAge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#555555',
    marginTop: 8,
  },

  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
  },

  chart: {
    height: 190,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderColor: '#DDDDDD',
    paddingTop: 20,
    paddingHorizontal: 5,
  },

  chartThreshold: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 100,
    borderTopWidth: 1,
    borderTopColor: '#D32F2F',
    borderStyle: 'dashed',
  },

  barContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: 165,
  },

  bar: {
    width: '70%',
    minWidth: 4,
    borderRadius: 3,
  },

  barValue: {
    fontSize: 7,
    color: '#666666',
    marginBottom: 2,
  },

  barLabel: {
    fontSize: 7,
    color: '#777777',
    marginTop: 4,
  },

  chartEmpty: {
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },

  thresholdCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
  },

  muted: {
    color: '#777777',
    fontSize: 12,
    lineHeight: 18,
  },

  thresholdRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    marginBottom: 14,
  },

  thresholdBox: {
    flex: 1,
  },

  thresholdLabel: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 6,
  },

  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F5F7F4',
    borderRadius: 12,
    padding: 4,
  },

  stepperButton: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  stepperText: {
    fontSize: 20,
    color: '#2E7D32',
    fontWeight: '700',
  },

  thresholdValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#222222',
  },

  secondaryButton: {
    height: 46,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#2E7D32',
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryButtonText: {
    color: '#2E7D32',
    fontWeight: '800',
  },

  valvesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
  },

  valveRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
  },

  valveName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333333',
  },

  valveStatus: {
    marginTop: 3,
    color: '#777777',
    fontSize: 11,
  },

  valveBadge: {
    borderRadius: 15,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },

  locationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
  },

  locationText: {
    marginBottom: 12,
  },

  locationButton: {
    height: 46,
    borderRadius: 11,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  locationButtonText: {
    color: '#2E7D32',
    fontWeight: '800',
  },

  recommendation: {
    backgroundColor: '#FFF3E0',
    borderRadius: 15,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FFCC80',
  },

  recommendationTitle: {
    color: '#E65100',
    fontWeight: '800',
    marginBottom: 4,
  },

  recommendationText: {
    color: '#6D4C41',
    fontSize: 13,
  },

  irrigationButton: {
    height: 54,
    borderRadius: 13,
    backgroundColor: '#2E7D32',
    alignItems: 'center',
    justifyContent: 'center',
  },

  irrigationButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },

  primaryButton: {
    backgroundColor: '#2E7D32',
    paddingHorizontal: 30,
    paddingVertical: 13,
    borderRadius: 10,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  disabled: {
    opacity: 0.45,
  },
});