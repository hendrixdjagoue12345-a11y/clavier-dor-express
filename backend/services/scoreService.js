
const reponseModel = require('../models/reponseModel');
const questionModel = require('../models/questionModel');
const progressionModel = require('../models/progressionModel');

// Calculer le score d'une catégorie
const calculerScoreCategorie = async (idPartie, idCategorie) => {
  return await reponseModel.compterBonnesReponses(
    idPartie,
    idCategorie
  );
};

// Vérifier si les 19 premières questions ont toutes été traitées
const verifierQuestionsAvantBoss = async (idPartie, idCategorie) => {
  const questions = await questionModel.trouverParCategorie(idCategorie);

  if (questions.length !== 20) {
    throw new Error(
      'Cette catégorie doit contenir exactement 20 questions.'
    );
  }

  const reponsesEnregistrees =
    await reponseModel.compterReponsesParPartieEtCategorie(
      idPartie,
      idCategorie
    );

  // Le boss ne fait pas partie des 19 premières questions.
  // On vérifie précisément les réponses à ces 19 questions.
  const reponses = await reponseModel.trouverParPartie(idPartie);

  const questionsAvantBoss = questions.slice(0, 19);

  const totalReponsesAvantBoss = reponses.filter((reponse) =>
    questionsAvantBoss.some(
      (question) =>
        Number(question.id_question) === Number(reponse.id_question)
    )
  ).length;

  return {
    totalQuestions: questionsAvantBoss.length,
    totalReponses: totalReponsesAvantBoss,
    terminees: totalReponsesAvantBoss === 19,
    totalReponsesCategorie: reponsesEnregistrees,
  };
};

// Vérifier si le joueur peut accéder au boss
const verifierAccesBoss = async (idPartie, idCategorie) => {
  const verification = await verifierQuestionsAvantBoss(
    idPartie,
    idCategorie
  );

  if (!verification.terminees) {
    return false;
  }

  const score = await calculerScoreCategorie(idPartie, idCategorie);

  return score >= 15;
};

// Déterminer si la catégorie doit être recommencée
const verifierRecommencementCategorie = async (
  idPartie,
  idCategorie
) => {
  const verification = await verifierQuestionsAvantBoss(
    idPartie,
    idCategorie
  );

  if (!verification.terminees) {
    return false;
  }

  const score = await calculerScoreCategorie(idPartie, idCategorie);

  return score < 15;
};

// Enregistrer le score dans la progression
const actualiserScoreCategorie = async (idPartie, idCategorie) => {
  const progression = await progressionModel.trouverParPartieEtCategorie(
    idPartie,
    idCategorie
  );

  if (!progression) {
    const erreur = new Error('Progression de catégorie introuvable.');
    erreur.status = 404;
    throw erreur;
  }

  const score = await calculerScoreCategorie(idPartie, idCategorie);

  await progressionModel.modifierScore(
    progression.id_progression,
    score
  );

  return score;
};

module.exports = {
  calculerScoreCategorie,
  verifierQuestionsAvantBoss,
  verifierAccesBoss,
  verifierRecommencementCategorie,
  actualiserScoreCategorie,
};
