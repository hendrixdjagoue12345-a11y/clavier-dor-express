import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { Bouton } from '@/components/bouton';
import { EcranDefilant } from '@/components/ecran-defilant';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { api, type PartieEnCours } from '@/lib/api';

export default function Accueil() {
  const { utilisateur, deconnecter } = useAuth();
  const [partieEnCours, setPartieEnCours] = useState<PartieEnCours | null>(null);
  const [chargement, setChargement] = useState(true);
  const [creation, setCreation] = useState(false);
  const [deconnexion, setDeconnexion] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  // Vérifie à chaque retour sur l'accueil si une partie est en cours
  useFocusEffect(
    useCallback(() => {
      let actif = true;

      api
        .partiesEnCours()
        .then(({ parties }) => {
          if (actif) {
            setPartieEnCours(parties[0] ?? null);
            setErreur(null);
          }
        })
        .catch((e) => actif && setErreur(e instanceof Error ? e.message : 'Chargement impossible.'))
        .finally(() => actif && setChargement(false));

      return () => {
        actif = false;
      };
    }, [])
  );

  const jouer = async () => {
    setErreur(null);

    if (partieEnCours) {
      router.push(`/jeu/${partieEnCours.id_partie}`);
      return;
    }

    setCreation(true);

    try {
      const { partie } = await api.creerPartie();
      router.push(`/jeu/${partie.idPartie}`);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Impossible de créer la partie.');
    } finally {
      setCreation(false);
    }
  };

  const seDeconnecter = async () => {
    setDeconnexion(true);
    await deconnecter();
  };

  return (
    <EcranDefilant>
      <ThemedText type="subtitle">Bonjour {utilisateur?.nom}</ThemedText>

      <ThemedView
        type="backgroundElement"
        style={{ padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two }}>
        <ThemedText type="smallBold">Clavier d'Or</ThemedText>
        <ThemedText themeColor="textSecondary">
          5 catégories, 20 questions chacune, dont un boss final. Vainc les cinq boss pour décrocher le
          Clavier d'Or.
        </ThemedText>
      </ThemedView>

      {erreur ? (
        <ThemedText accessibilityRole="alert" style={{ color: Accent.erreur }}>
          {erreur}
        </ThemedText>
      ) : null}

      <Bouton
        titre={partieEnCours ? 'Reprendre ma partie' : 'Nouvelle partie'}
        onPress={jouer}
        chargement={creation}
        desactive={chargement}
      />
      <Bouton titre="Voir mes scores" variante="secondaire" onPress={() => router.navigate('/scores')} />
      <Bouton
        titre="Se déconnecter"
        variante="secondaire"
        onPress={seDeconnecter}
        chargement={deconnexion}
      />
    </EcranDefilant>
  );
}
