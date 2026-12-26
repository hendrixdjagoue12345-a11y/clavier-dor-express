import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Bouton } from '@/components/bouton';
import { EcranDefilant } from '@/components/ecran-defilant';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, Spacing } from '@/constants/theme';
import { api, type PartieJeu } from '@/lib/api';
import { estVrai, SCORE_MAX_CATEGORIE } from '@/lib/regles';

export default function PartieEcran() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const idPartie = Number(id);

  const [partie, setPartie] = useState<PartieJeu | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    if (!Number.isInteger(idPartie)) {
      setErreur('Partie introuvable.');
      return;
    }

    try {
      const { partie: donnees } = await api.reprendrePartie(idPartie);
      setPartie(donnees);
      setErreur(null);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Chargement impossible.');
    }
  }, [idPartie]);

  // Recharge au retour d'une catégorie pour afficher les scores à jour
  useFocusEffect(
    useCallback(() => {
      charger();
    }, [charger])
  );

  const sauvegarder = async () => {
    setEnvoi(true);

    try {
      await api.sauvegarderPartie(idPartie);
      // La partie reste en cours : on la retrouvera avec « Reprendre ma partie »
      router.navigate('/');
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Sauvegarde impossible.');
    } finally {
      setEnvoi(false);
    }
  };

  const terminer = () => {
    Alert.alert(
      'Terminer la partie ?',
      'Tu ne pourras plus la reprendre. Ton score sera conservé dans ton historique.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Terminer',
          style: 'destructive',
          onPress: async () => {
            setEnvoi(true);

            try {
              await api.terminerPartie(idPartie);
              router.navigate('/scores');
            } catch (e) {
              setErreur(e instanceof Error ? e.message : 'Impossible de terminer la partie.');
            } finally {
              setEnvoi(false);
            }
          },
        },
      ]
    );
  };

  const progressions = partie?.progressions ?? [];
  const bossVaincus = progressions.filter((p) => estVrai(p.boss_vaincu)).length;
  const scoreTotal = progressions.reduce((total, p) => total + p.score, 0);

  return (
    <EcranDefilant avecOnglets={false} onActualiser={charger}>
      {erreur ? (
        <ThemedText accessibilityRole="alert" style={{ color: Accent.erreur }}>
          {erreur}
        </ThemedText>
      ) : !partie ? (
        <ThemedText themeColor="textSecondary">Chargement…</ThemedText>
      ) : (
        <>
          <ThemedText type="subtitle">Ma partie</ThemedText>
          <ThemedText themeColor="textSecondary">
            Score : {scoreTotal} / {SCORE_MAX_CATEGORIE * progressions.length} · {bossVaincus} boss vaincus sur{' '}
            {progressions.length}
          </ThemedText>

          {progressions.map((progression) => {
            const vaincu = estVrai(progression.boss_vaincu);

            return (
              <Pressable
                key={progression.id_categorie}
                accessibilityRole="button"
                onPress={() => router.push(`/jeu/${idPartie}/${progression.id_categorie}`)}>
                <ThemedView type="backgroundElement" style={styles.carte}>
                  <View style={styles.ligne}>
                    <ThemedText type="smallBold">{progression.nom_categorie}</ThemedText>
                    <ThemedText>
                      {progression.score} / {SCORE_MAX_CATEGORIE}
                    </ThemedText>
                  </View>
                  <ThemedText
                    type="small"
                    themeColor={vaincu ? undefined : 'textSecondary'}
                    style={vaincu ? { color: Accent.reussite } : undefined}>
                    {vaincu ? 'Boss vaincu' : 'Boss à affronter'}
                  </ThemedText>
                </ThemedView>
              </Pressable>
            );
          })}

          <Bouton titre="Sauvegarder et quitter" onPress={sauvegarder} chargement={envoi} />
          <Bouton
            titre="Terminer la partie"
            variante="secondaire"
            onPress={terminer}
            desactive={envoi}
          />
        </>
      )}
    </EcranDefilant>
  );
}

const styles = StyleSheet.create({
  carte: {
    gap: Spacing.one,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  ligne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.two,
  },
});
