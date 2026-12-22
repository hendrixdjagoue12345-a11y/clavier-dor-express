// Règles du jeu (les mêmes que backend/config/regles.js)

export const NB_CATEGORIES = 5;
export const QUESTIONS_AVANT_BOSS = 19;
export const SCORE_MAX_CATEGORIE = 20; // 19 questions + le boss
export const SEUIL_BOSS = 15; // bonnes réponses nécessaires pour affronter le boss

// Noms des jokers en base (les mêmes que backend/config/regles.js)
export const JOKERS = {
  CINQUANTE_CINQUANTE: '50/50',
  PASSER: 'Passer',
  SECONDE_CHANCE: 'Seconde chance',
} as const;

export function estVrai(valeur: number | boolean): boolean {
  return Number(valeur) === 1;
}
