import { Redirect } from 'expo-router';

import { useAuth } from '@/context/auth';

// Adresse inconnue (ou écran masqué par la navigation protégée) :
// on renvoie le joueur vers l'écran qui lui correspond
export default function PageIntrouvable() {
  const { statut } = useAuth();

  return <Redirect href={statut === 'connecte' ? '/' : '/connexion'} />;
}
