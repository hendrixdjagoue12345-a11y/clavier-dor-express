
const pool = require('../config/db');

const progressionModel = require('../models/progressionModel');
const progressionJokerModel = require('../models/progressionJokerModel');
const jokerModel = require('../models/jokerModel');
const partieModel = require('../models/partieModel');
const questionModel = require('../models/questionModel');
const reponseModel = require('../models/reponseModel');
const reponseValidationService = require('./reponseValidationService');
const { erreurMetier } = require('../utils/erreurs');
const { JOKERS } = require('../config/regles');

// Récupérer les jokers disponibles pour une catégorie
const trouverJokersCategorie = async (
  idPartie,
  idCategorie,
  connexion = pool
) => {
  const progression = await progressionModel.trouverParPartieEtCategorie(
    idPartie,
    idCategorie,
    connexion
  );

  if (!progression) {
    throw erreurMetier('Progression de catégorie introuvable.', 404);
  }

  return await progressionJokerModel.trouverParProgression(
    progression.id_progression,
    connexion
  );
};

// Activer le joker 50/50
const activer5050 = async ({
  idPartie,
  idCategorie,
  idQuestion,
  idUtilisateur,
}) => {
  const connexion = await pool.getConnection();
  let transactionDemarree = false;

  try {
    await connexion.beginTransaction();
    transactionDemarree = true;

    // Vérifier que la partie appartient au joueur
    const partie = await partieModel.verrouillerParId(
      idPartie,
      connexion
    );

    if (
      !partie ||
      Number(partie.id_utilisateur) !== Number(idUtilisateur)
    ) {
      throw erreurMetier('Partie introuvable.', 404);
    }

    if (partie.statut !== 'en_cours') {
      throw erreurMetier('Cette partie est déjà terminée.', 400);
    }

    // Vérifier la progression de la catégorie
    const progression =
      await progressionModel.trouverParPartieEtCategorie(
        idPartie,
        idCategorie,
        connexion
      );

    if (!progression) {
      throw erreurMetier('Progression de catégorie introuvable.', 404);
    }

    // Vérifier l'ordre de la question et interdire le boss
    const verification =
        await reponseValidationService.verifierOrdreQuestion(
        idPartie,
        idCategorie,
        idQuestion,
        connexion
    );

    if (verification.estBoss) {
        throw erreurMetier('Les jokers ne peuvent pas être utilisés sur le boss.', 400);
    }

    // Vérifier qu'aucune réponse ou activation n'existe déjà
    const reponseExistante =
      await reponseModel.trouverParPartieEtQuestion(
        idPartie,
        idQuestion,
        connexion
      );

    if (reponseExistante) {
      throw erreurMetier('Un joker ou une réponse a déjà été enregistré pour cette question.', 400);
    }

    // Retrouver le joker 50/50 par son nom : le client n'a pas à fournir son identifiant
    const joker = (await jokerModel.trouverTous(connexion)).find(
      (element) => element.nom === JOKERS.CINQUANTE_CINQUANTE
    );

    if (!joker) {
      throw erreurMetier('Joker 50/50 introuvable.', 404);
    }

    const idJoker = joker.id_joker;

    // Vérifier que le joker appartient à cette progression
    const jokerProgression =
      await progressionJokerModel.trouverParProgressionEtJoker(
        progression.id_progression,
        idJoker,
        connexion
      );

    if (!jokerProgression) {
      throw erreurMetier('Ce joker ne fait pas partie de cette progression.', 400);
    }

    if (Number(jokerProgression.quantite_restante) <= 0) {
      throw erreurMetier('Ce joker a déjà été utilisé.', 400);
    }

    // Récupérer la bonne réponse
    const bonneReponse = await questionModel.trouverBonneReponse(
      idQuestion,
      connexion
    );

    if (!bonneReponse) {
      throw new Error('Impossible de récupérer la bonne réponse.');
    }

    // Choisir une mauvaise réponse à conserver
    const choixPossibles = ['a', 'b', 'c', 'd'].filter(
      (reponse) => reponse !== bonneReponse
    );

    const reponse5050 =
      choixPossibles[Math.floor(Math.random() * choixPossibles.length)];

    // Consommer le joker
    const consomme = await progressionJokerModel.consommer(
      progression.id_progression,
      idJoker,
      connexion
    );

    if (!consomme) {
      throw erreurMetier('Ce joker a déjà été utilisé.', 400);
    }

    // Enregistrer l'activation du 50/50
    await reponseModel.creer(
      idPartie,
      idQuestion,
      null,
      false,
      idJoker,
      false,
      reponse5050,
      connexion
    );

    await connexion.commit();
    transactionDemarree = false;

    // Retourner les deux choix autorisés sans indiquer
    // au joueur lequel est correct.
    const reponsesDisponibles = [bonneReponse, reponse5050];

    reponsesDisponibles.sort(() => Math.random() - 0.5);

    return {
      idJoker: joker.id_joker,
      nom: joker.nom,
      description: joker.description,
      reponsesDisponibles,
      quantiteRestante:
        Number(jokerProgression.quantite_restante) - 1,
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


 // Utiliser le joker Seconde chance
const utiliserSecondeChance = async ({
  idPartie,
  idCategorie,
  idQuestion,
  idUtilisateur,
}) => {
  const connexion = await pool.getConnection();
  let transactionDemarree = false;

  try {
    await connexion.beginTransaction();
    transactionDemarree = true;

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
      throw erreurMetier('Les jokers ne peuvent pas être utilisés sur le boss.', 400);
    }

    const reponse = await reponseModel.trouverParPartieEtQuestion(
      idPartie,
      idQuestion,
      connexion
    );

    const joker = (await jokerModel.trouverTous(connexion)).find(
      (element) => element.nom === JOKERS.SECONDE_CHANCE
    );

    if (
      !reponse ||
      Number(reponse.est_correcte) === 1 ||
      reponse.reponse_donnee === null ||
      Number(reponse.seconde_chance_en_attente) === 1 ||
      reponse.id_joker_utilise !== null ||
      !joker
    ) {
      throw erreurMetier('Seconde chance indisponible.', 400);
    }

    const consomme = await progressionJokerModel.consommer(
      progression.id_progression,
      joker.id_joker,
      connexion
    );

    if (!consomme) {
      throw erreurMetier('Joker indisponible.', 400);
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
    transactionDemarree = false;

    return { succes: true };
  } catch (erreur) {
    if (transactionDemarree) {
      await connexion.rollback();
    }

    throw erreur;
  } finally {
    connexion.release();
  }
};


 // Utiliser le joker Passer
const passerQuestion = async ({
  idPartie,
  idCategorie,
  idQuestion,
  idUtilisateur,
}) => {
  const connexion = await pool.getConnection();
  let transactionDemarree = false;

  try {
    await connexion.beginTransaction();
    transactionDemarree = true;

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
      throw erreurMetier('Les jokers ne peuvent pas être utilisés sur le boss.', 400);
    }

    const reponseExistante =
      await reponseModel.trouverParPartieEtQuestion(
        idPartie,
        idQuestion,
        connexion
      );

    if (reponseExistante) {
      throw erreurMetier('Question déjà traitée.', 400);
    }

    const joker = (await jokerModel.trouverTous(connexion)).find(
      (element) => element.nom === JOKERS.PASSER
    );

    if (!joker) {
      throw erreurMetier('Joker Passer introuvable.', 404);
    }

    const consomme = await progressionJokerModel.consommer(
      progression.id_progression,
      joker.id_joker,
      connexion
    );

    if (!consomme) {
      throw erreurMetier('Joker Passer indisponible.', 400);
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
    transactionDemarree = false;

    return { succes: true };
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
  activer5050,
  utiliserSecondeChance,
  passerQuestion,
};
