import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { supabase } from '../src/lib/supabase';

type Command = {
  id: string;
  valve_id: string;
  requested_by: string | null;
  action: string;
  duration_min: number | null;
  status: string;
  client_request_id: string | null;
  created_at: string;
  applied_at: string | null;
};

type Valve = {
  id: string;
  name: string;
};

export default function HistorialScreen() {
  const params = useLocalSearchParams<{
    plotId?: string;
    plotName?: string;
  }>();

  const plotId = params.plotId;
  const plotName = params.plotName ?? 'Lote';

  const [commands, setCommands] = useState<Command[]>([]);
  const [valves, setValves] = useState<Valve[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    if (!plotId) {
      setError('No se recibió el lote.');
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      setError(null);

      const { data: valvesData, error: valvesError } =
        await supabase
          .from('valves')
          .select('id, name')
          .eq('plot_id', plotId);

      if (valvesError) {
        throw valvesError;
      }

      const valveList = (valvesData || []) as Valve[];

      setValves(valveList);

      if (valveList.length === 0) {
        setCommands([]);
        return;
      }

      const valveIds = valveList.map(
        (valve) => valve.id
      );

      const { data: commandsData, error: commandsError } =
        await supabase
          .from('irrigation_commands')
          .select(
            'id, valve_id, requested_by, action, duration_min, status, client_request_id, created_at, applied_at'
          )
          .in('valve_id', valveIds)
          .order('created_at', {
            ascending: false,
          })
          .limit(20);

      if (commandsError) {
        throw commandsError;
      }

      setCommands(
        (commandsData || []) as Command[]
      );
    } catch (err) {
      console.error(
        'Error cargando historial:',
        err
      );

      setError(
        'No se pudo cargar el historial de comandos.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [plotId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  async function cancelCommand(command: Command) {
    Alert.alert(
      'Cancelar comando',
      '¿Querés cancelar este comando pendiente?',
      [
        {
          text: 'No',
          style: 'cancel',
        },
        {
          text: 'Sí, cancelar',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error: updateError } =
                await supabase
                  .from('irrigation_commands')
                  .update({
                    status: 'cancelled',
                  })
                  .eq('id', command.id)
                  .eq('status', 'pending');

              if (updateError) {
                throw updateError;
              }

              await loadHistory();

              Alert.alert(
                'Comando cancelado',
                'El comando pasó a estado cancelled.'
              );
            } catch (err) {
              console.error(
                'Error cancelando comando:',
                err
              );

              Alert.alert(
                'Error',
                'No se pudo cancelar el comando.'
              );
            }
          },
        },
      ]
    );
  }

  function getValveName(valveId: string) {
    return (
      valves.find(
        (valve) => valve.id === valveId
      )?.name ?? 'Válvula'
    );
  }

  function getActionText(command: Command) {
    if (command.action === 'open') {
      if (command.duration_min) {
        return `Abrir durante ${command.duration_min} min`;
      }

      return 'Abrir';
    }

    if (command.action === 'close') {
      return 'Cerrar';
    }

    return command.action;
  }

  function getStatusLabel(status: string) {
    switch (status) {
      case 'pending':
        return 'Pendiente';

      case 'applied':
        return 'Aplicado';

      case 'failed':
        return 'Fallido';

      case 'cancelled':
        return 'Cancelado';

      default:
        return status;
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'pending':
        return '#F57C00';

      case 'applied':
        return '#2E7D32';

      case 'failed':
        return '#C62828';

      case 'cancelled':
        return '#757575';

      default:
        return '#555';
    }
  }

  function getStatusBackground(status: string) {
    switch (status) {
      case 'pending':
        return '#FFF3E0';

      case 'applied':
        return '#E8F5E9';

      case 'failed':
        return '#FFEBEE';

      case 'cancelled':
        return '#EEEEEE';

      default:
        return '#F5F5F5';
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString(
      'es-AR'
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color="#2E7D32"
        />

        <Text style={styles.loadingText}>
          Cargando historial...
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
            loadHistory();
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
              await loadHistory();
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

          <View style={styles.headerText}>
            <Text style={styles.title}>
              Historial
            </Text>

            <Text style={styles.subtitle}>
              {plotName}
            </Text>
          </View>
        </View>

        {commands.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="time-outline"
              size={55}
              color="#999"
            />

            <Text style={styles.emptyTitle}>
              Sin comandos
            </Text>

            <Text style={styles.emptyText}>
              Todavía no hay comandos de riego
              registrados para este lote.
            </Text>
          </View>
        ) : (
          commands.map((command) => {
            const statusColor =
              getStatusColor(command.status);

            return (
              <View
                key={command.id}
                style={styles.commandCard}
              >
                <View style={styles.commandHeader}>
                  <View style={styles.commandIcon}>
                    <Ionicons
                      name={
                        command.action === 'open'
                          ? 'water-outline'
                          : 'close-outline'
                      }
                      size={24}
                      color="#2E7D32"
                    />
                  </View>

                  <View style={styles.commandTitleBox}>
                    <Text style={styles.commandValve}>
                      {getValveName(
                        command.valve_id
                      )}
                    </Text>

                    <Text style={styles.commandAction}>
                      {getActionText(command)}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          getStatusBackground(
                            command.status
                          ),
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        {
                          color: statusColor,
                        },
                      ]}
                    >
                      {getStatusLabel(
                        command.status
                      )}
                    </Text>
                  </View>
                </View>

                <View style={styles.separator} />

                <View style={styles.infoRow}>
                  <Ionicons
                    name="calendar-outline"
                    size={16}
                    color="#777"
                  />

                  <Text style={styles.infoText}>
                    {formatDate(
                      command.created_at
                    )}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Ionicons
                    name="person-outline"
                    size={16}
                    color="#777"
                  />

                  <Text style={styles.infoText}>
                    Actor:{' '}
                    {command.requested_by ??
                      'Usuario actual'}
                  </Text>
                </View>

                {command.applied_at ? (
                  <View style={styles.infoRow}>
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={16}
                      color="#2E7D32"
                    />

                    <Text style={styles.infoText}>
                      Aplicado:{' '}
                      {formatDate(
                        command.applied_at
                      )}
                    </Text>
                  </View>
                ) : null}

                {command.status === 'pending' ? (
                  <Pressable
                    style={styles.cancelButton}
                    onPress={() =>
                      cancelCommand(command)
                    }
                  >
                    <Text
                      style={styles.cancelButtonText}
                    >
                      Cancelar comando
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })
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

  headerText: {
    flex: 1,
  },

  title: {
    fontSize: 29,
    fontWeight: 'bold',
    color: '#1B5E20',
  },

  subtitle: {
    marginTop: 2,
    color: '#666',
    fontSize: 14,
  },

  commandCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 13,
    elevation: 3,
  },

  commandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  commandIcon: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  commandTitleBox: {
    flex: 1,
  },

  commandValve: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222',
  },

  commandAction: {
    color: '#666',
    marginTop: 3,
    fontSize: 14,
  },

  statusBadge: {
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },

  statusBadgeText: {
    fontWeight: 'bold',
    fontSize: 12,
  },

  separator: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: 13,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 7,
  },

  infoText: {
    color: '#666',
    fontSize: 13,
    marginLeft: 7,
    flex: 1,
  },

  cancelButton: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#C62828',
    borderRadius: 9,
    paddingVertical: 10,
    alignItems: 'center',
  },

  cancelButtonText: {
    color: '#C62828',
    fontWeight: 'bold',
  },

  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 30,
    alignItems: 'center',
    elevation: 3,
  },

  emptyTitle: {
    marginTop: 15,
    fontSize: 19,
    fontWeight: 'bold',
    color: '#222',
  },

  emptyText: {
    marginTop: 8,
    textAlign: 'center',
    color: '#666',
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