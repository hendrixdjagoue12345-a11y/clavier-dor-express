
const reponseModel = require('../models/reponseModel');
const questionModel = require('../models/questionModel');
const progressionModel = require('../models/progressionModel');
const pool = require('../config/db');

// Calculer le score d'une catégorie
const calculerScoreCategorie = async (
  idPartie,
  idCategorie,
  connexion = pool
) => {
  return await reponseModel.compterBonnesReponses(
    idPartie,
    idCategorie,
    connexion
  );
};

// Vérifier si les 19 premières questions ont toutes été traitées
const verifierQuestionsAvantBoss = async (
  idPartie,
  idCategorie,
  connexion = pool
) => {
  const questions = await questionModel.trouverParCategorie(
    idCategorie,
    connexion
  );

  if (questions.length !== 20) {
    throw new Error(
      'Cette catégorie doit contenir exactement 20 questions.'
    );
  }

  const reponses = await reponseModel.trouverParPartie(
    idPartie,
    connexion
  );

  const questionsAvantBoss = questions.slice(0, 19);
  const questionsTerminees = new Set();
  reponses.forEach((reponse) => {

    const questionAvantBoss = questionsAvantBoss.some(
      (question) =>
        Number(question.id_question) === Number(reponse.id_question)
    );

    const secondeChanceEnAttente =
      Number(reponse.seconde_chance_en_attente) === 1;

    const reponseEnregistree =
      reponse.reponse_donnee !== null;

    const questionPasse = reponse.nom_joker === 'Passer';

    if (
      questionAvantBoss &&
      !secondeChanceEnAttente &&
      (reponseEnregistree || questionPasse)
    ) {
      questionsTerminees.add(Number(reponse.id_question));
    }
    
  });

  return {
    totalQuestions: questionsAvantBoss.length,
    totalReponses: questionsTerminees.size,
    terminees: questionsTerminees.size === 19,
  };
};

// Vérifier si le joueur peut accéder au boss
const verifierAccesBoss = async (
  idPartie,
  idCategorie,
  connexion = pool
) => {
  const verification = await verifierQuestionsAvantBoss(
    idPartie,
    idCategorie,
    connexion
  );

  if (!verification.terminees) {
    return false;
  }

  const score = await calculerScoreCategorie(
    idPartie,
    idCategorie,
    connexion
  );

  return score >= 15;
};

// Déterminer si la catégorie doit être recommencée
const verifierRecommencementCategorie = async (
  idPartie,
  idCategorie,
  connexion = pool
) => {
  const verification = await verifierQuestionsAvantBoss(
    idPartie,
    idCategorie,
    connexion
  );

  if (!verification.terminees) {
    return false;
  }

  const score = await calculerScoreCategorie(
    idPartie,
    idCategorie,
    connexion
  );

  return score < 15;
};

// Enregistrer le score final d'une catégorie
const actualiserScoreCategorie = async (
  idPartie,
  idCategorie,
  connexion = pool
) => {
  const progression =
    await progressionModel.trouverParPartieEtCategorie(
      idPartie,
      idCategorie,
      connexion
    );

  if (!progression) {
    const erreur = new Error('Progression de catégorie introuvable.');
    erreur.status = 404;
    throw erreur;
  }

  const scoreAvantBoss = await calculerScoreCategorie(
    idPartie,
    idCategorie,
    connexion
  );

  const scoreFinal =
    scoreAvantBoss + (Number(progression.boss_vaincu) === 1 ? 1 : 0);

  await progressionModel.modifierScore(
    progression.id_progression,
    scoreFinal,
    connexion
  );

  return scoreFinal;
};

module.exports = {
  calculerScoreCategorie,
  verifierQuestionsAvantBoss,
  verifierAccesBoss,
  verifierRecommencementCategorie,
  actualiserScoreCategorie,
};
