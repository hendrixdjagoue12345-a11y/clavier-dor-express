
const pool = require('../config/db');

const progressionModel = require('../models/progressionModel');
const questionModel = require('../models/questionModel');
const reponseModel = require('../models/reponseModel');
const progressionJokerModel = require('../models/progressionJokerModel');
const categorieModel = require('../models/categorieModel');
const scoreService = require('./scoreService');

// Récupérer la progression d'une catégorie dans une partie
const trouverProgressionCategorie = async (idPartie, idCategorie) => {
  const progression = await progressionModel.trouverParPartieEtCategorie(
    idPartie,
    idCategorie
  );

  if (!progression) {
    const erreur = new Error('Progression de catégorie introuvable.');
    erreur.status = 404;
    throw erreur;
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

  if (questions.length !== 20) {
    throw new Error(
      'Cette catégorie doit contenir exactement 20 questions.'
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
    const erreur = new Error('Catégorie introuvable.');
    erreur.status = 404;
    throw erreur;
  }

  // Identifier les 19 premières questions
  const questionsAvantBoss = donnees.questions.slice(0, 19);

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

  const passerUtilise = reponse.nom_joker === 'Passer';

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
    const questionBoss = donnees.questions[19];

    const bossDejaRepondu = donnees.reponses.some(
      (reponse) =>
        Number(reponse.id_question) === Number(questionBoss.id_question)
    );

    if (!bossDejaRepondu) {
      prochaineQuestion = questionBoss;
    }
  }

  return {
    categorie,
    progression: donnees.progression,
    questions: donnees.questions,
    reponses: donnees.reponses,
    jokers: donnees.jokers,
    scoreAvantBoss,
    doitRecommencer,
    accesBoss,
    prochaineQuestion,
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
    const erreur = new Error(
      'Cette catégorie ne peut pas encore être recommencée.'
    );
    erreur.status = 400;
    throw erreur;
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
