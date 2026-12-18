
const authService = require('../../services/authService');
const { poserCookies, effacerCookies } = require('../../utils/cookies');

// Nettoyer une valeur du formulaire : une chaîne vide si ce n'est pas du texte
// (un nombre, un tableau ou un objet n'a pas de méthode trim)
const nettoyerTexte = (valeur) =>
  typeof valeur === 'string' ? valeur.trim() : '';

// Lire le mot de passe : le middleware de validation le place dans motDePasse
const lireMotDePasse = (corps) =>
  corps?.motDePasse ?? corps?.mot_de_passe;

// Afficher le formulaire d'inscription
exports.afficherFormulaireInscription = (req, res) => {
  res.render('auth/inscription', {
    titre: "Inscription - Clavier d'Or",
    fichierCss: '/css/pages/auth.css',
    fichierJs: '/js/auth.js',
    erreur: null,
    nom: '',
    email: '',
  });
};

// Traiter l'inscription

exports.inscrire = async (req, res, next) => {
  const nom = nettoyerTexte(req.body.nom);
  const email = nettoyerTexte(req.body.email).toLowerCase();
  const motDePasse = lireMotDePasse(req.body);
  const confirmationMotDePasse = req.body.confirmation_mot_de_passe;

  // Préparer les données nécessaires au réaffichage du formulaire
  const donneesInscription = {
    titre: "Inscription - Clavier d'Or",
    fichierCss: '/css/pages/auth.css',
    fichierJs: '/js/auth.js',
    nom: nom || '',
    email: email || '',
  };

  // Vérifier les champs obligatoires
  if (!nom || !email || !motDePasse || !confirmationMotDePasse) {
    return res.status(400).render('auth/inscription', {
      ...donneesInscription,
      erreur: 'Tous les champs sont obligatoires.',
    });
  }

  // Vérifier la longueur du mot de passe
  if (motDePasse.length < 8) {
    return res.status(400).render('auth/inscription', {
      ...donneesInscription,
      erreur: 'Le mot de passe doit contenir au moins 8 caractères.',
    });
  }

  // Vérifier la confirmation du mot de passe
  if (motDePasse !== confirmationMotDePasse) {
    return res.status(400).render('auth/inscription', {
      ...donneesInscription,
      erreur: 'Les mots de passe ne correspondent pas.',
    });
  }

  try {
    await authService.inscrire(nom, email, motDePasse);

    return res.redirect('/connexion');
  } catch (erreur) {
    if (
      erreur.code === 'EMAIL_DEJA_UTILISE' ||
      erreur.code === 'ER_DUP_ENTRY'
    ) {
      return res.status(409).render('auth/inscription', {
        ...donneesInscription,
        erreur: 'Cette adresse e-mail est déjà utilisée.'
      });
    }

    return next(erreur);
  }
};


// Afficher le formulaire de connexion
exports.afficherFormulaireConnexion = (req, res) => {
  res.render('auth/connexion', {
    titre: "Connexion - Clavier d'Or",
    fichierCss: '/css/pages/auth.css',
    fichierJs: '/js/auth.js',
    erreur: null,
    email: '',
  });
};

// Traiter la connexion
exports.connecter = async (req, res, next) => {
  const email = nettoyerTexte(req.body.email).toLowerCase();
  const motDePasse = lireMotDePasse(req.body);

  if (!email || typeof motDePasse !== 'string' || !motDePasse) {
    return res.status(400).render('auth/connexion', {
      titre: "Connexion - Clavier d'Or",
      fichierCss: '/css/pages/auth.css',
      fichierJs: '/js/auth.js',
      erreur: 'Tous les champs sont obligatoires.',
      email: email || '',
    });
  }

  try {
    // Vérifier les identifiants et récupérer les tokens
    const { accessToken, refreshToken } =
      await authService.connecter(email, motDePasse);

    // Stocker les tokens dans des cookies HttpOnly
    poserCookies(res, accessToken, refreshToken);

    return res.redirect('/menu');
  } catch (erreur) {
    if (erreur.code === 'IDENTIFIANTS_INVALIDES') {
      return res.status(401).render('auth/connexion', {
        titre: "Connexion - Clavier d'Or",
        fichierCss: '/css/pages/auth.css',
        fichierJs: '/js/auth.js',
        erreur: 'Adresse e-mail ou mot de passe incorrect.',
        email,
      });
    }

    return next(erreur);
  }
};

// Renouveler les tokens
exports.renouveler = async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;

  if (!refreshToken) {
    effacerCookies(res);
    return res.redirect('/connexion');
  }

  try {
    // Vérifier l'ancien Refresh Token et effectuer sa rotation
    const { accessToken, refreshToken: nouveauRefreshToken } =
      await authService.renouveler(refreshToken);

    // Remplacer les cookies (le Refresh Token est null si la requête est tolérée)
    poserCookies(res, accessToken, nouveauRefreshToken);

    return res.redirect('/menu');
  } catch (erreur) {
    // Refresh Token invalide ou utilisateur introuvable
    effacerCookies(res);

    return res.redirect('/connexion');
  }
};

// Déconnecter l'utilisateur
exports.deconnecter = async (req, res, next) => {
  const refreshToken = req.cookies?.refreshToken;

  try {
    // Révoquer le Refresh Token dans la base de données
    await authService.deconnecter(refreshToken);

    // Supprimer les cookies du navigateur
    effacerCookies(res);

    return res.redirect('/connexion');
  } catch (erreur) {
    return next(erreur);
  }
};
