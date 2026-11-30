
const questionModel = require('../models/questionModel');
const reponseModel = require('../models/reponseModel');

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

  if (questions.length !== 20) {
    throw new Error('La catégorie ne contient pas 20 questions.');
  }

  const indexQuestion = questions.findIndex(
    (question) =>
      Number(question.id_question) === Number(idQuestion)
  );

  if (indexQuestion === -1) {
    throw new Error('Cette question ne fait pas partie de cette catégorie.');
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
        reponse.nom_joker === 'Passer'
      );

    if (!questionTerminee) {
      throw new Error(
        'Vous devez terminer les questions précédentes avant de continuer.'
      );
    }
  }

  return {
    indexQuestion,
    estBoss: indexQuestion === 19,
    question: questions[indexQuestion]
  };
};

module.exports = {
  verifierOrdreQuestion
};
