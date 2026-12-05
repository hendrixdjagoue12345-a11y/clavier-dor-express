const tokenService = require('../../services/tokenService');
const authService = require('../../services/authService');
const { poserCookies, effacerCookies } = require('../../utils/cookies');

// Vérifier l'authentification de l'utilisateur
const verifierAuthentification = async (req, res, next) => {
  const accessToken = req.cookies?.accessToken;

  // Vérifier l'Access Token
  if (accessToken) {
    try {
      const donnees = tokenService.verifierAccessToken(accessToken);

      req.utilisateur = {
        id: donnees.id,
        nom: donnees.nom,
        email: donnees.email,
        role: donnees.role,
      };

      return next();
    } catch (erreur) {
      // Access Token invalide ou expiré.
      // On essaie de renouveler l'authentification.
    }
  }

  // Récupérer le Refresh Token
  const refreshToken = req.cookies?.refreshToken;

  if (!refreshToken) {
    effacerCookies(res);
    return res.redirect('/connexion');
  }

  try {
    // Renouveler les deux tokens (rotation du Refresh Token)
    const resultat = await authService.renouveler(refreshToken);

    // Enregistrer les nouveaux cookies
    poserCookies(res, resultat.accessToken, resultat.refreshToken);

    // Rendre les informations disponibles pour le contrôleur
    req.utilisateur = resultat.utilisateur;

    return next();
  } catch (erreur) {
    // Refresh Token invalide, expiré ou révoqué
    effacerCookies(res);
    return res.redirect('/connexion');
  }
};

module.exports = {
  verifierAuthentification,
};
