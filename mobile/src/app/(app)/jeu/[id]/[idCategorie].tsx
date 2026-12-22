import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Bouton } from '@/components/bouton';
import { EcranDefilant } from '@/components/ecran-defilant';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, Spacing } from '@/constants/theme';
import { api, type ChoixReponse, type DonneesCategorie } from '@/lib/api';
import { estVrai, JOKERS, QUESTIONS_AVANT_BOSS, SEUIL_BOSS } from '@/lib/regles';

const TOUS_LES_CHOIX: ChoixReponse[] = ['a', 'b', 'c', 'd'];

// Ce qu'on affiche juste après une réponse
type Retour = {
  correcte: boolean;
  message: string;
  // Le boss est vaincu et les cinq catégories sont terminées
  clavierDor?: boolean;
  // Les jokers ne marchent pas sur le boss
  estBoss?: boolean;
};

export default function CategorieEcran() {
  const { id, idCategorie } = useLocalSearchParams<{ id: string; idCategorie: string }>();
  const idPartie = Number(id);
  const idCat = Number(idCategorie);

  const [donnees, setDonnees] = useState<DonneesCategorie | null>(null);
  const [retour, setRetour] = useState<Retour | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    if (!Number.isInteger(idPartie) || !Number.isInteger(idCat)) {
      setErreur('Catégorie introuvable.');
      return;
    }

    try {
      setDonnees(await api.categorie(idPartie, idCat));
      setErreur(null);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Chargement impossible.');
    }
  }, [idPartie, idCat]);

  useFocusEffect(
    useCallback(() => {
      charger();
    }, [charger])
  );

  const question = donnees?.prochaineQuestion ?? null;
  const estBoss =
    !!question && donnees?.questions[QUESTIONS_AVANT_BOSS]?.id_question === question.id_question;

  const repondre = async (choix: ChoixReponse) => {
    if (!question || envoi) {
      return;
    }

    setEnvoi(true);
    setErreur(null);

    try {
      if (estBoss) {
        const resultat = await api.repondreBoss(idPartie, idCat, question.id_question, choix);

        setRetour({
          correcte: resultat.correcte,
          message: resultat.message,
          clavierDor: resultat.clavierDor,
          estBoss: true,
        });
      } else {
        const resultat = await api.repondre(idPartie, idCat, question.id_question, choix);

        setRetour({
          correcte: resultat.correcte,
          message: resultat.correcte ? 'Bonne réponse !' : 'Mauvaise réponse.',
          estBoss: false,
        });
      }
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Réponse impossible.');
      // L'état du serveur a peut-être changé : on recharge la question
      charger();
    } finally {
      setEnvoi(false);
    }
  };

  // Un joker est utilisable s'il en reste au moins un
  const jokerDisponible = (nom: string) =>
    !!donnees?.jokers.some((j) => j.nom === nom && Number(j.quantite_restante) > 0);

  const utiliserJoker = async (nom: string) => {
    if (!question || envoi) {
      return;
    }

    setEnvoi(true);
    setErreur(null);

    try {
      if (nom === JOKERS.CINQUANTE_CINQUANTE) {
        await api.activer5050(idPartie, idCat, question.id_question);
      } else if (nom === JOKERS.PASSER) {
        await api.passerQuestion(idPartie, idCat, question.id_question);
      } else {
        await api.secondeChance(idPartie, idCat, question.id_question);
        // La question revient : on quitte l'écran de résultat
        setRetour(null);
      }

      await charger();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Joker impossible.');
    } finally {
      setEnvoi(false);
    }
  };

  const continuer = async () => {
    setRetour(null);
    await charger();
  };

  const recommencer = async () => {
    setEnvoi(true);
    setErreur(null);

    try {
      await api.recommencerCategorie(idPartie, idCat);
      await charger();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Impossible de recommencer.');
    } finally {
      setEnvoi(false);
    }
  };

  const numero = donnees && question ? donnees.questions.findIndex((q) => q.id_question === question.id_question) + 1 : 0;

  return (
    <EcranDefilant avecOnglets={false}>
      <Stack.Screen options={{ title: donnees?.categorie.nom ?? 'Questions' }} />

      {erreur ? (
        <ThemedText accessibilityRole="alert" style={{ color: Accent.erreur }}>
          {erreur}
        </ThemedText>
      ) : null}

      {!donnees ? (
        erreur ? null : <ThemedText themeColor="textSecondary">Chargement…</ThemedText>
      ) : retour ? (
        // ----- Résultat de la réponse -----
        <>
          <ThemedView type="backgroundElement" style={styles.carte}>
            <ThemedText
              type="subtitle"
              style={{ color: retour.correcte ? Accent.reussite : Accent.erreur }}>
              {retour.correcte ? 'Bravo !' : 'Raté'}
            </ThemedText>
            <ThemedText>{retour.message}</ThemedText>
          </ThemedView>

          {retour.clavierDor ? (
            <>
              <ThemedText type="smallBold" style={{ color: Accent.or }}>
                ★ Clavier d'Or obtenu ★
              </ThemedText>
              <Bouton titre="Voir mes scores" onPress={() => router.navigate('/scores')} />
            </>
          ) : (
            <>
              {!retour.correcte && !retour.estBoss && jokerDisponible(JOKERS.SECONDE_CHANCE) ? (
                <Bouton
                  titre="Utiliser Seconde chance"
                  onPress={() => utiliserJoker(JOKERS.SECONDE_CHANCE)}
                  chargement={envoi}
                />
              ) : null}
              <Bouton titre="Continuer" onPress={continuer} />
            </>
          )}
        </>
      ) : question ? (
        // ----- Question en cours -----
        <>
          <ThemedText type="small" themeColor="textSecondary">
            {estBoss
              ? 'Boss final'
              : `Question ${numero} / ${QUESTIONS_AVANT_BOSS} · ${donnees.scoreAvantBoss} bonnes réponses`}
          </ThemedText>

          <ThemedText type="subtitle" style={styles.enonce}>
            {question.enonce}
          </ThemedText>

          {!estBoss ? (
            <View style={styles.jokers}>
              {!donnees.reponsesDisponibles && jokerDisponible(JOKERS.CINQUANTE_CINQUANTE) ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={envoi}
                  onPress={() => utiliserJoker(JOKERS.CINQUANTE_CINQUANTE)}
                  style={({ pressed }) => (pressed || envoi) && styles.attenue}>
                  <ThemedView type="backgroundElement" style={styles.joker}>
                    <ThemedText type="smallBold">50/50</ThemedText>
                  </ThemedView>
                </Pressable>
              ) : null}

              {jokerDisponible(JOKERS.PASSER) ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={envoi}
                  onPress={() => utiliserJoker(JOKERS.PASSER)}
                  style={({ pressed }) => (pressed || envoi) && styles.attenue}>
                  <ThemedView type="backgroundElement" style={styles.joker}>
                    <ThemedText type="smallBold">Passer</ThemedText>
                  </ThemedView>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {(donnees.reponsesDisponibles ?? TOUS_LES_CHOIX).map((lettre) => (
            <Pressable
              key={lettre}
              accessibilityRole="button"
              disabled={envoi}
              onPress={() => repondre(lettre)}
              style={({ pressed }) => (pressed || envoi) && styles.attenue}>
              <ThemedView type="backgroundElement" style={styles.choix}>
                <ThemedText type="smallBold" style={styles.lettre}>
                  {lettre.toUpperCase()}
                </ThemedText>
                <ThemedText style={styles.texteChoix}>{question[`reponse_${lettre}`]}</ThemedText>
              </ThemedView>
            </Pressable>
          ))}
        </>
      ) : donnees.doitRecommencer ? (
        // ----- Score insuffisant pour le boss -----
        <>
          <ThemedText type="subtitle">Catégorie à recommencer</ThemedText>
          <ThemedText themeColor="textSecondary">
            Tu as {donnees.scoreAvantBoss} bonnes réponses sur {QUESTIONS_AVANT_BOSS}. Il en faut au moins{' '}
            {SEUIL_BOSS} pour affronter le boss. Tes réponses de cette catégorie seront effacées.
          </ThemedText>
          <Bouton titre="Recommencer la catégorie" onPress={recommencer} chargement={envoi} />
        </>
      ) : estVrai(donnees.progression.boss_vaincu) ? (
        // ----- Catégorie terminée -----
        <>
          <ThemedText type="subtitle" style={{ color: Accent.reussite }}>
            Boss vaincu
          </ThemedText>
          <ThemedText themeColor="textSecondary">
            Catégorie terminée avec un score de {donnees.progression.score} / 20.
          </ThemedText>
          <Bouton titre="Retour à la partie" onPress={() => router.back()} />
        </>
      ) : (
        <ThemedText themeColor="textSecondary">
          Aucune question disponible pour le moment.
        </ThemedText>
      )}
    </EcranDefilant>
  );
}

const styles = StyleSheet.create({
  carte: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  enonce: {
    fontSize: 22,
    lineHeight: 30,
  },
  choix: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  lettre: {
    width: 24,
    textAlign: 'center',
  },
  texteChoix: {
    flex: 1,
  },
  jokers: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  joker: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  attenue: {
    opacity: 0.6,
  },
});
