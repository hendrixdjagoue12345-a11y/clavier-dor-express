
const pool = require('../config/db');

const partieModel = require('../models/partieModel');
const questionModel = require('../models/questionModel');
const reponseModel = require('../models/reponseModel');
const progressionModel = require('../models/progressionModel');

const scoreService = require('./scoreService');
const reponseValidationService = require('./reponseValidationService');
const { erreurMetier } = require('../utils/erreurs');
const { NB_CATEGORIES } = require('../config/regles');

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
      throw erreurMetier('Partie inaccessible ou terminée.', 404);
    }

    // Vérifier la progression de la catégorie
    const progression =
      await progressionModel.trouverParPartieEtCategorie(
        idPartie,
        idCategorie,
        connexion
      );

    if (!progression) {
      throw erreurMetier('Progression introuvable.', 404);
    }

    // Vérifier que la question est bien le boss
    // et que les 19 questions précédentes sont terminées.
    const verification =
      await reponseValidationService.verifierOrdreQuestion(
        idPartie,
        idCategorie,
        idQuestion,
        connexion
      );

    if (!verification.estBoss) {
      throw erreurMetier('Question du boss invalide.', 400);
    }

    // Vérifier que le boss n'a pas déjà été vaincu
    if (Number(progression.boss_vaincu) === 1) {
      throw erreurMetier('Ce boss a déjà été vaincu.', 400);
    }

    // Une tentative précédente (forcément ratée) est autorisée : le boss se retente
    // autant de fois que nécessaire jusqu'à la victoire
    const reponseExistante =
      await reponseModel.trouverParPartieEtQuestion(
        idPartie,
        idQuestion,
        connexion
      );

    // Vérifier que le joueur a obtenu au moins 15 points
    const acces = await scoreService.verifierAccesBoss(
      idPartie,
      idCategorie,
      connexion
    );

    if (!acces) {
      throw erreurMetier('Vous ne remplissez pas les conditions pour affronter le boss.', 400);
    }

    // Vérifier la réponse du joueur
    const choix = String(reponse).toLowerCase();

    if (!['a', 'b', 'c', 'd'].includes(choix)) {
      throw erreurMetier('Réponse invalide.', 400);
    }

    const correcte = await questionModel.verifierReponse(
      idQuestion,
      choix,
      connexion
    );

    // Enregistrer la réponse du boss (la tentative précédente est remplacée)
    if (reponseExistante) {
      await reponseModel.modifier(
        idPartie,
        idQuestion,
        choix,
        correcte,
        null,
        false,
        null,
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

    // Enregistrer définitivement le résultat du boss
    await progressionModel.modifierBossVaincu(
      progression.id_progression,
      correcte,
      connexion
    );

    await partieModel.demarrer(idPartie, connexion);

    // La partie se termine automatiquement quand les cinq boss sont vaincus :
    // le joueur a terminé les 100 questions et remporte le Clavier d'Or
    const bossVaincus = await progressionModel.compterBossVaincus(
      idPartie,
      connexion
    );

    const clavierDor = bossVaincus === NB_CATEGORIES;

    if (clavierDor) {
      await partieModel.terminer(idPartie, connexion);
    }

    // Actualiser le score dans la même transaction (même connexion), puis valider
    await scoreService.actualiserScoreCategorie(
      idPartie,
      idCategorie,
      connexion
    );

    await connexion.commit();

    let message = correcte
      ? 'Félicitations ! Vous avez vaincu le boss.'
      : 'Mauvaise réponse : le boss résiste. Vous pouvez le retenter.';

    if (clavierDor) {
      message = "Bravo ! Vous avez vaincu les cinq boss : le Clavier d'Or est à vous !";
    }

    return {
      correcte,
      bossVaincu: correcte,
      partieTerminee: clavierDor,
      clavierDor,
      message,
    };
  } catch (erreur) {
    await connexion.rollback();
    throw erreur;
  } finally {
    connexion.release();
  }
};

module.exports = {
  repondreBoss,
};
