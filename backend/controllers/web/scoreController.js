// Affichage et export PDF des scores

const historiqueService = require('../../services/historiqueService');
const pdfService = require('../../services/pdfService');

// Envoyer un PDF au navigateur comme un téléchargement
const preparerReponsePdf = (res, nomFichier) => {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${nomFichier}"`
  );
};

// Afficher l'historique du joueur et le classement
exports.afficherScores = async (req, res, next) => {
  try {
    const historique = await historiqueService.trouverHistorique(
      req.utilisateur.id
    );
    const meilleursScores = await historiqueService.trouverMeilleursScores();

    return res.render('jeu/scores', {
      titre: "Scores - Clavier d'Or",
      fichierCss: '/css/pages/scores.css',
      utilisateur: req.utilisateur,
      ...historique,
      meilleursScores,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

// Exporter l'historique des scores en PDF
exports.exporterHistoriquePdf = async (req, res, next) => {
  try {
    const historique = await historiqueService.trouverHistorique(
      req.utilisateur.id
    );

    // Récupérer le score par catégorie de chaque partie pour le détail du PDF
    const details = {};

    for (const partie of historique.parties) {
      const detail = await historiqueService.trouverDetailPartie(
        partie.idPartie,
        req.utilisateur.id
      );

      details[partie.idPartie] = detail.categories;
    }

    preparerReponsePdf(res, 'clavier-dor-scores.pdf');

    return pdfService.genererPdfHistorique(res, {
      utilisateur: req.utilisateur,
      historique,
      details,
    });
  } catch (erreur) {
    return next(erreur);
  }
};

