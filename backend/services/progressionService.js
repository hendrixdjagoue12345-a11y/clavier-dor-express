
const pool = require('../config/db');

const progressionModel = require('../models/progressionModel');
const questionModel = require('../models/questionModel');
const reponseModel = require('../models/reponseModel');
const progressionJokerModel = require('../models/progressionJokerModel');
const categorieModel = require('../models/categorieModel');
const scoreService = require('./scoreService');
const { erreurMetier } = require('../utils/erreurs');
const { QUESTIONS_PAR_CATEGORIE, NB_QUESTIONS_AVANT_BOSS, INDEX_BOSS, JOKERS } = require('../config/regles');

// Récupérer la progression d'une catégorie dans une partie
const trouverProgressionCategorie = async (idPartie, idCategorie) => {
  const progression = await progressionModel.trouverParPartieEtCategorie(
    idPartie,
    idCategorie
  );

  if (!progression) {
    throw erreurMetier('Progression de catégorie introuvable.', 404);
  }

  return progression;
};

// Récupérer les données nécessaires pour une catégorie
const trouverDonneesCategorie = async (idPartie, idCategorie) => {
  const progression = await trouverProgressionCategorie(
    idPartie,
    idCategorie
  );

  const questions = await questionModel.trouverParCategorie(idCategorie);

  if (questions.length !== QUESTIONS_PAR_CATEGORIE) {
    throw new Error(
      `Cette catégorie doit contenir exactement ${QUESTIONS_PAR_CATEGORIE} questions.`
    );
  }

  const reponses = await reponseModel.trouverParPartie(idPartie);

  const reponsesCategorie = reponses.filter((reponse) =>
    questions.some(
      (question) =>
        Number(question.id_question) === Number(reponse.id_question)
    )
  );

  const jokers = await progressionJokerModel.trouverParProgression(
    progression.id_progression
  );

  return {
    progression,
    questions,
    reponses: reponsesCategorie,
    jokers,
  };
};

// Récupérer toutes les données d'une catégorie dans une partie

