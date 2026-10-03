import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { supabase } from '../../src/lib/supabase';

type Plot = {
  id: string;
  name: string;
  crop: string | null;
  geom: any;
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
  moisture_pct: number;
  temp_c: number | null;
  measured_at: string;
};

type PlotStatus = 'optimal' | 'dry' | 'wet' | 'stale';

type PlotWithStatus = Plot & {
  station: Station | null;
  reading: Reading | null;
  status: PlotStatus;
};

type Coordinate = {
  latitude: number;
  longitude: number;
};

type Bounds = {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
};

const DEFAULT_MIN_MOISTURE = 25;
const DEFAULT_MAX_MOISTURE = 45;

const STATUS_COLORS = {
  optimal: {
    main: '#2E7D32',
    background: 'rgba(46, 125, 50, 0.20)',
    border: '#2E7D32',
  },
  dry: {
    main: '#D32F2F',
    background: 'rgba(211, 47, 47, 0.20)',
    border: '#D32F2F',
  },
  wet: {
    main: '#1976D2',
    background: 'rgba(25, 118, 210, 0.20)',
    border: '#1976D2',
  },
  stale: {
    main: '#757575',
    background: 'rgba(117, 117, 117, 0.18)',
    border: '#757575',
  },
};

function getGeometryCoordinates(geometry: any): Coordinate[] {
  if (!geometry) {
    return [];
  }

  /*
   * GeoJSON Polygon
   */
  if (
    geometry.type === 'Polygon' &&
    Array.isArray(geometry.coordinates) &&
    Array.isArray(geometry.coordinates[0])
  ) {
    const coordinates = geometry.coordinates[0];

    return coordinates
      .map((point: any): Coordinate | null => {
        if (
          !Array.isArray(point) ||
          point.length < 2
        ) {
          return null;
        }

        return {
          longitude: Number(point[0]),
          latitude: Number(point[1]),
        };
      })
      .filter(
        (point): point is Coordinate =>
          point !== null
      );
  }

  /*
   * GeoJSON MultiPolygon
   */
  if (
    geometry.type === 'MultiPolygon' &&
    Array.isArray(geometry.coordinates) &&
    Array.isArray(geometry.coordinates[0]) &&
    Array.isArray(geometry.coordinates[0][0])
  ) {
    const coordinates =
      geometry.coordinates[0][0];

    return coordinates
      .map((point: any): Coordinate | null => {
        if (
          !Array.isArray(point) ||
          point.length < 2
        ) {
          return null;
        }

        return {
          longitude: Number(point[0]),
          latitude: Number(point[1]),
        };
      })
      .filter(
        (point): point is Coordinate =>
          point !== null
      );
  }

  /*
   * WKT POLYGON
   * Se mantiene como respaldo.
   */
  if (typeof geometry === 'string') {
    const match =
      geometry.match(/\(\((.*?)\)\)/);

    if (!match) {
      return [];
    }

    return match[1]
      .split(',')
      .map((pair): Coordinate | null => {
        const values = pair
          .trim()
          .split(/\s+/);

        if (values.length < 2) {
          return null;
        }

        return {
          longitude: Number(values[0]),
          latitude: Number(values[1]),
        };
      })
      .filter(
        (point): point is Coordinate =>
          point !== null
      );
  }

  return [];
}

function getPlotStatus(
  reading: Reading | null,
  minMoisture: number,
  maxMoisture: number
): PlotStatus {
  if (!reading) {
    return 'stale';
  }

  const measuredTime = new Date(
    reading.measured_at
  ).getTime();

  const now = Date.now();

  const minutesSinceReading =
    (now - measuredTime) / (1000 * 60);

  /*
   * PRD:
   * Más de 15 minutos sin lectura = Sin conexión
   */
  if (minutesSinceReading > 15) {
    return 'stale';
  }

  if (reading.moisture_pct < minMoisture) {
    return 'dry';
  }

  if (reading.moisture_pct > maxMoisture) {
    return 'wet';
  }

  return 'optimal';
}

