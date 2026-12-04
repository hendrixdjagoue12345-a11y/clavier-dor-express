

const pool = require('../config/db');

const partieModel = require('../models/partieModel');
const categorieModel = require('../models/categorieModel');
const progressionModel = require('../models/progressionModel');
const progressionJokerModel = require('../models/progressionJokerModel');
const progressionService = require('./progressionService');
const utilisateurModel = require('../models/utilisateurModel');
const { erreurMetier } = require('../utils/erreurs');
const { NB_CATEGORIES } = require('../config/regles');


// Créer une nouvelle partie avec ses progressions et ses jokers

const creerPartie = async (idUtilisateur) => {
  const categories = await categorieModel.trouverToutes();

  if (categories.length !== NB_CATEGORIES) {
    throw new Error(
      'Impossible de créer la partie : les cinq catégories sont requises.'
    );
  }

  const connexion = await pool.getConnection();
  let transactionDemarree = false;

  try {
    await connexion.beginTransaction();
    transactionDemarree = true;

    // Verrouiller le joueur pendant la transaction
    const utilisateur = await utilisateurModel.verrouillerParId(
      idUtilisateur,
      connexion
    );

    if (!utilisateur) {
      throw erreurMetier('Utilisateur introuvable.', 404);
    }

    // Vérifier si une partie est déjà en cours
    const partiesEnCours =
      await partieModel.trouverEnCoursParUtilisateur(
        idUtilisateur,
        connexion
      );

    if (partiesEnCours.length > 0) {
      throw erreurMetier('Tu possèdes déjà une partie en cours. Reprends-la avant d’en créer une nouvelle.', 409);
    }

    // Créer la nouvelle partie
    const idPartie = await partieModel.creer(
      idUtilisateur,
      connexion
    );

    const progressions = [];

    for (const categorie of categories) {
      const idProgression = await progressionModel.creer(
        idPartie,
        categorie.id_categorie,
        connexion
      );

      await progressionJokerModel.initialiser(
        idProgression,
        connexion
      );

      progressions.push({
        idProgression,
        idCategorie: categorie.id_categorie,
        nomCategorie: categorie.nom,
        score: 0,
        bossVaincu: false,
      });
    }

    await connexion.commit();
    transactionDemarree = false;

    return {
      idPartie,
      idUtilisateur,
      statut: 'en_cours',
      progressions,
    };
  } catch (erreur) {
    if (transactionDemarree) {
      await connexion.rollback();
    }

    throw erreur;
  } finally {
    connexion.release();
  }
};

// Récupérer toutes les parties d'un utilisateur
const trouverPartiesUtilisateur = async (idUtilisateur) => {
  return await partieModel.trouverParUtilisateur(idUtilisateur);
};

// Récupérer les parties en cours d'un utilisateur
const trouverPartiesEnCours = async (idUtilisateur) => {
  return await partieModel.trouverEnCoursParUtilisateur(idUtilisateur);
};

// Récupérer une partie appartenant à un utilisateur
const trouverPartieUtilisateur = async (idPartie, idUtilisateur) => {
  const partie = await partieModel.trouverParId(idPartie);

  if (
    !partie ||
    Number(partie.id_utilisateur) !== Number(idUtilisateur)
  ) {
    throw erreurMetier('Partie introuvable.', 404);
  }

  const progressions = await progressionModel.trouverParPartie(idPartie);

  return {
    ...partie,
    progressions,
  };
};

// Reprendre une partie en cours
const reprendrePartie = async (idPartie, idUtilisateur) => {
  const partie = await trouverPartieUtilisateur(idPartie, idUtilisateur);

  if (partie.statut !== 'en_cours') {
    throw erreurMetier('Cette partie est déjà terminée.', 400);
  }

  return partie;
};

// Récupérer les données d'une catégorie dans une partie
const trouverCategoriePartie = async (
  idPartie,
  idCategorie,
  idUtilisateur
) => {
  const partie = await reprendrePartie(idPartie, idUtilisateur);

  const donneesCategorie =
    await progressionService.trouverCategoriePartie(
      idPartie,
      idCategorie
    );

  return {
    partie,
    ...donneesCategorie,
  };
};

// Sauvegarder une partie en cours
const sauvegarderPartie = async (idPartie, idUtilisateur) => {
  const partie = await trouverPartieUtilisateur(idPartie, idUtilisateur);

  if (partie.statut !== 'en_cours') {
    throw erreurMetier('Impossible de sauvegarder une partie terminée.', 400);
  }

  await partieModel.sauvegarder(idPartie);

  return partie;
};

// Recommencer une catégorie (réservé au propriétaire d'une partie en cours)
// Les réponses et le score de la catégorie sont effacés, les jokers consommés restent consommés
const recommencerCategorie = async (idPartie, idCategorie, idUtilisateur) => {
  await reprendrePartie(idPartie, idUtilisateur);

  return await progressionService.recommencerCategorie(
    idPartie,
    idCategorie
  );
};

// Terminer une partie
const terminerPartie = async (idPartie, idUtilisateur) => {
  const partie = await trouverPartieUtilisateur(idPartie, idUtilisateur);

  if (partie.statut !== 'en_cours') {
    throw erreurMetier('Cette partie est déjà terminée.', 400);
  }

  await partieModel.terminer(idPartie);

  return {
    idPartie,
    statut: 'terminee',
  };
};

module.exports = {
  creerPartie,
  trouverPartiesUtilisateur,
  trouverPartiesEnCours,
  trouverPartieUtilisateur,
  reprendrePartie,
  trouverCategoriePartie,
  sauvegarderPartie,
  recommencerCategorie,
  terminerPartie,
};
