import { API_URL } from '@/config';
import { effacerJetons, enregistrerJetons, type Jetons } from '@/lib/session';

// ---------- Types renvoyés par l'API ----------

export type Utilisateur = {
  id: number;
  nom: string;
  email: string;
  role: string;
};

export type Partie = {
  idPartie: number;
  statut: 'en_cours' | 'terminee';
  dateCreation: string | null;
  dateDebut: string | null;
  dateDerniereSauvegarde: string | null;
  scoreTotal: number;
  scoreMaximum: number;
  bossVaincus: number;
  clavierDor: boolean;
};

export type Resume = {
  nombreParties: number;
  partiesTerminees: number;
  meilleurScore: number;
  clavierDorObtenus: number;
};

export type LigneClassement = {
  rang: number;
  nomJoueur: string;
  scoreTotal: number;
  scoreMaximum: number;
  bossVaincus: number;
  clavierDor: boolean;
  date: string | null;
};

export type CategoriePartie = {
  idCategorie: number;
  nomCategorie: string;
  score: number;
  scoreMaximum: number;
  bossVaincu: boolean;
};

export type DetailPartie = {
  idPartie: number;
  statut: 'en_cours' | 'terminee';
  dateCreation: string | null;
  dateDerniereSauvegarde: string | null;
  scoreTotal: number;
  scoreMaximum: number;
  bossVaincus: number;
  clavierDor: boolean;
  categories: CategoriePartie[];
};

// ---------- Types du jeu ----------
// Ces objets viennent directement de la base : les noms des champs sont en snake_case

export type ProgressionCategorie = {
  id_progression: number;
  id_partie: number;
  id_categorie: number;
  nom_categorie?: string;
  score: number;
  boss_vaincu: number | boolean;
};

export type PartieJeu = {
  id_partie: number;
  statut: 'en_cours' | 'terminee';
  progressions: ProgressionCategorie[];
};

export type PartieEnCours = {
  id_partie: number;
  statut: 'en_cours' | 'terminee';
};

export type Question = {
  id_question: number;
  id_categorie: number;
  enonce: string;
  reponse_a: string;
  reponse_b: string;
  reponse_c: string;
  reponse_d: string;
};

export type ChoixReponse = 'a' | 'b' | 'c' | 'd';

export type Joker = {
  id_joker: number;
  nom: string;
  description: string | null;
  quantite_initiale: number;
  quantite_restante: number;
};

export type DonneesCategorie = {
  categorie: { id_categorie: number; nom: string };
  progression: ProgressionCategorie;
  questions: Question[];
  jokers: Joker[];
  scoreAvantBoss: number;
  doitRecommencer: boolean;
  accesBoss: boolean;
  prochaineQuestion: Question | null;
  // Seulement après un 50/50 : les deux réponses restantes
  reponsesDisponibles: ChoixReponse[] | null;
};

export type ResultatBoss = {
  correcte: boolean;
  bossVaincu: boolean;
  partieTerminee: boolean;
  clavierDor: boolean;
  message: string;
};

// ---------- Erreurs ----------

export class ErreurApi extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ErreurApi';
    this.status = status;
  }
}

// ---------- Jetons en mémoire ----------

const DELAI_MAX_MS = 10000;

let jetons: Jetons | null = null;
let renouvellementEnCours: Promise<boolean> | null = null;
let quandSessionExpiree: (() => void) | null = null;

export function definirJetons(nouveauxJetons: Jetons | null) {
  jetons = nouveauxJetons;
}

export function lireRefreshToken(): string | null {
  return jetons?.refreshToken ?? null;
}

// Appelé quand le renouvellement échoue : l'application renvoie vers la connexion
export function surSessionExpiree(action: (() => void) | null) {
  quandSessionExpiree = action;
}

// ---------- Requêtes ----------

type Options = {
    method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  // false pour les routes publiques (connexion, inscription...)
  authentifie?: boolean;
};

async function envoyer(chemin: string, options: Options): Promise<Response> {
  const controleur = new AbortController();
  const minuteur = setTimeout(() => controleur.abort(), DELAI_MAX_MS);

  const entetes: Record<string, string> = { Accept: 'application/json' };

  if (options.body !== undefined) {
    entetes['Content-Type'] = 'application/json';
  }

  if (options.authentifie !== false && jetons) {
    entetes.Authorization = `Bearer ${jetons.accessToken}`;
  }

  try {
    return await fetch(`${API_URL}${chemin}`, {
      method: options.method ?? 'GET',
      headers: entetes,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controleur.signal,
    });
  } catch {
    throw new ErreurApi(
      'Impossible de joindre le serveur. Vérifie que le backend est lancé et que le téléphone est sur le même Wi-Fi.',
      0
    );
  } finally {
    clearTimeout(minuteur);
  }
}

// Demander de nouveaux jetons avec le Refresh Token (une seule requête à la fois)
function renouveler(): Promise<boolean> {
  if (renouvellementEnCours) {
    return renouvellementEnCours;
  }

  renouvellementEnCours = (async () => {
    const refreshActuel = jetons?.refreshToken;

    if (!refreshActuel) {
      return false;
    }

    try {
      const reponse = await envoyer('/api/auth/renouveler', {
        method: 'POST',
        body: { refreshToken: refreshActuel },
        authentifie: false,
      });

      if (!reponse.ok) {
        return false;
      }

      const donnees = await reponse.json();

      // refreshToken peut être null : on garde alors le dernier reçu
      const nouveaux: Jetons = {
        accessToken: donnees.accessToken,
        refreshToken: donnees.refreshToken ?? jetons?.refreshToken ?? refreshActuel,
      };

      jetons = nouveaux;
      await enregistrerJetons(nouveaux);

      return true;
    } catch {
      return false;
    }
  })().finally(() => {
    renouvellementEnCours = null;
  });

  return renouvellementEnCours;
}