function getStatusLabel(
  status: PlotStatus
): string {
  switch (status) {
    case 'optimal':
      return 'Óptimo';

    case 'dry':
      return 'Seco';

    case 'wet':
      return 'Húmedo';

    case 'stale':
      return 'Sin conexión';

    default:
      return 'Sin datos';
  }
}

function getStatusIcon(
  status: PlotStatus
): string {
  switch (status) {
    case 'optimal':
      return '●';

    case 'dry':
      return '●';

    case 'wet':
      return '●';

    case 'stale':
      return '●';

    default:
      return '●';
  }
}

function getPlotCenter(
  coordinates: Coordinate[],
  station: Station | null
): Coordinate {
  /*
   * Si existe geometría, usamos el centro de la geometría.
   */
  if (coordinates.length > 0) {
    const latitudes =
      coordinates.map(
        (item) => item.latitude
      );

    const longitudes =
      coordinates.map(
        (item) => item.longitude
      );

    return {
      latitude:
        (Math.min(...latitudes) +
          Math.max(...latitudes)) /
        2,

      longitude:
        (Math.min(...longitudes) +
          Math.max(...longitudes)) /
        2,
    };
  }

  /*
   * Como respaldo usamos la posición de la estación.
   */
  if (
    station &&
    station.lat !== null &&
    station.lng !== null
  ) {
    return {
      latitude: station.lat,
      longitude: station.lng,
    };
  }

  return {
    latitude: -32.48,
    longitude: -58.23,
  };
}

function calculateBounds(
  plots: PlotWithStatus[]
): Bounds {
  const allCoordinates: Coordinate[] = [];

  plots.forEach((plot) => {
    const coordinates =
      getGeometryCoordinates(
        plot.geom
      );

    allCoordinates.push(
      ...coordinates
    );
  });

  /*
   * Si no hay geometrías válidas,
   * usamos las coordenadas de las estaciones.
   */
  if (allCoordinates.length === 0) {
    plots.forEach((plot) => {
      if (
        plot.station &&
        plot.station.lat !== null &&
        plot.station.lng !== null
      ) {
        allCoordinates.push({
          latitude: plot.station.lat,
          longitude: plot.station.lng,
        });
      }
    });
  }

  if (allCoordinates.length === 0) {
    return {
      minLat: -32.49,
      maxLat: -32.47,
      minLon: -58.24,
      maxLon: -58.22,
    };
  }

  const latitudes =
    allCoordinates.map(
      (item) => item.latitude
    );

  const longitudes =
    allCoordinates.map(
      (item) => item.longitude
    );

  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLon = Math.min(...longitudes);
  const maxLon = Math.max(...longitudes);

  const latPadding = Math.max(
    (maxLat - minLat) * 0.35,
    0.001
  );

  const lonPadding = Math.max(
    (maxLon - minLon) * 0.35,
    0.001
  );

  return {
    minLat: minLat - latPadding,
    maxLat: maxLat + latPadding,
    minLon: minLon - lonPadding,
    maxLon: maxLon + lonPadding,
  };
}

