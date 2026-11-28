
const pool = require('../config/db');

const progressionModel = require('../models/progressionModel');
const progressionJokerModel = require('../models/progressionJokerModel');
const jokerModel = require('../models/jokerModel');

// Récupérer les jokers disponibles pour une catégorie
const trouverJokersCategorie = async (idPartie, idCategorie) => {
  const progression = await progressionModel.trouverParPartieEtCategorie(
    idPartie,
    idCategorie
  );

  if (!progression) {
    const erreur = new Error('Progression de catégorie introuvable.');
    erreur.status = 404;
    throw erreur;
  }

  return await progressionJokerModel.trouverParProgression(
    progression.id_progression
  );
};

// Consommer un joker dans une catégorie
const consommerJoker = async (idPartie, idCategorie, idJoker) => {
  const progression = await progressionModel.trouverParPartieEtCategorie(
    idPartie,
    idCategorie
  );

  if (!progression) {
    const erreur = new Error('Progression de catégorie introuvable.');
    erreur.status = 404;
    throw erreur;
  }

  const joker = await jokerModel.trouverParId(idJoker);

  if (!joker) {
    const erreur = new Error('Joker introuvable.');
    erreur.status = 404;
    throw erreur;
  }

  const jokerProgression =
    await progressionJokerModel.trouverParProgressionEtJoker(
      progression.id_progression,
      idJoker
    );

  if (!jokerProgression) {
    const erreur = new Error(
      'Ce joker ne fait pas partie de cette progression.'
    );
    erreur.status = 400;
    throw erreur;
  }

  if (Number(jokerProgression.quantite_restante) <= 0) {
    const erreur = new Error('Ce joker a déjà été utilisé.');
    erreur.status = 400;
    throw erreur;
  }

  const connexion = await pool.getConnection();
  let transactionDemarree = false;

  try {
    await connexion.beginTransaction();
    transactionDemarree = true;

    const consomme = await progressionJokerModel.consommer(
      progression.id_progression,
      idJoker,
      connexion
    );

    if (!consomme) {
      const erreur = new Error('Impossible de consommer ce joker.');
      erreur.status = 400;
      throw erreur;
    }

    await connexion.commit();
    transactionDemarree = false;

    return {
      idJoker: joker.id_joker,
      nom: joker.nom,
      description: joker.description,
      quantiteRestante: Number(jokerProgression.quantite_restante) - 1,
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

module.exports = {
  trouverJokersCategorie,
  consommerJoker,
};
