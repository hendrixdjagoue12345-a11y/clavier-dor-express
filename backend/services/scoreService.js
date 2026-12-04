
const reponseModel = require('../models/reponseModel');
const questionModel = require('../models/questionModel');
const progressionModel = require('../models/progressionModel');
const pool = require('../config/db');
const { erreurMetier } = require('../utils/erreurs');
const { QUESTIONS_PAR_CATEGORIE, NB_QUESTIONS_AVANT_BOSS, SEUIL_BOSS, JOKERS } = require('../config/regles');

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

  if (questions.length !== QUESTIONS_PAR_CATEGORIE) {
    throw new Error(
      `Cette catégorie doit contenir exactement ${QUESTIONS_PAR_CATEGORIE} questions.`
    );
  }

  const reponses = await reponseModel.trouverParPartie(
    idPartie,
    connexion
  );

  const questionsAvantBoss = questions.slice(0, NB_QUESTIONS_AVANT_BOSS);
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

    const questionPasse = reponse.nom_joker === JOKERS.PASSER;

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
    terminees: questionsTerminees.size === NB_QUESTIONS_AVANT_BOSS,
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

  return score >= SEUIL_BOSS;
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

  return score < SEUIL_BOSS;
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
    throw erreurMetier('Progression de catégorie introuvable.', 404);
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
