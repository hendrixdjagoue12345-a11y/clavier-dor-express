
const pool = require('../config/db');

const partieModel = require('../models/partieModel');
const questionModel = require('../models/questionModel');
const reponseModel = require('../models/reponseModel');
const progressionModel = require('../models/progressionModel');
const progressionJokerModel = require('../models/progressionJokerModel');
const jokerModel = require('../models/jokerModel');

const scoreService = require('./scoreService');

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
      throw new Error('Partie inaccessible ou terminée.');
    }

    const progression =
      await progressionModel.trouverParPartieEtCategorie(
        idPartie,
        idCategorie,
        connexion
      );

    if (!progression) {
      throw new Error('Progression introuvable.');
    }

    const question = await questionModel.trouverParId(idQuestion);

    if (
      !question ||
      Number(question.id_categorie) !== Number(idCategorie)
    ) {
      throw new Error('Question introuvable.');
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
      throw new Error('Question déjà répondue.');
    }

    const choix = String(reponse).toLowerCase();

    if (!['a', 'b', 'c', 'd'].includes(choix)) {
      throw new Error('Réponse invalide.');
    }

    if (
      joker5050EnAttente &&
      ![
        await questionModel.trouverBonneReponse(idQuestion, connexion),
        existante.reponse_50_50,
      ].includes(choix)
    ) {
      throw new Error('Réponse non autorisée après le 50/50.');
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
    await connexion.commit();

    await scoreService.actualiserScoreCategorie(
      idPartie,
      idCategorie
    );

    return { correcte };
  } catch (erreur) {
    await connexion.rollback();
    throw erreur;
  } finally {
    connexion.release();
  }
};

// Utiliser Seconde chance
const utiliserSecondeChance = async ({
  idPartie,
  idCategorie,
  idQuestion,
  idUtilisateur,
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
      throw new Error('Partie inaccessible ou terminée.');
    }

    const progression =
      await progressionModel.trouverParPartieEtCategorie(
        idPartie,
        idCategorie,
        connexion
      );

    const reponse = await reponseModel.trouverParPartieEtQuestion(
      idPartie,
      idQuestion,
      connexion
    );

    const joker = (await jokerModel.trouverTous()).find(
      (element) => element.nom === 'Seconde chance'
    );

    if (
      !progression ||
      !reponse ||
      Number(reponse.est_correcte) === 1 ||
      reponse.reponse_donnee === null ||
      Number(reponse.seconde_chance_en_attente) === 1 ||
      reponse.id_joker_utilise !== null ||
      !joker
    ) {
      throw new Error('Seconde chance indisponible.');
    }

    const consomme = await progressionJokerModel.consommer(
      progression.id_progression,
      joker.id_joker,
      connexion
    );

    if (!consomme) {
      throw new Error('Joker indisponible.');
    }

    await reponseModel.modifier(
      idPartie,
      idQuestion,
      reponse.reponse_donnee,
      false,
      joker.id_joker,
      true,
      null,
      connexion
    );

    await connexion.commit();

    return { succes: true };
  } catch (erreur) {
    await connexion.rollback();
    throw erreur;
  } finally {
    connexion.release();
  }
};

