// Scores et classement pour l'application mobile

const historiqueService = require('../../services/historiqueService');

// Historique des parties du joueur
const trouverHistorique = async (req, res, next) => {
  try {
    const historique = await historiqueService.trouverHistorique(
      req.utilisateur.id
    );

    return res.status(200).json({ succes: true, ...historique });
  } catch (erreur) {
    return next(erreur);
  }
};

// Détail d'une partie du joueur
const trouverDetailPartie = async (req, res, next) => {
  try {
    const partie = await historiqueService.trouverDetailPartie(
      Number(req.params.id),
      req.utilisateur.id
    );

    return res.status(200).json({ succes: true, partie });
  } catch (erreur) {
    return next(erreur);
  }
};

// Classement des meilleures parties
const trouverMeilleursScores = async (req, res, next) => {
  try {
    const classement = await historiqueService.trouverMeilleursScores();

    return res.status(200).json({ succes: true, classement });
  } catch (erreur) {
    return next(erreur);
  }
};

module.exports = {
  trouverHistorique,
  trouverDetailPartie,
  trouverMeilleursScores,
};
