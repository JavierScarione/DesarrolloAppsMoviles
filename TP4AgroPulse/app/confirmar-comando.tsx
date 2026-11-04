import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { supabase } from '../src/lib/supabase';

export default function ConfirmarComandoScreen() {
  const params =
    useLocalSearchParams<{
      plotId?: string;
      plotName?: string;
      valveId?: string;
      valveName?: string;
    }>();

  const [
    duration,
    setDuration,
  ] = useState(30);

  const [
    action,
    setAction,
  ] = useState<
    'open' | 'close'
  >('open');

  const [
    loading,
    setLoading,
  ] = useState(false);

  async function sendCommand() {
    if (
      !params.plotId ||
      !params.valveId
    ) {
      Alert.alert(
        'Error',
        'Faltan datos del comando.'
      );
      return;
    }

    if (
      duration < 1 ||
      duration > 120
    ) {
      Alert.alert(
        'Duración inválida',
        'La duración debe estar entre 1 y 120 minutos.'
      );
      return;
    }

    try {
      setLoading(true);

      /*
       * Evitamos dos comandos pending
       * sobre la misma válvula.
       */
      const {
        data: pending,
        error:
          pendingError,
      } = await supabase
        .from(
          'irrigation_commands'
        )
        .select('id')
        .eq(
          'valve_id',
          params.valveId
        )
        .eq(
          'status',
          'pending'
        )
        .limit(1);

      if (pendingError) {
        throw pendingError;
      }

      if (
        pending &&
        pending.length > 0
      ) {
        Alert.alert(
          'Comando pendiente',
          'Esta válvula ya tiene un comando pendiente.'
        );
        return;
      }


      const clientRequestId = [
        'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx',
      ].join('').replace(/[xy]/g, (character) => {
        const random = Math.floor(Math.random() * 16);

        const value =
          character === 'x'
            ? random
            : (random & 0x3) | 0x8;

        return value.toString(16);
      });


      const {
        data: userData,
      } =
        await supabase.auth.getUser();

      const userId =
        userData.user?.id;

      if (!userId) {
        throw new Error(
          'No hay sesión activa.'
        );
      }

      const {
        error,
      } = await supabase
        .from(
          'irrigation_commands'
        )
        .insert({
          valve_id:
            params.valveId,
          requested_by:
            userId,
          action,
          duration_min:
            action ===
            'open'
              ? duration
              : null,
          status: 'pending',
          client_request_id:
            clientRequestId,
        });

      if (error) {
        throw error;
      }

      Alert.alert(
        'Comando enviado',
        'El comando quedó pendiente de aplicación.',
        [
          {
            text: 'OK',
            onPress: () =>
              router.replace({
                pathname: '../historial',
                params: {
                  plotId:
                    params.plotId,
                  plotName:
                    params.plotName,
                },
              }),
          },
        ]
      );
    } catch (error: any) {
      console.error(
        'Error comando:',
        error
      );

      Alert.alert(
        'No se pudo enviar',
        error?.message ||
          'Ocurrió un error al crear el comando.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View
      style={
        styles.container
      }
    >
      <View
        style={
          styles.header
        }
      >
        <Pressable
          onPress={() =>
            router.back()
          }
        >
          <Text
            style={
              styles.back
            }
          >
            ‹ Volver
          </Text>
        </Pressable>

        <Text
          style={
            styles.headerTitle
          }
        >
          Confirmar riego
        </Text>

        <View
          style={
            styles.headerSpacer
          }
        />
      </View>

      <View
        style={
          styles.card
        }
      >
        <Text
          style={
            styles.label
          }
        >
          Lote
        </Text>

        <Text
          style={
            styles.value
          }
        >
          {params.plotName ||
            'Lote'}
        </Text>

        <Text
          style={[
            styles.label,
            { marginTop: 20 },
          ]}
        >
          Válvula
        </Text>

        <Text
          style={
            styles.value
          }
        >
          {params.valveName ||
            'Válvula'}
        </Text>
      </View>

      <View
        style={
          styles.card
        }
      >
        <Text
          style={
            styles.sectionTitle
          }
        >
          Acción
        </Text>

        <View
          style={
            styles.actionRow
          }
        >
          <Pressable
            style={[
              styles.actionButton,
              action ===
                'open' &&
                styles.actionSelected,
            ]}
            onPress={() =>
              setAction(
                'open'
              )
            }
          >
            <Text
              style={[
                styles.actionText,
                action ===
                  'open' &&
                  styles.actionTextSelected,
              ]}
            >
              Abrir
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.actionButton,
              action ===
                'close' &&
                styles.actionSelected,
            ]}
            onPress={() =>
              setAction(
                'close'
              )
            }
          >
            <Text
              style={[
                styles.actionText,
                action ===
                  'close' &&
                  styles.actionTextSelected,
              ]}
            >
              Cerrar
            </Text>
          </Pressable>
        </View>

        {action ===
          'open' && (
          <>
            <Text
              style={[
                styles.sectionTitle,
                { marginTop: 20 },
              ]}
            >
              Duración
            </Text>

            <View
              style={
                styles.durationRow
              }
            >
              <Pressable
                style={
                  styles.durationButton
                }
                onPress={() =>
                  setDuration(
                    Math.max(
                      1,
                      duration -
                        5
                    )
                  )
                }
              >
                <Text
                  style={
                    styles.durationButtonText
                  }
                >
                  −
                </Text>
              </Pressable>

              <Text
                style={
                  styles.durationValue
                }
              >
                {duration} min
              </Text>

              <Pressable
                style={
                  styles.durationButton
                }
                onPress={() =>
                  setDuration(
                    Math.min(
                      120,
                      duration +
                        5
                    )
                  )
                }
              >
                <Text
                  style={
                    styles.durationButtonText
                  }
                >
                  +
                </Text>
              </Pressable>
            </View>
          </>
        )}
      </View>

      <View
        style={
          styles.summaryCard
        }
      >
        <Text
          style={
            styles.summaryTitle
          }
        >
          Resumen
        </Text>

        <Text
          style={
            styles.summaryText
          }
        >
          {action ===
          'open'
            ? `Abrir ${params.valveName} durante ${duration} minutos.`
            : `Cerrar ${params.valveName}.`}
        </Text>

        <Text
          style={
            styles.idText
          }
        >
          Se generará un identificador único para evitar duplicados.
        </Text>
      </View>

      <Pressable
        style={[
          styles.confirmButton,
          loading &&
            styles.disabled,
        ]}
        onPress={
          sendCommand
        }
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator
            color="#FFFFFF"
          />
        ) : (
          <Text
            style={
              styles.confirmText
            }
          >
            Confirmar comando
          </Text>
        )}
      </Pressable>
    </View>
  );
}

