import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AuthProvider, useAuth } from '@/context/auth';

SplashScreen.preventAutoHideAsync();

function Navigation() {
  const { statut } = useAuth();
  const colorScheme = useColorScheme();

  // Garder l'écran de démarrage tant que la session n'est pas vérifiée
  useEffect(() => {
    if (statut !== 'chargement') {
      SplashScreen.hideAsync();
    }
  }, [statut]);

  if (statut === 'chargement') {
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={statut === 'connecte'} redirectTo="/connexion">
          <Stack.Screen name="(app)" />
        </Stack.Protected>

        <Stack.Protected guard={statut === 'deconnecte'} redirectTo="/">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <Navigation />
    </AuthProvider>
  );
}
