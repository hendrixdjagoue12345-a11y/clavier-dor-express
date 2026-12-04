
const authService = require('../../services/authService');
const { erreurMetier } = require('../../utils/erreurs');

// Inscrire un nouveau joueur depuis l'application mobile
const inscrire = async (req, res, next) => {
  try {
    const { nom, email, motDePasse } = req.body;

    const resultat = await authService.inscrire(
      nom,
      email,
      motDePasse
    );

    return res.status(201).json({
      succes: true,
      message: 'Inscription réussie.',
      utilisateur: resultat,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Connecter un joueur depuis l'application mobile
const connecter = async (req, res, next) => {
  try {
    const { email, motDePasse } = req.body;

    const resultat = await authService.connecter(
      email,
      motDePasse
    );

    return res.status(200).json({
      succes: true,
      message: 'Connexion réussie.',
      utilisateur: resultat.utilisateur,
      accessToken: resultat.accessToken,
      refreshToken: resultat.refreshToken,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Renouveler les tokens à partir du Refresh Token
const renouveler = async (req, res, next) => {
  const refreshToken = req.body?.refreshToken;

  if (typeof refreshToken !== 'string' || !refreshToken) {
    return next(erreurMetier('Refresh Token manquant.', 400));
  }

  try {
    const resultat = await authService.renouveler(refreshToken);

    return res.status(200).json({
      succes: true,
      utilisateur: resultat.utilisateur,
      accessToken: resultat.accessToken,
      // null si un renouvellement vient d'avoir lieu : garder le Refresh Token reçu en dernier
      refreshToken: resultat.refreshToken,
    });
  } catch (erreur) {
    // Token invalide, expiré, révoqué ou déjà utilisé
    return next(erreurMetier('Refresh Token invalide ou expiré.', 401));
  }
};

// Déconnecter le joueur en révoquant son Refresh Token
const deconnecter = async (req, res, next) => {
  try {
    await authService.deconnecter(req.body?.refreshToken);

    return res.status(200).json({
      succes: true,
      message: 'Déconnexion réussie.',
    });
  } catch (erreur) {
    return next(erreur);
  }
};

module.exports = {
  inscrire,
  connecter,
  renouveler,
  deconnecter,
};
