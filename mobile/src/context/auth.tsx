import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  api,
  definirJetons,
  lireRefreshToken,
  surSessionExpiree,
  type Utilisateur,
} from '@/lib/api';
import { effacerJetons, enregistrerJetons, lireJetons } from '@/lib/session';

type Statut = 'chargement' | 'connecte' | 'deconnecte';

type AuthContexte = {
  statut: Statut;
  utilisateur: Utilisateur | null;
  connecter: (email: string, motDePasse: string) => Promise<void>;
  inscrire: (nom: string, email: string, motDePasse: string) => Promise<void>;
  deconnecter: () => Promise<void>;
};

const Contexte = createContext<AuthContexte | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [statut, setStatut] = useState<Statut>('chargement');
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null);

  const fermerSession = useCallback(() => {
    definirJetons(null);
    setUtilisateur(null);
    setStatut('deconnecte');
  }, []);

  // Au lancement : reprendre la session enregistrée, si elle est encore valide
  useEffect(() => {
    surSessionExpiree(fermerSession);

    let actif = true;

    (async () => {
      const jetons = await lireJetons();

      if (!jetons) {
        if (actif) setStatut('deconnecte');
        return;
      }

      definirJetons(jetons);

      try {
        // Renouvelle automatiquement l'Access Token s'il a expiré
        const { utilisateur: profil } = await api.menu();

        if (actif) {
          setUtilisateur(profil);
          setStatut('connecte');
        }
      } catch {
        // Session expirée (jetons déjà effacés) ou serveur injoignable :
        // dans ce dernier cas les jetons restent enregistrés pour le prochain lancement
        definirJetons(null);

        if (actif) {
          setUtilisateur(null);
          setStatut('deconnecte');
        }
      }
    })();

    return () => {
      actif = false;
      surSessionExpiree(null);
    };
  }, [fermerSession]);

  const connecter = useCallback(async (email: string, motDePasse: string) => {
    const reponse = await api.connexion(email.trim(), motDePasse);

    const jetons = {
      accessToken: reponse.accessToken,
      refreshToken: reponse.refreshToken,
    };

    definirJetons(jetons);
    await enregistrerJetons(jetons);

    setUtilisateur(reponse.utilisateur);
    setStatut('connecte');
  }, []);

  const inscrire = useCallback(
    async (nom: string, email: string, motDePasse: string) => {
      await api.inscription(nom.trim(), email.trim(), motDePasse);
      await connecter(email, motDePasse);
    },
    [connecter]
  );

  const deconnecter = useCallback(async () => {
    const refreshToken = lireRefreshToken();

    // On déconnecte l'appareil même si le serveur ne répond pas
    if (refreshToken) {
      try {
        await api.deconnexion(refreshToken);
      } catch {
        // Le Refresh Token expirera de lui-même
      }
    }

    await effacerJetons();
    fermerSession();
  }, [fermerSession]);

  const valeur = useMemo(
    () => ({ statut, utilisateur, connecter, inscrire, deconnecter }),
    [statut, utilisateur, connecter, inscrire, deconnecter]
  );

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export function useAuth(): AuthContexte {
  const contexte = useContext(Contexte);

  if (!contexte) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider.');
  }

  return contexte;
}
