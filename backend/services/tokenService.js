
require('dotenv').config();

const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const {
  DUREE_ACCESS_TOKEN_SECONDES,
  DUREE_REFRESH_TOKEN_SECONDES,
} = require('../config/regles');

// Récupérer les clés secrètes
const accessSecret = process.env.JWT_ACCESS_SECRET;
const refreshSecret = process.env.JWT_REFRESH_SECRET;

// Vérifier que les deux clés existent
if (!accessSecret || !refreshSecret) {
  throw new Error(
    'Les variables JWT_ACCESS_SECRET et JWT_REFRESH_SECRET sont obligatoires.'
  );
}

// Générer un Access Token (durée définie dans config/regles.js)
const genererAccessToken = (utilisateur) => {
  return jwt.sign(
    {
      id: utilisateur.id,
      nom: utilisateur.nom,
      email: utilisateur.email,
      role: utilisateur.role,
      type: 'access',
    },
    accessSecret,
    {
      expiresIn: DUREE_ACCESS_TOKEN_SECONDES,
      algorithm: 'HS256',
    }
  );
};

// Générer un Refresh Token (durée définie dans config/regles.js)
const genererRefreshToken = (utilisateur) => {
  return jwt.sign(
    {
      id: utilisateur.id,
      type: 'refresh',
    },
    refreshSecret,
    {
      expiresIn: DUREE_REFRESH_TOKEN_SECONDES,
      algorithm: 'HS256',
      // Identifiant unique : deux tokens générés dans la même seconde restent différents
      jwtid: crypto.randomUUID(),
    }
  );
};

// Vérifier un Access Token
const verifierAccessToken = (token) => {
  const donnees = jwt.verify(token, accessSecret, {
    algorithms: ['HS256'],
  });

  if (donnees.type !== 'access') {
    throw new Error('Type de token invalide.');
  }

  return donnees;
};

// Vérifier un Refresh Token
const verifierRefreshToken = (token) => {
  const donnees = jwt.verify(token, refreshSecret, {
    algorithms: ['HS256'],
  });

  if (donnees.type !== 'refresh') {
    throw new Error('Type de token invalide.');
  }

  return donnees;
};

module.exports = {
  genererAccessToken,
  genererRefreshToken,
  verifierAccessToken,
  verifierRefreshToken,
};