const trouverCategoriePartie = async (idPartie, idCategorie) => {
  const donnees = await trouverDonneesCategorie(
    idPartie,
    idCategorie
  );

  // Récupérer la catégorie correspondante
  const categories = await categorieModel.trouverToutes();

  const categorie = categories.find(
    (element) =>
      Number(element.id_categorie) === Number(idCategorie)
  );

  if (!categorie) {
    throw erreurMetier('Catégorie introuvable.', 404);
  }

  // Identifier les 19 premières questions
  const questionsAvantBoss = donnees.questions.slice(0, NB_QUESTIONS_AVANT_BOSS);

  // Vérifier si une Seconde chance est en attente
  const secondeChanceEnAttente = donnees.reponses.some(
    (reponse) => Number(reponse.seconde_chance_en_attente) === 1
  );

  // Identifier les réponses définitivement enregistrées
  const reponsesTerminees = donnees.reponses.filter((reponse) => {
    const secondeChanceEnAttente =
    Number(reponse.seconde_chance_en_attente) === 1;

  const reponse5050EnAttente =
    reponse.reponse_donnee === null &&
    reponse.reponse_50_50 !== null;

  const passerUtilise = reponse.nom_joker === JOKERS.PASSER;

  return (
    !secondeChanceEnAttente &&
    (!reponse5050EnAttente || passerUtilise) &&
    (reponse.reponse_donnee !== null || passerUtilise)
  );

 });

  // Vérifier si les 19 questions sont terminées
  const questionsAvantBossTerminees = questionsAvantBoss.every(
    (question) =>
      reponsesTerminees.some(
        (reponse) =>
          Number(reponse.id_question) === Number(question.id_question)
      )
  );

  // Vérifier si la catégorie doit être recommencée
  const doitRecommencer =
    !secondeChanceEnAttente &&
    await scoreService.verifierRecommencementCategorie(
      idPartie,
      idCategorie
    );

  // Vérifier si le joueur peut accéder au boss
  const accesBoss =
    !secondeChanceEnAttente &&
    await scoreService.verifierAccesBoss(
      idPartie,
      idCategorie
    );

  // Calculer le score des 19 premières questions
  const scoreAvantBoss = reponsesTerminees.filter((reponse) => {
    const questionAvantBoss = questionsAvantBoss.some(
      (question) =>
        Number(question.id_question) === Number(reponse.id_question)
    );

    return questionAvantBoss && Number(reponse.est_correcte) === 1;
  }).length;

  // Déterminer la prochaine question
  let prochaineQuestion = null;

  if (!doitRecommencer && !questionsAvantBossTerminees) {
    prochaineQuestion = questionsAvantBoss.find((question) => {
        const reponse = donnees.reponses.find(
            (element) =>
            Number(element.id_question) === Number(question.id_question)
        );

      return (
            !reponse ||
            Number(reponse.seconde_chance_en_attente) === 1 ||
            (
                reponse.reponse_donnee === null &&
                reponse.reponse_50_50 !== null
           )
        );

    });
  } else if (!doitRecommencer && accesBoss) {
    const questionBoss = donnees.questions[INDEX_BOSS];

    // Le boss reste proposé tant qu'il n'est pas vaincu (essais illimités)
    if (Number(donnees.progression.boss_vaincu) !== 1) {
      prochaineQuestion = questionBoss;
    }
  }

  // Si un 50/50 est en cours sur la prochaine question, renvoyer les deux choix restants
  // (la bonne réponse et celle conservée), triés pour ne pas révéler laquelle est correcte
  let reponsesDisponibles = null;

  if (prochaineQuestion) {
    const cinquanteCinquante = donnees.reponses.find(
      (reponse) =>
        Number(reponse.id_question) ===
          Number(prochaineQuestion.id_question) &&
        reponse.reponse_donnee === null &&
        reponse.reponse_50_50 !== null &&
        reponse.nom_joker === JOKERS.CINQUANTE_CINQUANTE
    );

    if (cinquanteCinquante) {
      const bonneReponse = await questionModel.trouverBonneReponse(
        prochaineQuestion.id_question
      );

      reponsesDisponibles = [
        bonneReponse,
        cinquanteCinquante.reponse_50_50,
      ].sort();
    }
  }

  // Ne jamais envoyer reponse_50_50 au client : c'est une mauvaise réponse connue
  const reponsesPubliques = donnees.reponses.map(
    ({ reponse_50_50, ...reponse }) => reponse
  );

  return {
    categorie,
    progression: donnees.progression,
    questions: donnees.questions,
    reponses: reponsesPubliques,
    jokers: donnees.jokers,
    scoreAvantBoss,
    doitRecommencer,
    accesBoss,
    prochaineQuestion,
    reponsesDisponibles,
  };
};

// Réinitialiser la progression d'une catégorie
const recommencerCategorie = async (idPartie, idCategorie) => {
  const peutRecommencer =
    await scoreService.verifierRecommencementCategorie(
      idPartie,
      idCategorie
    );

  if (!peutRecommencer) {
    throw erreurMetier('Cette catégorie ne peut pas encore être recommencée.', 400);
  }

  const progression = await trouverProgressionCategorie(
    idPartie,
    idCategorie
  );

  const connexion = await pool.getConnection();
  let transactionDemarree = false;

  try {
    await connexion.beginTransaction();
    transactionDemarree = true;

    // Supprimer uniquement les réponses de cette catégorie
    await reponseModel.supprimerParPartieEtCategorie(
      idPartie,
      idCategorie,
      connexion
    );

    // Réinitialiser le score
    await progressionModel.modifierScore(
      progression.id_progression,
      0,
      connexion
    );

    // Réinitialiser l'état du boss
    await progressionModel.modifierBossVaincu(
      progression.id_progression,
      false,
      connexion
    );

    await connexion.commit();
    transactionDemarree = false;

    return {
      idPartie,
      idCategorie,
      score: 0,
      bossVaincu: false,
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
  trouverProgressionCategorie,
  trouverDonneesCategorie,
  trouverCategoriePartie,
  recommencerCategorie,
};
