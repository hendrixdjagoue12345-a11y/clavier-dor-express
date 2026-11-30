// Gère le déroulement d'une partie, les réponses et les résultats.

const jeuService = require('../../services/jeuService');
const reponseService = require('../../services/reponseService');
const jokerService = require('../../services/jokerService');
const bossService = require('../../services/bossService');

// Créer une nouvelle partie
exports.creerPartie = async (req, res, next) => {
  try {
    const idUtilisateur = req.utilisateur.id;

    const partie = await jeuService.creerPartie(idUtilisateur);

    return res.redirect('/menu');
  } catch (erreur) {
    return next(erreur);
  }
};

// Afficher une partie existante
exports.afficherPartie = async (req, res, next) => {
  try {
    const idPartie = req.params.idPartie;
    const idUtilisateur = req.utilisateur.id;

    const partie = await jeuService.reprendrePartie(
      idPartie,
      idUtilisateur
    );

    return res.render('jeu/jeu', {
      titre: "Partie en cours - Clavier d'Or",
      fichierCss: '/css/pages/jeu.css',
      utilisateur: req.utilisateur,
      partie,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Afficher une catégorie et sa prochaine question
exports.afficherCategorie = async (req, res, next) => {
  try {
    const idPartie = req.params.idPartie;
    const idCategorie = req.params.idCategorie;
    const idUtilisateur = req.utilisateur.id;

    const donneesCategorie =
      await jeuService.trouverCategoriePartie(
        idPartie,
        idCategorie,
        idUtilisateur
      );

    return res.render('jeu/jeu', {
      titre: `${donneesCategorie.categorie.nom} - Clavier d'Or`,
      fichierCss: '/css/pages/jeu.css',
      utilisateur: req.utilisateur,
      ...donneesCategorie,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Sauvegarder une partie
exports.sauvegarderPartie = async (req, res, next) => {
  try {
    const idPartie = req.params.idPartie;
    const idUtilisateur = req.utilisateur.id;

    await jeuService.sauvegarderPartie(idPartie, idUtilisateur);

    return res.redirect(`/jeu/${idPartie}`);
  } catch (erreur) {
    return next(erreur);
  }
};

// Terminer une partie
exports.terminerPartie = async (req, res, next) => {
  try {
    const idPartie = req.params.idPartie;
    const idUtilisateur = req.utilisateur.id;

    await jeuService.terminerPartie(idPartie, idUtilisateur);

    return res.redirect('/menu');
  } catch (erreur) {
    return next(erreur);
  }
};

// Activer le joker 50/50
exports.activerJoker5050 = async (req, res, next) => {
  try {
    const idPartie = req.params.idPartie;
    const idCategorie = req.params.idCategorie;
    const idQuestion = req.body.idQuestion;
    const idJoker = req.body.idJoker;
    const idUtilisateur = req.utilisateur.id;

    const resultat = await jokerService.activer5050(
      idPartie,
      idCategorie,
      idQuestion,
      idJoker,
      idUtilisateur
    );

    return res.json({
      succes: true,
      message: 'Le joker 50/50 a été activé.',
      ...resultat,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Enregistrer une réponse classique
exports.enregistrerReponse = async (req, res, next) => {
  try {
    const resultat = await reponseService.enregistrerReponse({
      idPartie: req.params.idPartie,
      idCategorie: req.params.idCategorie,
      idQuestion: req.body.idQuestion,
      idUtilisateur: req.utilisateur.id,
      reponse: req.body.reponse,
    });

    return res.json({
      succes: true,
      ...resultat,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Répondre à la question du boss
exports.repondreBoss = async (req, res, next) => {
  try {
    const idPartie = req.params.idPartie;
    const idCategorie = req.params.idCategorie;
    const idQuestion = req.body.idQuestion;
    const reponse = req.body.reponse;
    const idUtilisateur = req.utilisateur.id;

    const resultat = await bossService.repondreBoss({
      idPartie,
      idCategorie,
      idQuestion,
      idUtilisateur,
      reponse,
    });

    return res.json({
      succes: true,
      ...resultat,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Utiliser le joker Seconde chance
exports.utiliserSecondeChance = async (req, res, next) => {
  try {
    const resultat = await jokerService.utiliserSecondeChance({
      idPartie: req.params.idPartie,
      idCategorie: req.params.idCategorie,
      idQuestion: req.body.idQuestion,
      idUtilisateur: req.utilisateur.id,
    });

    return res.json({
      succes: true,
      ...resultat,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Utiliser le joker Passer
exports.passerQuestion = async (req, res, next) => {
  try {
    const resultat = await jokerService.passerQuestion({
      idPartie: req.params.idPartie,
      idCategorie: req.params.idCategorie,
      idQuestion: req.body.idQuestion,
      idUtilisateur: req.utilisateur.id,
    });

    return res.json({
      succes: true,
      ...resultat,
    });
  } catch (erreur) {
    return next(erreur);
  }
};