// Passer une question
const passerQuestion = async ({
  idPartie,
  idCategorie,
  idQuestion,
  idUtilisateur,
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
      throw new Error('Partie inaccessible ou terminée.');
    }

    const progression =
      await progressionModel.trouverParPartieEtCategorie(
        idPartie,
        idCategorie,
        connexion
      );

    const questions = await questionModel.trouverParCategorie(
      idCategorie,
      connexion
    );

    const index = questions.findIndex(
      (question) => Number(question.id_question) === Number(idQuestion)
    );

    if (!progression || index < 0 || index === 19) {
      throw new Error('Impossible de passer cette question.');
    }

    if (
      await reponseModel.trouverParPartieEtQuestion(
        idPartie,
        idQuestion,
        connexion
      )
    ) {
      throw new Error('Question déjà traitée.');
    }

    const joker = (await jokerModel.trouverTous()).find(
      (element) => element.nom === 'Passer'
    );

    if (!joker) {
      throw new Error('Joker Passer introuvable.');
    }

    const consomme = await progressionJokerModel.consommer(
      progression.id_progression,
      joker.id_joker,
      connexion
    );

    if (!consomme) {
      throw new Error('Joker Passer indisponible.');
    }

    await reponseModel.creer(
      idPartie,
      idQuestion,
      null,
      false,
      joker.id_joker,
      false,
      null,
      connexion
    );

    await partieModel.demarrer(idPartie, connexion);
    await connexion.commit();

    return { succes: true };
  } catch (erreur) {
    await connexion.rollback();
    throw erreur;
  } finally {
    connexion.release();
  }
};

// Répondre au boss

const repondreBoss = async ({
  idPartie,
  idCategorie,
  idQuestion,
  idUtilisateur,
  reponse,
}) => {
  const connexion = await pool.getConnection();

  try {
    await connexion.beginTransaction();

    // Vérifier la partie et son propriétaire
    const partie = await partieModel.verrouillerParId(
      idPartie,
      connexion
    );

    if (
      !partie ||
      Number(partie.id_utilisateur) !== Number(idUtilisateur) ||
      partie.statut !== 'en_cours'
    ) {
      throw new Error('Partie inaccessible ou terminée.');
    }

    // Vérifier la progression de la catégorie
    const progression =
      await progressionModel.trouverParPartieEtCategorie(
        idPartie,
        idCategorie,
        connexion
      );

    if (!progression) {
      throw new Error('Progression introuvable.');
    }

    // Vérifier que la question est bien le boss
    const questions = await questionModel.trouverParCategorie(
      idCategorie,
      connexion
    );

    if (
      questions.length !== 20 ||
      Number(questions[19].id_question) !== Number(idQuestion)
    ) {
      throw new Error('Question du boss invalide.');
    }

    // Vérifier que le boss n'a pas déjà été vaincu ou tenté
    if (Number(progression.boss_vaincu) === 1) {
      throw new Error('Ce boss a déjà été vaincu.');
    }

    const reponseExistante =
      await reponseModel.trouverParPartieEtQuestion(
        idPartie,
        idQuestion,
        connexion
      );

    if (reponseExistante) {
      throw new Error('Ce boss a déjà été tenté.');
    }

    // Vérifier que le joueur a obtenu au moins 15 points
    const acces = await scoreService.verifierAccesBoss(
      idPartie,
      idCategorie
    );

    if (!acces) {
      throw new Error('Vous ne remplissez pas les conditions pour affronter le boss.');
    }

    // Vérifier et enregistrer la réponse
    const choix = String(reponse).toLowerCase();

    if (!['a', 'b', 'c', 'd'].includes(choix)) {
      throw new Error('Réponse invalide.');
    }

    const correcte = await questionModel.verifierReponse(
      idQuestion,
      choix,
      connexion
    );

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

    // Enregistrer définitivement le résultat du boss
    await progressionModel.modifierBossVaincu(
      progression.id_progression,
      correcte,
      connexion
    );

    await partieModel.demarrer(idPartie, connexion);

    await connexion.commit();

    // Actualiser le score après validation de la transaction
    await scoreService.actualiserScoreCategorie(
      idPartie,
      idCategorie
    );

    return {
      correcte,
      bossVaincu: correcte,
      message: correcte
        ? 'Félicitations ! Vous avez vaincu le boss.'
        : 'Le boss vous a vaincu. Vous pouvez continuer les autres catégories.',
    };
  } catch (erreur) {
    await connexion.rollback();
    throw erreur;
  } finally {
    connexion.release();
  }
};


module.exports = {
  enregistrerReponse,
  utiliserSecondeChance,
  passerQuestion,
  repondreBoss,
};
