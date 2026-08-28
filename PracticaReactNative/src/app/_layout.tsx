import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{ title: 'Contador' }}
      />

      <Stack.Screen
        name="index2"
        options={{ title: 'Mis tareas' }}
      />
    </Stack>
  );
}