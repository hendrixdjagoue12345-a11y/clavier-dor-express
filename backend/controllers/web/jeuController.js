// Gère le déroulement d'une partie, les réponses et les résultats.

const jeuService = require('../../services/jeuService');
const reponseService = require('../../services/reponseService');
const jokerService = require('../../services/jokerService');
const bossService = require('../../services/bossService');
const historiqueService = require('../../services/historiqueService');
const { JOKERS } = require('../../config/regles');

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

    const partie = await jeuService.trouverPartieUtilisateur(
      idPartie,
      idUtilisateur
    );

    // Une partie terminée mène directement à l'écran de résultat
    if (partie.statut === 'terminee') {
      return res.redirect(`/jeu/${idPartie}/resultat`);
    }

    // Reprendre la partie : première catégorie dont le boss n'est pas vaincu
    const aJouer = partie.progressions.find(
      (progression) => Number(progression.boss_vaincu) !== 1
    );

    if (!aJouer) {
      return res.redirect('/menu');
    }

    return res.redirect(`/jeu/${idPartie}/categorie/${aJouer.id_categorie}`);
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

    // Une partie terminée mène directement à l'écran de résultat
    const partie = await jeuService.trouverPartieUtilisateur(
      idPartie,
      idUtilisateur
    );

    if (partie.statut === 'terminee') {
      return res.redirect(`/jeu/${idPartie}/resultat`);
    }

    const donneesCategorie =
      await jeuService.trouverCategoriePartie(
        idPartie,
        idCategorie,
        idUtilisateur
      );

    return res.render('jeu/jeu', {
      titre: `${donneesCategorie.categorie.nom} - Clavier d'Or`,
      fichierCss: '/css/pages/jeu.css',
      fichierJs: '/js/jeu.js',
      JOKERS,
      utilisateur: req.utilisateur,
      ...donneesCategorie,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Afficher l'écran de résultat d'une partie terminée (victoire ou bilan)
exports.afficherResultat = async (req, res, next) => {
  try {
    const idPartie = Number(req.params.idPartie);

    const detail = await historiqueService.trouverDetailPartie(
      idPartie,
      req.utilisateur.id
    );

    // Tant que la partie n'est pas terminée, on retourne au jeu
    if (detail.statut !== 'terminee') {
      return res.redirect(`/jeu/${idPartie}`);
    }

    return res.render('jeu/resultat', {
      titre: detail.clavierDor
        ? "Victoire - Clavier d'Or"
        : "Résultat - Clavier d'Or",
      fichierCss: '/css/pages/resultat.css',
      utilisateur: req.utilisateur,
      detail,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Recommencer une catégorie dont le score est insuffisant
exports.recommencerCategorie = async (req, res, next) => {
  try {
    const { idPartie, idCategorie } = req.params;

    await jeuService.recommencerCategorie(
      idPartie,
      idCategorie,
      req.utilisateur.id
    );

    return res.redirect(`/jeu/${idPartie}/categorie/${idCategorie}`);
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
    const resultat = await jokerService.activer5050({
      idPartie: req.params.idPartie,
      idCategorie: req.params.idCategorie,
      idQuestion: req.body.idQuestion,
      idUtilisateur: req.utilisateur.id,
    });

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