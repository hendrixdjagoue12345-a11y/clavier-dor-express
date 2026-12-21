import { router } from 'expo-router';
import { useState } from 'react';

import { Bouton } from '@/components/bouton';
import { EcranDefilant } from '@/components/ecran-defilant';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/auth';
import { Spacing } from '@/constants/theme';

export default function Accueil() {
  const { utilisateur, deconnecter } = useAuth();
  const [deconnexion, setDeconnexion] = useState(false);

  const seDeconnecter = async () => {
    setDeconnexion(true);
    await deconnecter();
  };

  return (
    <EcranDefilant>
      <ThemedText type="subtitle">Bonjour {utilisateur?.nom}</ThemedText>

      <ThemedView type="backgroundElement" style={{ padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two }}>
        <ThemedText type="smallBold">Clavier d'Or</ThemedText>
        <ThemedText themeColor="textSecondary">
          Retrouve ici l'historique de tes parties et le classement des meilleurs joueurs. Le jeu arrive bientôt sur mobile : pour l'instant, les parties se jouent depuis le site.
        </ThemedText>
      </ThemedView>

      <Bouton titre="Voir mes scores" onPress={() => router.navigate('/scores')} />
      <Bouton
        titre="Se déconnecter"
        variante="secondaire"
        onPress={seDeconnecter}
        chargement={deconnexion}
      />
    </EcranDefilant>
  );
}
