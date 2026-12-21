import { Link } from 'expo-router';
import { useState } from 'react';

import { Bouton } from '@/components/bouton';
import { ChampTexte } from '@/components/champ-texte';
import { FormulaireAuth } from '@/components/formulaire-auth';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/context/auth';

export default function Connexion() {
  const { connecter } = useAuth();
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  const valider = async () => {
    if (!email.trim() || !motDePasse) {
      setErreur('Tous les champs sont obligatoires.');
      return;
    }

    setErreur(null);
    setChargement(true);

    try {
      await connecter(email, motDePasse);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Connexion impossible.');
      setChargement(false);
    }
  };

  return (
    <FormulaireAuth
      titre="Clavier d'Or"
      sousTitre="Connecte-toi pour retrouver tes scores."
      erreur={erreur}>
      <ChampTexte
        libelle="Adresse e-mail"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        textContentType="emailAddress"
      />

      <ChampTexte
        libelle="Mot de passe"
        value={motDePasse}
        onChangeText={setMotDePasse}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={valider}
        returnKeyType="go"
      />

      <Bouton titre="Se connecter" onPress={valider} chargement={chargement} />

      <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
        Pas encore de compte ?{' '}
        <Link href="/inscription">
          <ThemedText type="linkPrimary">Créer un compte</ThemedText>
        </Link>
      </ThemedText>
    </FormulaireAuth>
  );
}
