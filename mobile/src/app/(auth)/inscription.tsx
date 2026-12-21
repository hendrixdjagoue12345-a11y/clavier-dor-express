import { Link } from 'expo-router';
import { useState } from 'react';

import { Bouton } from '@/components/bouton';
import { ChampTexte } from '@/components/champ-texte';
import { FormulaireAuth } from '@/components/formulaire-auth';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/context/auth';

export default function Inscription() {
  const { inscrire } = useAuth();
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  const valider = async () => {
    // Mêmes règles que le serveur, pour répondre sans attendre le réseau
    if (nom.trim().length < 2) {
      setErreur('Le nom doit contenir au moins 2 caractères.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErreur('Adresse e-mail invalide.');
      return;
    }

    if (motDePasse.length < 8) {
      setErreur('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }

    setErreur(null);
    setChargement(true);

    try {
      await inscrire(nom, email, motDePasse);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Inscription impossible.');
      setChargement(false);
    }
  };

  return (
    <FormulaireAuth
      titre="Créer un compte"
      sousTitre="Rejoins le classement du Clavier d'Or."
      erreur={erreur}>
      <ChampTexte
        libelle="Nom"
        value={nom}
        onChangeText={setNom}
        autoComplete="name"
        textContentType="name"
      />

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
        libelle="Mot de passe (8 caractères minimum)"
        value={motDePasse}
        onChangeText={setMotDePasse}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={valider}
        returnKeyType="go"
      />

      <Bouton titre="Créer mon compte" onPress={valider} chargement={chargement} />

      <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
        Déjà inscrit ?{' '}
        <Link href="/connexion">
          <ThemedText type="linkPrimary">Se connecter</ThemedText>
        </Link>
      </ThemedText>
    </FormulaireAuth>
  );
}
