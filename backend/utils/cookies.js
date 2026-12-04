// Gestion des cookies d'authentification (Access Token et Refresh Token)
const {
  DUREE_ACCESS_TOKEN_SECONDES,
  DUREE_REFRESH_TOKEN_SECONDES,
} = require('../config/regles');

// Options communes : le cookie est invisible pour le JavaScript du navigateur (httpOnly)
const optionsCookies = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
};

// Enregistrer l'Access Token et, s'il existe, le Refresh Token
const poserCookies = (res, accessToken, refreshToken = null) => {
  res.cookie('accessToken', accessToken, {
    ...optionsCookies,
    maxAge: DUREE_ACCESS_TOKEN_SECONDES * 1000,
  });

  if (refreshToken) {
    res.cookie('refreshToken', refreshToken, {
      ...optionsCookies,
      maxAge: DUREE_REFRESH_TOKEN_SECONDES * 1000,
    });
  }
};

// Supprimer les deux cookies
const effacerCookies = (res) => {
  res.clearCookie('accessToken', optionsCookies);
  res.clearCookie('refreshToken', optionsCookies);
};

module.exports = { poserCookies, effacerCookies };
