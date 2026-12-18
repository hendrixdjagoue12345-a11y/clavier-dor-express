
const pool = require('../config/db');

const partieModel = require('../models/partieModel');
const questionModel = require('../models/questionModel');
const reponseModel = require('../models/reponseModel');
const progressionModel = require('../models/progressionModel');
const reponseValidationService = require('./reponseValidationService');

const scoreService = require('./scoreService');
const { erreurMetier } = require('../utils/erreurs');

// Enregistrer une réponse
const enregistrerReponse = async ({
  idPartie,
  idCategorie,
  idQuestion,
  idUtilisateur,
  reponse,
}) => {
  const connexion = await pool.getConnection();

  try {
    await connexion.beginTransaction();

    const partie = await partieModel.verrouillerParId(
      idPartie,
      connexion
    );

    if (
      !partie ||
      Number(partie.id_utilisateur) !== Number(idUtilisateur) ||
      partie.statut !== 'en_cours'
    ) {
      throw erreurMetier('Partie inaccessible ou terminée.', 404);
    }

    const progression =
      await progressionModel.trouverParPartieEtCategorie(
        idPartie,
        idCategorie,
        connexion
      );

    if (!progression) {
      throw erreurMetier('Progression introuvable.', 404);
    }

    const verification =
        await reponseValidationService.verifierOrdreQuestion(
            idPartie,
            idCategorie,
            idQuestion,
            connexion
        );

        if (verification.estBoss) {
            throw erreurMetier('Cette question doit être traitée comme un boss.', 400);
        }

    const existante =
      await reponseModel.trouverParPartieEtQuestion(
        idPartie,
        idQuestion,
        connexion
      );

    const joker5050EnAttente =
      existante?.reponse_donnee === null &&
      existante?.reponse_50_50 !== null;

    const secondeChanceEnAttente =
      Number(existante?.seconde_chance_en_attente) === 1;

    if (existante && !joker5050EnAttente && !secondeChanceEnAttente) {
      throw erreurMetier('Question déjà répondue.', 400);
    }

    const choix = String(reponse).toLowerCase();

    if (!['a', 'b', 'c', 'd'].includes(choix)) {
      throw erreurMetier('Réponse invalide.', 400);
    }

    if (
      joker5050EnAttente &&
      ![
        await questionModel.trouverBonneReponse(idQuestion, connexion),
        existante.reponse_50_50,
      ].includes(choix)
    ) {
      throw erreurMetier('Réponse non autorisée après le 50/50.', 400);
    }

    const correcte = await questionModel.verifierReponse(
      idQuestion,
      choix,
      connexion
    );

    if (existante) {
      await reponseModel.modifier(
        idPartie,
        idQuestion,
        choix,
        correcte,
        existante.id_joker_utilise,
        false,
        existante.reponse_50_50,
        connexion
      );
    } else {
      await reponseModel.creer(
        idPartie,
        idQuestion,
        choix,
        correcte,
        null,
        false,
        null,
        connexion
      );
    }

    await partieModel.demarrer(idPartie, connexion);

    // Calculer et enregistrer le score dans la même transaction (même connexion)
    await scoreService.actualiserScoreCategorie(
      idPartie,
      idCategorie,
      connexion
    );

    await connexion.commit();

    return { correcte };
  } catch (erreur) {
    await connexion.rollback();
    throw erreur;
  } finally {
    connexion.release();
  }
};


module.exports = {
  enregistrerReponse,
};
