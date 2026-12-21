import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { EcranDefilant } from '@/components/ecran-defilant';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, Spacing } from '@/constants/theme';
import { api, type DetailPartie } from '@/lib/api';
import { formaterDate, libelleStatut } from '@/lib/format';

export default function DetailPartieEcran() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [partie, setPartie] = useState<DetailPartie | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    let actif = true;
    const idPartie = Number(id);

    if (!Number.isInteger(idPartie)) {
      setErreur('Partie introuvable.');
      return;
    }

    api
      .detailPartie(idPartie)
      .then(({ partie: detail }) => actif && setPartie(detail))
      .catch((e) => actif && setErreur(e instanceof Error ? e.message : 'Chargement impossible.'));

    return () => {
      actif = false;
    };
  }, [id]);

  return (
    <EcranDefilant avecOnglets={false}>
      {erreur ? (
        <ThemedText accessibilityRole="alert" style={{ color: Accent.erreur }}>
          {erreur}
        </ThemedText>
      ) : !partie ? (
        <ThemedText themeColor="textSecondary">Chargement…</ThemedText>
      ) : (
        <>
          <ThemedText type="subtitle">
            {partie.scoreTotal} / {partie.scoreMaximum}
            {partie.clavierDor ? <ThemedText type="subtitle" style={{ color: Accent.or }}> ★</ThemedText> : null}
          </ThemedText>

          <ThemedText themeColor="textSecondary">
            {libelleStatut(partie.statut)} · commencée le {formaterDate(partie.dateCreation)} · {partie.bossVaincus} boss vaincus
          </ThemedText>

          {partie.categories.map((categorie) => (
            <ThemedView key={categorie.idCategorie} type="backgroundElement" style={styles.carte}>
              <View style={styles.ligne}>
                <ThemedText type="smallBold">{categorie.nomCategorie}</ThemedText>
                <ThemedText>
                  {categorie.score} / {categorie.scoreMaximum}
                </ThemedText>
              </View>
              <ThemedText
                type="small"
                style={{ color: categorie.bossVaincu ? Accent.reussite : undefined }}
                themeColor={categorie.bossVaincu ? undefined : 'textSecondary'}>
                {categorie.bossVaincu ? 'Boss vaincu' : 'Boss non vaincu'}
              </ThemedText>
            </ThemedView>
          ))}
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