export async function requete<T>(chemin: string, options: Options = {}): Promise<T> {
  let reponse = await envoyer(chemin, options);

  // Access Token expiré : un renouvellement, puis on rejoue la requête
  if (reponse.status === 401 && options.authentifie !== false && jetons) {
    if (await renouveler()) {
      reponse = await envoyer(chemin, options);
    } else {
      jetons = null;
      await effacerJetons();
      quandSessionExpiree?.();
      throw new ErreurApi('Ta session a expiré. Reconnecte-toi.', 401);
    }
  }

  let donnees: any = null;

  try {
    donnees = await reponse.json();
  } catch {
    // Réponse sans JSON : on utilisera le message par défaut
  }

  if (!reponse.ok) {
    throw new ErreurApi(
      donnees?.message ?? 'Une erreur est survenue.',
      reponse.status
    );
  }

  return donnees as T;
}

// ---------- Routes de l'API ----------

export const api = {
  connexion: (email: string, motDePasse: string) =>
    requete<{ utilisateur: Utilisateur; accessToken: string; refreshToken: string }>(
      '/api/auth/connexion',
      { method: 'POST', body: { email, motDePasse }, authentifie: false }
    ),

  inscription: (nom: string, email: string, motDePasse: string) =>
    requete<{ utilisateur: Utilisateur }>('/api/auth/inscription', {
      method: 'POST',
      body: { nom, email, motDePasse },
      authentifie: false,
    }),

  deconnexion: (refreshToken: string) =>
    requete<{ succes: boolean }>('/api/auth/deconnexion', {
      method: 'POST',
      body: { refreshToken },
      authentifie: false,
    }),

  menu: () => requete<{ utilisateur: Utilisateur }>('/api/menu'),

  historique: () =>
    requete<{ parties: Partie[]; resume: Resume }>('/api/scores'),

  classement: () =>
    requete<{ classement: LigneClassement[] }>('/api/scores/meilleurs'),

  detailPartie: (id: number) =>
    requete<{ partie: DetailPartie }>(`/api/scores/parties/${id}`),

  // ----- Jeu -----

  partiesEnCours: () =>
    requete<{ parties: PartieEnCours[] }>('/api/jeu/parties/en-cours'),

  creerPartie: () =>
    requete<{ partie: { idPartie: number } }>('/api/jeu/parties', {
      method: 'POST',
    }),

  reprendrePartie: (idPartie: number) =>
    requete<{ partie: PartieJeu }>(`/api/jeu/parties/${idPartie}/reprise`),

  
  sauvegarderPartie: (idPartie: number) =>
    requete<{ succes: boolean }>(`/api/jeu/parties/${idPartie}`, { method: 'PATCH' }),

  terminerPartie: (idPartie: number) =>
    requete<{ succes: boolean }>(`/api/jeu/parties/${idPartie}/terminer`, { method: 'PATCH' }),

  
  categorie: (idPartie: number, idCategorie: number) =>
    requete<DonneesCategorie>(
      `/api/jeu/parties/${idPartie}/categories/${idCategorie}`
    ),

  repondre: (
    idPartie: number,
    idCategorie: number,
    idQuestion: number,
    reponse: ChoixReponse
  ) =>
    requete<{ correcte: boolean }>(
      `/api/jeu/parties/${idPartie}/categories/${idCategorie}/reponse`,
      { method: 'POST', body: { idQuestion, reponse } }
    ),

  activer5050: (idPartie: number, idCategorie: number, idQuestion: number) =>
    requete<{ reponsesDisponibles: ChoixReponse[]; quantiteRestante: number }>(
      `/api/jeu/parties/${idPartie}/categories/${idCategorie}/jokers/5050`,
      { method: 'POST', body: { idQuestion } }
    ),

  secondeChance: (idPartie: number, idCategorie: number, idQuestion: number) =>
    requete<{ succes: boolean }>(
      `/api/jeu/parties/${idPartie}/categories/${idCategorie}/jokers/seconde-chance`,
      { method: 'POST', body: { idQuestion } }
    ),

  passerQuestion: (idPartie: number, idCategorie: number, idQuestion: number) =>
    requete<{ succes: boolean }>(
      `/api/jeu/parties/${idPartie}/categories/${idCategorie}/jokers/passer`,
      { method: 'POST', body: { idQuestion } }
    ),

  repondreBoss: (
    idPartie: number,
    idCategorie: number,
    idQuestion: number,
    reponse: ChoixReponse
  ) =>
    requete<ResultatBoss>(
      `/api/jeu/parties/${idPartie}/categories/${idCategorie}/boss`,
      { method: 'POST', body: { idQuestion, reponse } }
    ),

  recommencerCategorie: (idPartie: number, idCategorie: number) =>
    requete<{ score: number; bossVaincu: boolean }>(
      `/api/jeu/parties/${idPartie}/categories/${idCategorie}/recommencer`,
      { method: 'POST' }
    ),
};
