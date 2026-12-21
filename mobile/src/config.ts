import Constants from 'expo-constants';

// Port du serveur Express (backend)
const PORT_API = 3000;

// Adresse de l'API :
// 1. EXPO_PUBLIC_API_URL si elle est définie (fichier .env du dossier mobile)
// 2. sinon l'adresse de l'ordinateur qui fait tourner « expo start »
//    (le téléphone et l'ordinateur doivent être sur le même Wi-Fi)
function adresseApi(): string {
  const adresseEnv = process.env.EXPO_PUBLIC_API_URL;

  if (adresseEnv) {
    return adresseEnv.replace(/\/+$/, '');
  }

  const hote = Constants.expoConfig?.hostUri?.split(':')[0];

  return `http://${hote ?? 'localhost'}:${PORT_API}`;
}

export const API_URL = adresseApi();
