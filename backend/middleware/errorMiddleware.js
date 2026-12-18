const errorMiddleware = (erreur, req, res, next) => {
  if (res.headersSent) {
    return next(erreur);
  }

  // Identifier les doublons : e-mail déjà utilisé, ou action déjà enregistrée
  // (par exemple un double clic sur une réponse)
  const doublonEmail =
    erreur.code === 'EMAIL_DEJA_UTILISE' ||
    (erreur.code === 'ER_DUP_ENTRY' && /email/i.test(erreur.sqlMessage || ''));
  const doublon = doublonEmail || erreur.code === 'ER_DUP_ENTRY';

  // Déterminer le statut HTTP approprié
  const statut = doublon ? 409 : erreur.status || 500;

  // Journaliser uniquement les vraies pannes, pas les refus normaux (400, 401, 404...)
  if (statut >= 500) {
    console.error(erreur);
  }

  // Message affiché à l'utilisateur : jamais le texte brut d'une erreur SQL ou d'une panne
  let message = 'Une erreur interne est survenue.';

  if (doublonEmail) {
    message = 'Cette adresse e-mail est déjà utilisée.';
  } else if (doublon) {
    message = 'Cette action a déjà été enregistrée.';
  } else if (statut < 500) {
    message = erreur.message;
  }

  // Réponse JSON pour l'application mobile
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(statut).json({ succes: false, message });
  }

  // Réafficher le formulaire Web en cas d'erreur de validation
  if (
    req.method === 'POST' &&
    req.path === '/inscription' &&
    erreur.status === 400
  ) {
    return res.status(400).render('auth/inscription', {
      titre: "Inscription - Clavier d'Or",
      fichierCss: '/css/pages/auth.css',
      fichierJs: '/js/auth.js',
      erreur: message,
      nom: req.body?.nom || '',
      email: req.body?.email || '',
    });
  }

  // Réafficher le formulaire de connexion en cas d'erreur de validation
  if (
    req.method === 'POST' &&
    req.path === '/connexion' &&
    erreur.status === 400
  ) {
    return res.status(400).render('auth/connexion', {
      titre: "Connexion - Clavier d'Or",
      fichierCss: '/css/pages/auth.css',
      fichierJs: '/js/auth.js',
      erreur: message,
      email: typeof req.body?.email === 'string' ? req.body.email : '',
    });
  }

  // Réponse JSON pour les requêtes fetch du jeu (le navigateur attend du JSON)
  if (req.accepts(['html', 'json']) === 'json') {
    return res.status(statut).json({ succes: false, message });
  }

  // Réponse pour les autres erreurs Web
  return res.status(statut).send(message);
};

module.exports = errorMiddleware;