const styles =
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor:
        '#F3F7F2',
      padding: 16,
    },

    header: {
      flexDirection:
        'row',
      justifyContent:
        'space-between',
      alignItems:
        'center',
      marginBottom: 18,
    },

    back: {
      color: '#2E7D32',
      fontWeight: '700',
    },

    headerTitle: {
      fontSize: 19,
      fontWeight: '800',
      color: '#222222',
    },

    headerSpacer: {
      width: 45,
    },

    card: {
      backgroundColor:
        '#FFFFFF',
      borderRadius: 18,
      padding: 18,
      marginBottom: 14,
      elevation: 2,
    },

    label: {
      fontSize: 11,
      color: '#777777',
    },

    value: {
      fontSize: 20,
      fontWeight: '800',
      color: '#222222',
      marginTop: 4,
    },

    sectionTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: '#222222',
      marginBottom: 10,
    },

    actionRow: {
      flexDirection:
        'row',
      gap: 10,
    },

    actionButton: {
      flex: 1,
      height: 50,
      borderRadius: 11,
      backgroundColor:
        '#F2F2F2',
      alignItems:
        'center',
      justifyContent:
        'center',
    },

    actionSelected: {
      backgroundColor:
        '#E8F5E9',
      borderWidth: 2,
      borderColor:
        '#2E7D32',
    },

    actionText: {
      color: '#555555',
      fontWeight: '700',
    },

    actionTextSelected: {
      color: '#2E7D32',
    },

    durationRow: {
      flexDirection:
        'row',
      alignItems:
        'center',
      justifyContent:
        'space-between',
      backgroundColor:
        '#F5F7F4',
      borderRadius: 12,
      padding: 6,
    },

    durationButton: {
      width: 42,
      height: 42,
      borderRadius: 10,
      backgroundColor:
        '#FFFFFF',
      alignItems:
        'center',
      justifyContent:
        'center',
    },

    durationButtonText: {
      fontSize: 24,
      color: '#2E7D32',
      fontWeight: '700',
    },

    durationValue: {
      fontSize: 20,
      fontWeight: '800',
    },

    summaryCard: {
      backgroundColor:
        '#E8F5E9',
      borderRadius: 16,
      padding: 16,
      marginBottom: 20,
    },

    summaryTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: '#2E7D32',
    },

    summaryText: {
      fontSize: 14,
      color: '#333333',
      marginTop: 6,
    },

    idText: {
      fontSize: 10,
      color: '#777777',
      marginTop: 10,
    },

    confirmButton: {
      height: 54,
      borderRadius: 13,
      backgroundColor:
        '#2E7D32',
      alignItems:
        'center',
      justifyContent:
        'center',
    },

    confirmText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '800',
    },

    disabled: {
      opacity: 0.5,
    },
  });