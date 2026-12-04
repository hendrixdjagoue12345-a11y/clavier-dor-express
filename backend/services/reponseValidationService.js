
const questionModel = require('../models/questionModel');
const reponseModel = require('../models/reponseModel');
const { erreurMetier } = require('../utils/erreurs');
const { QUESTIONS_PAR_CATEGORIE, INDEX_BOSS, JOKERS } = require('../config/regles');

/**
 * Vérifie qu'une question appartient à la catégorie
 * et que les questions précédentes sont terminées.
 */
const verifierOrdreQuestion = async (
  idPartie,
  idCategorie,
  idQuestion,
  connexion
) => {
  const questions = await questionModel.trouverParCategorie(
    idCategorie,
    connexion
  );

  if (questions.length !== QUESTIONS_PAR_CATEGORIE) {
    throw new Error(
      `La catégorie doit contenir ${QUESTIONS_PAR_CATEGORIE} questions.`
    );
  }

  const indexQuestion = questions.findIndex(
    (question) =>
      Number(question.id_question) === Number(idQuestion)
  );

  if (indexQuestion === -1) {
    throw erreurMetier('Cette question ne fait pas partie de cette catégorie.', 400);
  }

  const reponses = await reponseModel.trouverParPartie(
    idPartie,
    connexion
  );

  const reponsesCategorie = reponses.filter((reponse) =>
    questions.some(
      (question) =>
        Number(question.id_question) === Number(reponse.id_question)
    )
  );

  for (const questionPrecedente of questions.slice(0, indexQuestion)) {
    const reponse = reponsesCategorie.find(
      (element) =>
        Number(element.id_question) ===
        Number(questionPrecedente.id_question)
    );

    const questionTerminee =
      reponse &&
      Number(reponse.seconde_chance_en_attente) !== 1 &&
      (
        reponse.reponse_donnee !== null ||
        reponse.nom_joker === JOKERS.PASSER
      );

    if (!questionTerminee) {
      throw erreurMetier('Vous devez terminer les questions précédentes avant de continuer.', 400);
    }
  }

  return {
    indexQuestion,
    estBoss: indexQuestion === INDEX_BOSS,
    question: questions[indexQuestion]
  };
};

module.exports = {
  verifierOrdreQuestion
};
