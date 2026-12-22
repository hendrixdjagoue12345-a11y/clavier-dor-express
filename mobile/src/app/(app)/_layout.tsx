import { Stack } from 'expo-router';

export default function AppLayout() {
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="jeu/[id]/index"
        options={{ title: 'Ma partie', headerBackTitle: 'Retour' }}
      />
      <Stack.Screen
        name="jeu/[id]/[idCategorie]"
        options={{ title: 'Questions', headerBackTitle: 'Retour' }}
      />
      <Stack.Screen
        name="partie/[id]"
        options={{ title: 'Détail de la partie', headerBackTitle: 'Retour' }}
      />
    </Stack>
  );
}
