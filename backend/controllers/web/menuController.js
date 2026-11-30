
const categorieModel = require('../../models/categorieModel');
const jeuService = require('../../services/jeuService');

// Afficher le tableau de bord du joueur
exports.afficherMenu = async (req, res, next) => {
  try {
    // Récupérer les catégories depuis la base de données
    const categories = await categorieModel.trouverToutes();

    // Récupérer les parties en cours du joueur
    const partiesEnCours = await jeuService.trouverPartiesEnCours(
      req.utilisateur.id
    );

    // Afficher le menu avec les données récupérées
    return res.render('jeu/menu', {
      titre: "Menu - Clavier d'Or",
      fichierCss: '/css/pages/menu.css',
      utilisateur: req.utilisateur,
      categories,
      partieEnCours: partiesEnCours[0] || null,
    });
  } catch (erreur) {
    return next(erreur);
  }
};
