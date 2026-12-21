import { useFocusEffect, router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { EcranDefilant } from '@/components/ecran-defilant';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, Spacing } from '@/constants/theme';
import {
  api,
  type LigneClassement,
  type Partie,
  type Resume,
} from '@/lib/api';
import { formaterDate, libelleStatut } from '@/lib/format';
import { useTheme } from '@/hooks/use-theme';

type Vue = 'historique' | 'classement';

export default function Scores() {
  const theme = useTheme();
  const [vue, setVue] = useState<Vue>('historique');
  const [parties, setParties] = useState<Partie[]>([]);
  const [resume, setResume] = useState<Resume | null>(null);
  const [classement, setClassement] = useState<LigneClassement[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    setErreur(null);

    try {
      const [historique, meilleurs] = await Promise.all([
        api.historique(),
        api.classement(),
      ]);

      setParties(historique.parties);
      setResume(historique.resume);
      setClassement(meilleurs.classement);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Chargement impossible.');
    } finally {
      setChargement(false);
    }
  }, []);

  // Recharge à chaque fois qu'on revient sur l'onglet
  useFocusEffect(
    useCallback(() => {
      charger();
    }, [charger])
  );

  const actualiser = () => {
    setChargement(true);
    charger();
  };

  return (
    <EcranDefilant onActualiser={actualiser} actualisation={chargement && !!resume}>
      <ThemedText type="subtitle">Mes scores</ThemedText>

      {erreur ? (
        <ThemedText accessibilityRole="alert" style={{ color: Accent.erreur }}>
          {erreur}
        </ThemedText>
      ) : null}

      {resume ? (
        <View style={styles.statistiques}>
          <Statistique valeur={resume.nombreParties} libelle="parties" />
          <Statistique valeur={resume.partiesTerminees} libelle="terminées" />
          <Statistique valeur={resume.meilleurScore} libelle="meilleur score" />
          <Statistique valeur={resume.clavierDorObtenus} libelle="Clavier d'Or" />
        </View>
      ) : null}

      <View style={[styles.onglets, { backgroundColor: theme.backgroundElement }]}>
        <Onglet titre="Mon historique" actif={vue === 'historique'} onPress={() => setVue('historique')} />
        <Onglet titre="Classement" actif={vue === 'classement'} onPress={() => setVue('classement')} />
      </View>

      {chargement && !resume ? (
        <ThemedText themeColor="textSecondary">Chargement…</ThemedText>
      ) : vue === 'historique' ? (
        parties.length === 0 && !erreur ? (
          <ThemedText themeColor="textSecondary">Tu n'as pas encore joué de partie.</ThemedText>
        ) : (
          parties.map((partie) => (
            <Pressable
              key={partie.idPartie}
              accessibilityRole="button"
              onPress={() => router.push(`/partie/${partie.idPartie}`)}>
              <ThemedView type="backgroundElement" style={styles.carte}>
                <View style={styles.ligne}>
                  <ThemedText type="smallBold">
                    Partie du {formaterDate(partie.dateCreation)}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {libelleStatut(partie.statut)}
                  </ThemedText>
                </View>
                <View style={styles.ligne}>
                  <ThemedText>
                    {partie.scoreTotal} / {partie.scoreMaximum}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {partie.bossVaincus} boss vaincus{partie.clavierDor ? ' ' : ''}
                    {partie.clavierDor ? <ThemedText style={{ color: Accent.or }}>★</ThemedText> : null}
                  </ThemedText>
                </View>
              </ThemedView>
            </Pressable>
          ))
        )
      ) : classement.length === 0 && !erreur ? (
        <ThemedText themeColor="textSecondary">Aucune partie terminée pour le moment.</ThemedText>
      ) : (
        classement.map((ligne) => (
          <ThemedView key={ligne.rang} type="backgroundElement" style={styles.carte}>
            <View style={styles.ligne}>
              <ThemedText type="smallBold">
                #{ligne.rang} {ligne.nomJoueur}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {formaterDate(ligne.date)}
              </ThemedText>
            </View>
            <View style={styles.ligne}>
              <ThemedText>
                {ligne.scoreTotal} / {ligne.scoreMaximum}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {ligne.bossVaincus} boss vaincus{ligne.clavierDor ? ' ' : ''}
                {ligne.clavierDor ? <ThemedText style={{ color: Accent.or }}>★</ThemedText> : null}
              </ThemedText>
            </View>
          </ThemedView>
        ))
      )}
    </EcranDefilant>
  );
}

function Statistique({ valeur, libelle }: { valeur: number; libelle: string }) {
  return (
    <ThemedView type="backgroundElement" style={styles.statistique}>
      <ThemedText type="subtitle" style={styles.valeurStatistique}>
        {valeur}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.centre}>
        {libelle}
      </ThemedText>
    </ThemedView>
  );
}

function Onglet({ titre, actif, onPress }: { titre: string; actif: boolean; onPress: () => void }) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: actif }}
      onPress={onPress}
      style={[styles.onglet, actif && { backgroundColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold" themeColor={actif ? 'text' : 'textSecondary'}>
        {titre}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  statistiques: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  statistique: {
    flexGrow: 1,
    flexBasis: '45%',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  valeurStatistique: {
    fontSize: 28,
    lineHeight: 36,
  },
  centre: {
    textAlign: 'center',
  },
  onglets: {
    flexDirection: 'row',
    borderRadius: Spacing.three,
    padding: Spacing.one,
  },
  onglet: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two + Spacing.one,
  },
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
