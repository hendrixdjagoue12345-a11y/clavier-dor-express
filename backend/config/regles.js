// Règles du jeu et durées d'authentification : un seul endroit à modifier.
// Les services importent ces constantes au lieu d'écrire les valeurs en dur.

const QUESTIONS_PAR_CATEGORIE = 20;

module.exports = {
  // Structure du quiz
  NB_CATEGORIES: 5,
  QUESTIONS_PAR_CATEGORIE,
  NB_QUESTIONS_AVANT_BOSS: QUESTIONS_PAR_CATEGORIE - 1, // 19 questions classiques
  INDEX_BOSS: QUESTIONS_PAR_CATEGORIE - 1,              // le boss est la 20e question (index 19)
  SEUIL_BOSS: 15,                                       // bonnes réponses requises pour affronter le boss

  // Noms des jokers : ils doivent correspondre à la colonne joker.nom en base
  JOKERS: {
    CINQUANTE_CINQUANTE: '50/50',
    PASSER: 'Passer',
    SECONDE_CHANCE: 'Seconde chance',
  },

  // Rôle attribué à l'inscription : il doit correspondre à role.libelle en base
  ROLES: {
    JOUEUR: 'Joueur',
  },

  // Durées de vie des tokens, en secondes
  DUREE_ACCESS_TOKEN_SECONDES: 30 * 60,
  DUREE_REFRESH_TOKEN_SECONDES: 60 * 60,

  // Si deux requêtes simultanées utilisent le même Refresh Token, la seconde
  // est tolérée pendant ce délai (en secondes) au lieu de déconnecter le joueur
  DELAI_TOLERANCE_REFRESH_SECONDES: 10,
};
