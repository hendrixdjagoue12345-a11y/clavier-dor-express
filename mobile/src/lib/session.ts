import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Stockage des jetons : trousseau sécurisé du téléphone (localStorage sur le web)

const CLE_ACCESS = 'clavier-dor.accessToken';
const CLE_REFRESH = 'clavier-dor.refreshToken';

export type Jetons = {
  accessToken: string;
  refreshToken: string;
};

async function lire(cle: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return globalThis.localStorage?.getItem(cle) ?? null;
  }

  return SecureStore.getItemAsync(cle);
}

async function ecrire(cle: string, valeur: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(cle, valeur);
    return;
  }

  await SecureStore.setItemAsync(cle, valeur);
}

async function supprimer(cle: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.removeItem(cle);
    return;
  }

  await SecureStore.deleteItemAsync(cle);
}

export async function lireJetons(): Promise<Jetons | null> {
  try {
    const [accessToken, refreshToken] = await Promise.all([
      lire(CLE_ACCESS),
      lire(CLE_REFRESH),
    ]);

    return accessToken && refreshToken ? { accessToken, refreshToken } : null;
  } catch {
    return null;
  }
}

export async function enregistrerJetons(jetons: Jetons): Promise<void> {
  await Promise.all([
    ecrire(CLE_ACCESS, jetons.accessToken),
    ecrire(CLE_REFRESH, jetons.refreshToken),
  ]);
}

export async function effacerJetons(): Promise<void> {
  try {
    await Promise.all([supprimer(CLE_ACCESS), supprimer(CLE_REFRESH)]);
  } catch {
    // Rien à faire : les jetons ne sont de toute façon plus utilisés
  }
}
