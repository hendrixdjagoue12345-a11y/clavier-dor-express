// Gère le déroulement d'une partie, les réponses et les résultats.

const jeuService = require('../../services/jeuService');

// Créer une nouvelle partie
exports.creerPartie = async (req, res, next) => {
  try {
    const idUtilisateur = req.utilisateur.id;

    const partie = await jeuService.creerPartie(idUtilisateur);

    return res.redirect(`/jeu/${partie.idPartie}`);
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