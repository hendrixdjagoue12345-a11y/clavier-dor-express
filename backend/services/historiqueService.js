// Scores et historique : lecture et calcul à partir des parties enregistrées

const partieModel = require('../models/partieModel');
const jeuService = require('./jeuService');
const {
  NB_CATEGORIES,
  QUESTIONS_PAR_CATEGORIE,
} = require('../config/regles');

// Score maximum d'une partie : toutes les questions de toutes les catégories
const SCORE_MAXIMUM = NB_CATEGORIES * QUESTIONS_PAR_CATEGORIE;

// Mettre en forme une ligne de partie renvoyée par la base
const formaterPartie = (ligne) => {
  const bossVaincus = Number(ligne.boss_vaincus);

  return {
    idPartie: ligne.id_partie,
    statut: ligne.statut,
    dateCreation: ligne.date_creation,
    dateDebut: ligne.date_debut,
    dateDerniereSauvegarde: ligne.date_derniere_sauvegarde,
    scoreTotal: Number(ligne.score_total),
    scoreMaximum: SCORE_MAXIMUM,
    bossVaincus,
    // Le Clavier d'Or récompense une partie terminée avec les cinq boss vaincus
    clavierDor: ligne.statut === 'terminee' && bossVaincus === NB_CATEGORIES,
  };
};

// Historique des parties d'un joueur, avec un résumé
const trouverHistorique = async (idUtilisateur) => {
  const lignes = await partieModel.trouverHistoriqueParUtilisateur(
    idUtilisateur
  );

  const parties = lignes.map(formaterPartie);

  const resume = {
    nombreParties: parties.length,
    partiesTerminees: parties.filter((p) => p.statut === 'terminee').length,
    meilleurScore: parties.reduce(
      (max, partie) => Math.max(max, partie.scoreTotal),
      0
    ),
    clavierDorObtenus: parties.filter((p) => p.clavierDor).length,
  };

  return { parties, resume };
};

// Détail d'une partie : score par catégorie
const trouverDetailPartie = async (idPartie, idUtilisateur) => {
  // Vérifie aussi que la partie appartient bien au joueur
  const partie = await jeuService.trouverPartieUtilisateur(
    idPartie,
    idUtilisateur
  );

  const categories = partie.progressions.map((progression) => ({
    idCategorie: progression.id_categorie,
    nomCategorie: progression.nom_categorie,
    score: Number(progression.score),
    scoreMaximum: QUESTIONS_PAR_CATEGORIE,
    bossVaincu: Number(progression.boss_vaincu) === 1,
  }));

  const scoreTotal = categories.reduce((somme, c) => somme + c.score, 0);
  const bossVaincus = categories.filter((c) => c.bossVaincu).length;

  return {
    idPartie: partie.id_partie,
    statut: partie.statut,
    dateCreation: partie.date_creation,
    dateDerniereSauvegarde: partie.date_derniere_sauvegarde,
    scoreTotal,
    scoreMaximum: SCORE_MAXIMUM,
    bossVaincus,
    clavierDor: partie.statut === 'terminee' && bossVaincus === NB_CATEGORIES,
    categories,
  };
};

// Classement des meilleures parties terminées
const trouverMeilleursScores = async (limite = 10) => {
  const lignes = await partieModel.trouverMeilleuresParties(limite);

  return lignes.map((ligne, index) => ({
    rang: index + 1,
    nomJoueur: ligne.nom_joueur,
    scoreTotal: Number(ligne.score_total),
    scoreMaximum: SCORE_MAXIMUM,
    bossVaincus: Number(ligne.boss_vaincus),
    clavierDor: Number(ligne.boss_vaincus) === NB_CATEGORIES,
    date: ligne.date_derniere_sauvegarde,
  }));
};

module.exports = {
  SCORE_MAXIMUM,
  trouverHistorique,
  trouverDetailPartie,
  trouverMeilleursScores,
};