export default function MapaScreen() {
  const [plots, setPlots] = useState<
    PlotWithStatus[]
  >([]);

  const [loading, setLoading] =
    useState(true);

  const [selectedPlot, setSelectedPlot] =
    useState<PlotWithStatus | null>(
      null
    );

  const [mapSize, setMapSize] =
    useState({
      width:
        Dimensions.get('window').width,
      height: 450,
    });

  const loadPlots = useCallback(
    async () => {
      try {
        setLoading(true);

        /*
         * 1. Obtenemos los lotes.
         *
         * IMPORTANTE:
         * la geometría se llama "geom",
         * no "geometry".
         */
        const {
          data: plotsData,
          error: plotsError,
        } = await supabase
          .from('plots')
          .select(
            'id, name, crop, geom, threshold_min, threshold_max'
          )
          .order('name');

        if (plotsError) {
          throw plotsError;
        }

        if (
          !plotsData ||
          plotsData.length === 0
        ) {
          setPlots([]);
          return;
        }

        /*
         * 2. Obtenemos las estaciones.
         *
         * La relación es:
         *
         * plots.id
         *      ↓
         * stations.plot_id
         */
        const plotIds =
          plotsData.map(
            (plot) => plot.id
          );

        const {
          data: stationsData,
          error: stationsError,
        } = await supabase
          .from('stations')
          .select(
            'id, plot_id, name, lat, lng'
          )
          .in(
            'plot_id',
            plotIds
          );

        if (stationsError) {
          throw stationsError;
        }

        const stations =
          stationsData || [];

        /*
         * 3. Obtenemos las lecturas.
         *
         * La relación es:
         *
         * stations.id
         *      ↓
         * readings.station_id
         */
        const stationIds =
          stations.map(
            (station) => station.id
          );

        let readingsData: Reading[] =
          [];

        if (
          stationIds.length > 0
        ) {
          const {
            data,
            error: readingsError,
          } = await supabase
            .from('readings')
            .select(
              'id, station_id, moisture_pct, temp_c, measured_at'
            )
            .in(
              'station_id',
              stationIds
            )
            .order(
              'measured_at',
              {
                ascending: false,
              }
            );

          if (readingsError) {
            throw readingsError;
          }

          readingsData =
            data || [];
        }

        /*
         * 4. Guardamos solamente la última
         * lectura de cada estación.
         */
        const latestReadings =
          new Map<
            string,
            Reading
          >();

        readingsData.forEach(
          (reading) => {
            if (
              !latestReadings.has(
                reading.station_id
              )
            ) {
              latestReadings.set(
                reading.station_id,
                reading
              );
            }
          }
        );

        /*
         * 5. Relacionamos:
         *
         * lote → estación → lectura
         */
        const processedPlots:
          PlotWithStatus[] =
          plotsData.map(
            (plot) => {
              const station =
                stations.find(
                  (item) =>
                    item.plot_id ===
                    plot.id
                ) || null;

              const reading =
                station
                  ? latestReadings.get(
                      station.id
                    ) || null
                  : null;

              const minMoisture =
                Number(
                  plot.threshold_min ??
                    DEFAULT_MIN_MOISTURE
                );

              const maxMoisture =
                Number(
                  plot.threshold_max ??
                    DEFAULT_MAX_MOISTURE
                );

              return {
                id: plot.id,
                name: plot.name,
                crop: plot.crop,
                geom: plot.geom,
                station,
                reading,
                status:
                  getPlotStatus(
                    reading,
                    minMoisture,
                    maxMoisture
                  ),
              };
            }
          );

        setPlots(
          processedPlots
        );

        console.log(
          'Lotes cargados en mapa:',
          processedPlots.map(
            (plot) => ({
              nombre:
                plot.name,
              estacion:
                plot.station?.name,
              estado:
                plot.status,
              humedad:
                plot.reading
                  ?.moisture_pct,
            })
          )
        );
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
    },
    []
  );

  useEffect(() => {
    loadPlots();
  }, [loadPlots]);

  const bounds = useMemo(
    () =>
      calculateBounds(plots),
    [plots]
  );

  function getPlotPosition(
    plot: PlotWithStatus
  ) {
    const coordinates =
      getGeometryCoordinates(
        plot.geom
      );

    const center =
      getPlotCenter(
        coordinates,
        plot.station
      );

    const lonRange =
      bounds.maxLon -
        bounds.minLon ||
      0.01;

    const latRange =
      bounds.maxLat -
        bounds.minLat ||
      0.01;

    const normalizedX =
      (center.longitude -
        bounds.minLon) /
      lonRange;

    const normalizedY =
      (bounds.maxLat -
        center.latitude) /
      latRange;

    let left =
      normalizedX *
      mapSize.width;

    let top =
      normalizedY *
      mapSize.height;

    const plotWidth =
      Math.min(
        Math.max(
          mapSize.width * 0.23,
          105
        ),
        155
      );

    const plotHeight =
      Math.min(
        Math.max(
          mapSize.height * 0.16,
          75
        ),
        105
      );

    left -=
      plotWidth / 2;

    top -=
      plotHeight / 2;

    left = Math.max(
      8,
      Math.min(
        left,
        mapSize.width -
          plotWidth -
          8
      )
    );

    top = Math.max(
      8,
      Math.min(
        top,
        mapSize.height -
          plotHeight -
          8
      )
    );

    return {
      left,
      top,
      width: plotWidth,
      height: plotHeight,
    };
  }

  function handlePlotPress(
    plot: PlotWithStatus
  ) {
    setSelectedPlot(
      plot
    );
  }

  function openPlotDetail(
    plot: PlotWithStatus
  ) {
    router.push({
      pathname:
        '/detalle-lote',
      params: {
        id: plot.id,
        name: plot.name,
      },
    });
  }

  const optimalCount =
    plots.filter(
      (plot) =>
        plot.status ===
        'optimal'
    ).length;

  const dryCount =
    plots.filter(
      (plot) =>
        plot.status ===
        'dry'
    ).length;

  const wetCount =
    plots.filter(
      (plot) =>
        plot.status ===
        'wet'
    ).length;

  const staleCount =
    plots.filter(
      (plot) =>
        plot.status ===
        'stale'
    ).length;

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={
          false
        }
        contentContainerStyle={
          styles.scrollContent
        }
      >
        <View style={styles.header}>
          <View>
            <Text
              style={styles.title}
            >
              Mapa
            </Text>

            <Text
              style={styles.subtitle}
            >
              Estado de los lotes
              en tiempo real
            </Text>
          </View>

          <Pressable
            style={
              styles.refreshButton
            }
            onPress={
              loadPlots
            }
          >
            <Text
              style={
                styles.refreshText
              }
            >
              ↻
            </Text>
          </Pressable>
        </View>

        <View
          style={
            styles.summaryCard
          }
        >
          <View
            style={
              styles.summaryMain
            }
          >
            <Text
              style={
                styles.summaryNumber
              }
            >
              {plots.length}
            </Text>

            <View>
              <Text
                style={
                  styles.summaryTitle
                }
              >
                Lotes registrados
              </Text>

              <Text
                style={
                  styles.summarySubtitle
                }
              >
                Estancia Didáctica
                Concordia
              </Text>
            </View>
          </View>

          <View
            style={
              styles.summaryDivider
            }
          />

          <View
            style={
              styles.summaryStats
            }
          >
            <View
              style={
                styles.stat
              }
            >
              <View
                style={[
                  styles.statDot,
                  {
                    backgroundColor:
                      STATUS_COLORS
                        .optimal
                        .main,
                  },
                ]}
              />

              <Text
                style={
                  styles.statText
                }
              >
                {optimalCount}{' '}
                óptimos
              </Text>
            </View>

            <View
              style={
                styles.stat
              }
            >
              <View
                style={[
                  styles.statDot,
                  {
                    backgroundColor:
                      STATUS_COLORS
                        .dry
                        .main,
                  },
                ]}
              />

              <Text
                style={
                  styles.statText
                }
              >
                {dryCount} secos
              </Text>
            </View>

            <View
              style={
                styles.stat
              }
            >
              <View
                style={[
                  styles.statDot,
                  {
                    backgroundColor:
                      STATUS_COLORS
                        .stale
                        .main,
                  },
                ]}
              />

              <Text
                style={
                  styles.statText
                }
              >
                {staleCount}{' '}
                sin conexión
              </Text>
            </View>
          </View>
        </View>

        <View
          style={
            styles.mapContainer
          }
          onLayout={(
            event
          ) => {
            const {
              width,
              height,
            } =
              event
                .nativeEvent
                .layout;

            setMapSize({
              width,
              height: 450,
            });
          }}
        >
          <View
            style={
              styles.mapHeader
            }
          >
            <View>
              <Text
                style={
                  styles.mapTitle
                }
              >
                Vista de lotes
              </Text>

              <Text
                style={
                  styles.mapSubtitle
                }
              >
                Seleccioná un lote
                para consultar su
                estado
              </Text>
            </View>

            <View
              style={
                styles.northIndicator
              }
            >
              <Text
                style={
                  styles.northArrow
                }
              >
                ↑
              </Text>

              <Text
                style={
                  styles.northText
                }
              >
                N
              </Text>
            </View>
          </View>

          <View
            style={
              styles.mapCanvas
            }
          >
            <View
              style={[
                styles.gridLineHorizontal,
                { top: '25%' },
              ]}
            />

            <View
              style={[
                styles.gridLineHorizontal,
                { top: '50%' },
              ]}
            />

            <View
              style={[
                styles.gridLineHorizontal,
                { top: '75%' },
              ]}
            />

            <View
              style={[
                styles.gridLineVertical,
                { left: '25%' },
              ]}
            />

            <View
              style={[
                styles.gridLineVertical,
                { left: '50%' },
              ]}
            />

            <View
              style={[
                styles.gridLineVertical,
                { left: '75%' },
              ]}
            />

            <View
              style={[
                styles.fieldRoad,
                {
                  top: '8%',
                  left: '-10%',
                  width: '120%',
                  transform: [
                    {
                      rotate:
                        '-7deg',
                    },
                  ],
                },
              ]}
            />

            <View
              style={[
                styles.fieldRoad,
                {
                  top: '58%',
                  left: '-10%',
                  width: '120%',
                  transform: [
                    {
                      rotate:
                        '8deg',
                    },
                  ],
                },
              ]}
            />

            {loading ? (
              <View
                style={
                  styles.loadingContainer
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
                  Cargando lotes...
                </Text>
              </View>
            ) : plots.length ===
              0 ? (
              <View
                style={
                  styles.emptyContainer
                }
              >
                <Text
                  style={
                    styles.emptyIcon
                  }
                >
                  !
                </Text>

                <Text
                  style={
                    styles.emptyTitle
                  }
                >
                  No hay lotes
                </Text>

                <Text
                  style={
                    styles.emptyText
                  }
                >
                  No se encontraron
                  lotes asociados a
                  la organización.
                </Text>
              </View>
            ) : (
              plots.map(
                (plot) => {
                  const position =
                    getPlotPosition(
                      plot
                    );

                  const colors =
                    STATUS_COLORS[
                      plot.status
                    ];

                  const isSelected =
                    selectedPlot?.id ===
                    plot.id;

                  return (
                    <Pressable
                      key={
                        plot.id
                      }
                      onPress={() =>
                        handlePlotPress(
                          plot
                        )
                      }
                      style={[
                        styles.plot,
                        {
                          left:
                            position.left,
                          top:
                            position.top,
                          width:
                            position.width,
                          height:
                            position.height,
                          backgroundColor:
                            colors.background,
                          borderColor:
                            colors.border,
                        },
                        isSelected &&
                          styles.plotSelected,
                      ]}
                    >
                      <View
                        style={[
                          styles.plotStatusDot,
                          {
                            backgroundColor:
                              colors.main,
                          },
                        ]}
                      />

                      <Text
                        style={
                          styles.plotName
                        }
                        numberOfLines={
                          1
                        }
                      >
                        {plot.name}
                      </Text>

                      <Text
                        style={
                          styles.plotCrop
                        }
                        numberOfLines={
                          1
                        }
                      >
                        {plot.crop ||
                          'Cultivo no especificado'}
                      </Text>

                      <Text
                        style={[
                          styles.plotStatus,
                          {
                            color:
                              colors.main,
                          },
                        ]}
                      >
                        {getStatusLabel(
                          plot.status
                        )}
                      </Text>

                      {plot.reading && (
                        <Text
                          style={
                            styles.plotMoisture
                          }
                        >
                          {
                            plot
                              .reading
                              .moisture_pct
                          }
                          %
                        </Text>
                      )}
                    </Pressable>
                  );
                }
              )
            )}
          </View>

          <View
            style={
              styles.mapFooter
            }
          >
            <Text
              style={
                styles.mapFooterText
              }
            >
              Vista espacial de
              lotes
            </Text>

            <Text
              style={
                styles.mapFooterText
              }
            >
              Humedad mínima:{' '}
              {
                DEFAULT_MIN_MOISTURE
              }
              %
            </Text>

            <Text
              style={
                styles.mapFooterText
              }
            >
              Humedad máxima:{' '}
              {
                DEFAULT_MAX_MOISTURE
              }
              %
            </Text>
          </View>
        </View>

        <View
          style={
            styles.legendCard
          }
        >
          <Text
            style={
              styles.legendTitle
            }
          >
            Semáforo de humedad
          </Text>

          <View
            style={
              styles.legendRow
            }
          >
            <View
              style={
                styles.legendItem
              }
            >
              <View
                style={[
                  styles.legendDot,
                  {
                    backgroundColor:
                      STATUS_COLORS
                        .optimal
                        .main,
                  },
                ]}
              />

              <Text
                style={
                  styles.legendText
                }
              >
                Óptimo
              </Text>
            </View>

            <View
              style={
                styles.legendItem
              }
            >
              <View
                style={[
                  styles.legendDot,
                  {
                    backgroundColor:
                      STATUS_COLORS
                        .dry
                        .main,
                  },
                ]}
              />

              <Text
                style={
                  styles.legendText
                }
              >
                Seco
              </Text>
            </View>

            <View
              style={
                styles.legendItem
              }
            >
              <View
                style={[
                  styles.legendDot,
                  {
                    backgroundColor:
                      STATUS_COLORS
                        .wet
                        .main,
                  },
                ]}
              />

              <Text
                style={
                  styles.legendText
                }
              >
                Húmedo
              </Text>
            </View>

            <View
              style={
                styles.legendItem
              }
            >
              <View
                style={[
                  styles.legendDot,
                  {
                    backgroundColor:
                      STATUS_COLORS
                        .stale
                        .main,
                  },
                ]}
              />

              <Text
                style={
                  styles.legendText
                }
              >
                Sin conexión
              </Text>
            </View>
          </View>
        </View>

        {selectedPlot && (
          <View
            style={
              styles.detailCard
            }
          >
            <View
              style={
                styles.detailHeader
              }
            >
              <View>
                <Text
                  style={
                    styles.detailTitle
                  }
                >
                  {
                    selectedPlot.name
                  }
                </Text>

                <Text
                  style={
                    styles.detailCrop
                  }
                >
                  {selectedPlot.crop ||
                    'Cultivo no especificado'}
                </Text>
              </View>

              <View
                style={[
                  styles.detailStatus,
                  {
                    backgroundColor:
                      STATUS_COLORS[
                        selectedPlot
                          .status
                      ].background,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.detailStatusText,
                    {
                      color:
                        STATUS_COLORS[
                          selectedPlot
                            .status
                        ].main,
                    },
                  ]}
                >
                  {getStatusIcon(
                    selectedPlot.status
                  )}{' '}
                  {getStatusLabel(
                    selectedPlot.status
                  )}
                </Text>
              </View>
            </View>

            <View
              style={
                styles.readingGrid
              }
            >
              <View
                style={
                  styles.readingBox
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
                    styles.readingValue
                  }
                >
                  {selectedPlot.reading
                    ? `${selectedPlot.reading.moisture_pct}%`
                    : '--'}
                </Text>
              </View>

              <View
                style={
                  styles.readingBox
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
                    styles.readingValue
                  }
                >
                  {selectedPlot
                    .reading
                    ?.temp_c != null
                    ? `${selectedPlot.reading.temp_c}°C`
                    : '--'}
                </Text>
              </View>
            </View>

            <Pressable
              style={
                styles.detailButton
              }
              onPress={() =>
                openPlotDetail(
                  selectedPlot
                )
              }
            >
              <Text
                style={
                  styles.detailButtonText
                }
              >
                Ver detalle del lote
              </Text>
            </Pressable>
          </View>
        )}

        <View
          style={
            styles.infoCard
          }
        >
          <Text
            style={
              styles.infoTitle
            }
          >
            Estado del sistema
          </Text>

          <Text
            style={
              styles.infoText
            }
          >
            Los colores se calculan
            automáticamente según la
            última lectura disponible y
            los umbrales configurados.
          </Text>

          <View
            style={
              styles.infoLine
            }
          >
            <View
              style={[
                styles.infoDot,
                {
                  backgroundColor:
                    '#2E7D32',
                },
              ]}
            />

            <Text
              style={
                styles.infoLineText
              }
            >
              Entre{' '}
              {
                DEFAULT_MIN_MOISTURE
              }
              % y{' '}
              {
                DEFAULT_MAX_MOISTURE
              }
              %: humedad óptima
            </Text>
          </View>

          <View
            style={
              styles.infoLine
            }
          >
            <View
              style={[
                styles.infoDot,
                {
                  backgroundColor:
                    '#D32F2F',
                },
              ]}
            />

            <Text
              style={
                styles.infoLineText
              }
            >
              Menor a{' '}
              {
                DEFAULT_MIN_MOISTURE
              }
              %: requiere riego
            </Text>
          </View>

          <View
            style={
              styles.infoLine
            }
          >
            <View
              style={[
                styles.infoDot,
                {
                  backgroundColor:
                    '#1976D2',
                },
              ]}
            />

            <Text
              style={
                styles.infoLineText
              }
            >
              Mayor a{' '}
              {
                DEFAULT_MAX_MOISTURE
              }
              %: humedad alta
            </Text>
          </View>

          <View
            style={
              styles.infoLine
            }
          >
            <View
              style={[
                styles.infoDot,
                {
                  backgroundColor:
                    '#757575',
                },
              ]}
            />

            <Text
              style={
                styles.infoLineText
              }
            >
              Más de 15 minutos sin
              lectura: sin conexión
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F7F2',
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 35,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent:
      'space-between',
    marginBottom: 16,
  },

  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1B1B1B',
  },

  subtitle: {
    marginTop: 3,
    fontSize: 14,
    color: '#707070',
  },

  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },

  refreshText: {
    fontSize: 28,
    color: '#2E7D32',
    lineHeight: 32,
  },

  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },

  summaryMain: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  summaryNumber: {
    fontSize: 38,
    fontWeight: '800',
    color: '#2E7D32',
    marginRight: 14,
  },

  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#222222',
  },

  summarySubtitle: {
    marginTop: 3,
    fontSize: 12,
    color: '#777777',
  },

  summaryDivider: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: 14,
  },

  summaryStats: {
    flexDirection: 'row',
    justifyContent:
      'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },

  stat: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  statDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginRight: 6,
  },

  statText: {
    fontSize: 12,
    color: '#555555',
  },

  mapContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    elevation: 3,
  },

  mapHeader: {
    minHeight: 70,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent:
      'space-between',
  },

  mapTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#222222',
  },

  mapSubtitle: {
    fontSize: 11,
    color: '#777777',
    marginTop: 3,
  },

  northIndicator: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  northArrow: {
    fontSize: 20,
    fontWeight: '800',
    color: '#2E7D32',
    lineHeight: 20,
  },

  northText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#555555',
  },

  mapCanvas: {
    height: 450,
    marginHorizontal: 10,
    marginBottom: 10,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#DDE8D5',
    position: 'relative',
  },

  gridLineHorizontal: {
    position: 'absolute',
    height: 1,
    width: '100%',
    backgroundColor:
      'rgba(80, 100, 70, 0.12)',
  },

  gridLineVertical: {
    position: 'absolute',
    width: 1,
    height: '100%',
    backgroundColor:
      'rgba(80, 100, 70, 0.12)',
  },

  fieldRoad: {
    position: 'absolute',
    height: 18,
    backgroundColor:
      'rgba(255,255,255,0.48)',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor:
      'rgba(100,100,100,0.10)',
  },

  plot: {
    position: 'absolute',
    borderWidth: 3,
    borderRadius: 15,
    padding: 9,
    justifyContent: 'center',
    elevation: 3,
  },

  plotSelected: {
    borderWidth: 4,
    elevation: 7,
    transform: [
      {
        scale: 1.04,
      },
    ],
  },

  plotStatusDot: {
    width: 13,
    height: 13,
    borderRadius: 7,
    position: 'absolute',
    top: 8,
    right: 8,
  },

  plotName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#222222',
    paddingRight: 15,
  },

  plotCrop: {
    fontSize: 11,
    color: '#555555',
    marginTop: 3,
  },

  plotStatus: {
    fontSize: 11,
    fontWeight: '800',
    marginTop: 5,
  },

  plotMoisture: {
    position: 'absolute',
    right: 9,
    bottom: 7,
    fontSize: 14,
    fontWeight: '800',
    color: '#222222',
  },

  loadingContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    marginTop: 10,
    color: '#555555',
    fontSize: 14,
  },

  emptyContainer: {
    position: 'absolute',
    left: 30,
    right: 30,
    top: 120,
    alignItems: 'center',
  },

  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EEEEEE',
    textAlign: 'center',
    lineHeight: 44,
    fontSize: 24,
    fontWeight: '800',
    color: '#777777',
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#333333',
    marginTop: 12,
  },

  emptyText: {
    textAlign: 'center',
    color: '#777777',
    fontSize: 13,
    marginTop: 5,
  },

  mapFooter: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    flexDirection: 'row',
    justifyContent:
      'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },

  mapFooterText: {
    fontSize: 10,
    color: '#777777',
  },

  legendCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },

  legendTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#222222',
    marginBottom: 12,
  },

  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  legendDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    marginRight: 6,
  },

  legendText: {
    fontSize: 12,
    color: '#555555',
  },

  detailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    elevation: 3,
  },

  detailHeader: {
    flexDirection: 'row',
    justifyContent:
      'space-between',
    alignItems: 'flex-start',
  },

  detailTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#222222',
  },

  detailCrop: {
    fontSize: 13,
    color: '#777777',
    marginTop: 3,
  },

  detailStatus: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  detailStatusText: {
    fontSize: 11,
    fontWeight: '800',
  },

  readingGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
    marginBottom: 14,
  },

  readingBox: {
    flex: 1,
    backgroundColor: '#F5F7F4',
    borderRadius: 12,
    padding: 12,
  },

  readingLabel: {
    fontSize: 11,
    color: '#777777',
  },

  readingValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#222222',
    marginTop: 4,
  },

  detailButton: {
    height: 48,
    backgroundColor: '#2E7D32',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  detailButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    elevation: 2,
  },

  infoTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#222222',
    marginBottom: 8,
  },

  infoText: {
    fontSize: 12,
    color: '#666666',
    lineHeight: 18,
    marginBottom: 12,
  },

  infoLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },

  infoDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginRight: 8,
  },

  infoLineText: {
    flex: 1,
    fontSize: 12,
    color: '#555555',
  },
});