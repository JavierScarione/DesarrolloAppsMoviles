import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Tarea = {
  id: string;
  texto: string;
  completada: boolean;
};

type Filtro = 'Todas' | 'Activas' | 'Completadas';

const STORAGE_KEY = '@mis_tareas';

export default function Index2() {
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('Todas');

  useEffect(() => {
    cargarTareas();
  }, []);

  useEffect(() => {
    guardarTareas(tareas);
  }, [tareas]);

  const cargarTareas = async () => {
    try {
      const tareasGuardadas =
        await AsyncStorage.getItem(STORAGE_KEY);

      if (tareasGuardadas !== null) {
        setTareas(JSON.parse(tareasGuardadas));
      }
    } catch (error) {
      console.log('Error al cargar las tareas:', error);
    }
  };

  const guardarTareas = async (nuevasTareas: Tarea[]) => {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(nuevasTareas)
      );
    } catch (error) {
      console.log('Error al guardar las tareas:', error);
    }
  };

  const agregarTarea = () => {
    const textoLimpio = texto.trim();

    if (textoLimpio === '') {
      return;
    }

    const nuevaTarea: Tarea = {
      id: Date.now().toString(),
      texto: textoLimpio,
      completada: false,
    };

    setTareas((tareasActuales) => [
      ...tareasActuales,
      nuevaTarea,
    ]);

    setTexto('');
  };

  const cambiarEstado = (id: string) => {
    setTareas((tareasActuales) =>
      tareasActuales.map((tarea) =>
        tarea.id === id
          ? {
              ...tarea,
              completada: !tarea.completada,
            }
          : tarea
      )
    );
  };

  const eliminarTarea = (id: string) => {
    Alert.alert(
      'Eliminar nota',
      '¿Querés eliminar esta nota?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            setTareas((tareasActuales) =>
              tareasActuales.filter(
                (tarea) => tarea.id !== id
              )
            );
          },
        },
      ]
    );
  };

  const tareasFiltradas = tareas.filter((tarea) => {
    if (filtro === 'Activas') {
      return !tarea.completada;
    }

    if (filtro === 'Completadas') {
      return tarea.completada;
    }

    return true;
  });

  const tareasCompletadas = tareas.filter(
    (tarea) => tarea.completada
  ).length;

  const renderTarea = ({
    item,
  }: {
    item: Tarea;
  }) => (
    <Pressable
      style={({ pressed }) => [
        styles.nota,
        item.completada && styles.notaCompletada,
        pressed && styles.notaPresionada,
      ]}
      onPress={() => cambiarEstado(item.id)}
      onLongPress={() => eliminarTarea(item.id)}
    >
      <View
        style={[
          styles.checkbox,
          item.completada && styles.checkboxCompletado,
        ]}
      >
        {item.completada && (
          <Text style={styles.check}>✓</Text>
        )}
      </View>

      <View style={styles.contenidoNota}>
        <Text
          style={[
            styles.textoTarea,
            item.completada && styles.textoCompletado,
          ]}
        >
          {item.texto}
        </Text>

        <Text style={styles.estadoNota}>
          {item.completada
            ? 'Completada'
            : 'Pendiente'}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>
        MIS TAREAS
      </Text>

      <Text style={styles.subtitulo}>
        Tus notas y tareas
      </Text>

      {/* INPUT */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Escribí una nueva tarea..."
          placeholderTextColor="#888888"
          value={texto}
          onChangeText={setTexto}
          onSubmitEditing={agregarTarea}
          returnKeyType="done"
        />

        <Pressable
          style={({ pressed }) => [
            styles.botonAgregar,
            pressed && styles.botonPresionado,
          ]}
          onPress={agregarTarea}
        >
          <Text style={styles.textoBotonAgregar}>
            +
          </Text>
        </Pressable>
      </View>

      {/* FILTROS */}
      <View style={styles.filtros}>
        {(
          ['Todas', 'Activas', 'Completadas'] as Filtro[]
        ).map((opcion) => (
          <Pressable
            key={opcion}
            style={[
              styles.filtro,
              filtro === opcion && styles.filtroActivo,
            ]}
            onPress={() => setFiltro(opcion)}
          >
            <Text
              style={[
                styles.textoFiltro,
                filtro === opcion &&
                  styles.textoFiltroActivo,
              ]}
            >
              {opcion}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* CONTADORES */}
      <View style={styles.resumen}>
        <View style={styles.resumenItem}>
          <Text style={styles.numeroResumen}>
            {tareas.length}
          </Text>
          <Text style={styles.textoResumen}>
            Total
          </Text>
        </View>

        <View style={styles.resumenItem}>
          <Text style={styles.numeroResumen}>
            {tareas.length - tareasCompletadas}
          </Text>
          <Text style={styles.textoResumen}>
            Pendientes
          </Text>
        </View>

        <View style={styles.resumenItem}>
          <Text style={styles.numeroResumen}>
            {tareasCompletadas}
          </Text>
          <Text style={styles.textoResumen}>
            Completadas
          </Text>
        </View>
      </View>

      {/* LISTA DE NOTAS */}
      <FlatList
        data={tareasFiltradas}
        renderItem={renderTarea}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.lista}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.vacioContainer}>
            <Text style={styles.iconoVacio}>
              📝
            </Text>

            <Text style={styles.tituloVacio}>
              No hay tareas
            </Text>

            <Text style={styles.vacio}>
              Agregá una tarea para comenzar.
            </Text>
          </View>
        }
      />

      <Text style={styles.ayuda}>
        Tocá una nota para completarla · Mantené presionada para eliminarla
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f2f2f2',
    paddingTop: 25,
    paddingHorizontal: 20,
  },

  titulo: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#222222',
  },

  subtitulo: {
    fontSize: 15,
    color: '#777777',
    marginTop: 4,
    marginBottom: 20,
  },

  inputContainer: {
    flexDirection: 'row',
    marginBottom: 15,
  },

  input: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dddddd',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 13,
    fontSize: 16,
    marginRight: 8,
  },

  botonAgregar: {
    width: 50,
    backgroundColor: '#333333',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },

  botonPresionado: {
    opacity: 0.6,
  },

  textoBotonAgregar: {
    color: '#ffffff',
    fontSize: 30,
    fontWeight: '300',
    lineHeight: 32,
  },

  filtros: {
    flexDirection: 'row',
    backgroundColor: '#e5e5e5',
    borderRadius: 12,
    padding: 4,
    marginBottom: 15,
  },

  filtro: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },

  filtroActivo: {
    backgroundColor: '#333333',
  },

  textoFiltro: {
    fontSize: 13,
    color: '#555555',
    fontWeight: '600',
  },

  textoFiltroActivo: {
    color: '#ffffff',
  },

  resumen: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderRadius: 15,
    paddingVertical: 15,
    paddingHorizontal: 10,
    marginBottom: 15,
  },

  resumenItem: {
    flex: 1,
    alignItems: 'center',
  },

  numeroResumen: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#222222',
  },

  textoResumen: {
    fontSize: 12,
    color: '#777777',
    marginTop: 2,
  },

  lista: {
    paddingBottom: 10,
  },

  nota: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 15,
    padding: 16,
    marginBottom: 10,
    elevation: 2,
  },

  notaCompletada: {
    backgroundColor: '#e7e7e7',
  },

  notaPresionada: {
    opacity: 0.6,
  },

  checkbox: {
    width: 27,
    height: 27,
    borderWidth: 2,
    borderColor: '#555555',
    borderRadius: 8,
    marginRight: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },

  checkboxCompletado: {
    backgroundColor: '#333333',
  },

  check: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 17,
  },

  contenidoNota: {
    flex: 1,
  },

  textoTarea: {
    fontSize: 17,
    color: '#222222',
    fontWeight: '500',
  },

  textoCompletado: {
    textDecorationLine: 'line-through',
    color: '#777777',
  },

  estadoNota: {
    fontSize: 12,
    color: '#888888',
    marginTop: 4,
  },

  vacioContainer: {
    alignItems: 'center',
    paddingTop: 50,
  },

  iconoVacio: {
    fontSize: 40,
    marginBottom: 10,
  },

  tituloVacio: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#444444',
  },

  vacio: {
    textAlign: 'center',
    color: '#888888',
    marginTop: 5,
    fontSize: 14,
  },

  ayuda: {
    textAlign: 'center',
    color: '#999999',
    fontSize: 11,
    paddingVertical: 8,
  },
});