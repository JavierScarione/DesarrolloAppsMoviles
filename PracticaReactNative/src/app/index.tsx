import { useState } from 'react';
import { Link } from 'expo-router';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
} from 'react-native';

export default function Index() {
  const [count, setCount] = useState(0);
  const [darkMode, setDarkMode] = useState(false);

  const theme = darkMode
    ? {
        background: '#121212',
        card: '#1e1e1e',
        text: '#ffffff',
        button: '#333333',
      }
    : {
        background: '#f2f2f2',
        card: '#ffffff',
        text: '#222222',
        button: '#dddddd',
      };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.background },
      ]}
    >

      {/* TARJETA DEL CONTADOR */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card },
        ]}
      >
        <Text
          style={[
            styles.title,
            { color: theme.text },
          ]}
        >
          CONTADOR
        </Text>

        <Text
          style={[
            styles.counter,
            { color: theme.text },
          ]}
        >
          {count}
        </Text>

        <Pressable
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: theme.button },
            pressed && styles.buttonPressed,
          ]}
          onPress={() => setCount(count + 1)}
        >
          <Text
            style={[
              styles.buttonText,
              { color: theme.text },
            ]}
          >
            +1
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: theme.button },
            pressed && styles.buttonPressed,
          ]}
          onPress={() => setCount(0)}
        >
          <Text
            style={[
              styles.buttonText,
              { color: theme.text },
            ]}
          >
            Reset
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: theme.button },
            pressed && styles.buttonPressed,
          ]}
          onPress={() => setDarkMode(!darkMode)}
        >
          <Text
            style={[
              styles.buttonText,
              { color: theme.text },
            ]}
          >
            Toggle tema
          </Text>
        </Pressable>
      </View>


      {/* TARJETA PARA IR A MIS TAREAS */}
      <Link href="/index2" asChild>
        <Pressable
          style={({ pressed }) => [
            styles.navigationCard,
            { backgroundColor: theme.card },
            pressed && styles.buttonPressed,
          ]}
        >
          <Text
            style={[
              styles.navigationTitle,
              { color: theme.text },
            ]}
          >
            MIS TAREAS
          </Text>

          <Text
            style={[
              styles.navigationDescription,
              { color: theme.text },
            ]}
          >
            Administrá tus tareas y notas
          </Text>

          <View
            style={[
              styles.arrowContainer,
              { backgroundColor: theme.button },
            ]}
          >
            <Text
              style={[
                styles.arrowText,
                { color: theme.text },
              ]}
            >
              Ver tareas →
            </Text>
          </View>
        </Pressable>
      </Link>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    gap: 20,
  },

  // TARJETA DEL CONTADOR
  card: {
    width: '100%',
    maxWidth: 400,
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    elevation: 5,
  },

  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },

  counter: {
    fontSize: 80,
    fontWeight: 'bold',
    marginBottom: 30,
  },

  button: {
    width: '100%',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },

  buttonPressed: {
    opacity: 0.6,
  },

  buttonText: {
    fontSize: 18,
    fontWeight: '600',
  },

  // TARJETA DE MIS TAREAS
  navigationCard: {
    width: '100%',
    maxWidth: 400,
    padding: 25,
    borderRadius: 20,
    alignItems: 'center',
    elevation: 5,
  },

  navigationTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  navigationDescription: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 18,
    textAlign: 'center',
  },

  arrowContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 5,
  },

  arrowText: {
    fontSize: 15,
    fontWeight: 'bold',
  },
});