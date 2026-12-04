
const jeuService = require('../../services/jeuService');
const reponseService = require('../../services/reponseService');
const jokerService = require('../../services/jokerService');
const bossService = require('../../services/bossService');

// Créer une nouvelle partie
const creerPartie = async (req, res, next) => {
  try {
    const partie = await jeuService.creerPartie(req.utilisateur.id);

    return res.status(201).json({
      succes: true,
      message: 'Nouvelle partie créée avec succès.',
      partie,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Récupérer toutes les parties du joueur
const trouverMesParties = async (req, res, next) => {
  try {
    const parties = await jeuService.trouverPartiesUtilisateur(
      req.utilisateur.id
    );

    return res.status(200).json({
      succes: true,
      parties,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Récupérer les parties en cours du joueur
const trouverMesPartiesEnCours = async (req, res, next) => {
  try {
    const parties = await jeuService.trouverPartiesEnCours(
      req.utilisateur.id
    );

    return res.status(200).json({
      succes: true,
      parties,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Consulter une partie précise
const trouverMaPartie = async (req, res, next) => {
  try {
    const partie = await jeuService.trouverPartieUtilisateur(
      Number(req.params.id),
      req.utilisateur.id
    );

    return res.status(200).json({
      succes: true,
      partie,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Reprendre une partie
const reprendrePartie = async (req, res, next) => {
  try {
    const partie = await jeuService.reprendrePartie(
      Number(req.params.id),
      req.utilisateur.id
    );

    return res.status(200).json({
      succes: true,
      message: 'Partie récupérée avec succès.',
      partie,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Sauvegarder une partie
const sauvegarderPartie = async (req, res, next) => {
  try {
    const partie = await jeuService.sauvegarderPartie(
      Number(req.params.id),
      req.utilisateur.id
    );

    return res.status(200).json({
      succes: true,
      message: 'Partie sauvegardée.',
      partie,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Terminer une partie
const terminerPartie = async (req, res, next) => {
  try {
    const resultat = await jeuService.terminerPartie(
      Number(req.params.id),
      req.utilisateur.id
    );

    return res.status(200).json({
      succes: true,
      message: 'Partie terminée avec succès.',
      partie: resultat,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Afficher une catégorie : questions, réponses, jokers et prochaine question
const afficherCategorie = async (req, res, next) => {
  try {
    const donnees = await jeuService.trouverCategoriePartie(
      Number(req.params.id),
      Number(req.params.idCategorie),
      req.utilisateur.id
    );

    return res.status(200).json({ succes: true, ...donnees });
  } catch (erreur) {
    return next(erreur);
  }
};

// Construire les paramètres communs aux actions du joueur dans une catégorie
const lireParametres = (req) => ({
  idPartie: Number(req.params.id),
  idCategorie: Number(req.params.idCategorie),
  idQuestion: Number(req.body?.idQuestion),
  idUtilisateur: req.utilisateur.id,
  reponse: req.body?.reponse,
});

// Fabriquer un contrôleur à partir d'une action de service
const creerAction = (action) => async (req, res, next) => {
  try {
    const resultat = await action(lireParametres(req));

    return res.status(200).json({ succes: true, ...resultat });
  } catch (erreur) {
    return next(erreur);
  }
};

// Recommencer une catégorie dont le score est inférieur à 15
const recommencerCategorie = async (req, res, next) => {
  try {
    const resultat = await jeuService.recommencerCategorie(
      Number(req.params.id),
      Number(req.params.idCategorie),
      req.utilisateur.id
    );

    return res.status(200).json({ succes: true, ...resultat });
  } catch (erreur) {
    return next(erreur);
  }
};

const enregistrerReponse = creerAction(reponseService.enregistrerReponse);
const repondreBoss = creerAction(bossService.repondreBoss);
const activerJoker5050 = creerAction(jokerService.activer5050);
const utiliserSecondeChance = creerAction(jokerService.utiliserSecondeChance);
const passerQuestion = creerAction(jokerService.passerQuestion);

module.exports = {
  afficherCategorie,
  recommencerCategorie,
  enregistrerReponse,
  repondreBoss,
  activerJoker5050,
  utiliserSecondeChance,
  passerQuestion,
  creerPartie,
  trouverMesParties,
  trouverMesPartiesEnCours,
  trouverMaPartie,
  reprendrePartie,
  sauvegarderPartie,
  terminerPartie,
};
