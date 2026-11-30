
// Définit les routes pour démarrer une partie, répondre et consulter les résultats.

const express = require('express');
const router = express.Router();

const jeuController = require('../../controllers/web/jeuController');
const authMiddleware = require('../../middleware/web/authMiddleware');

// Protéger toutes les routes du jeu
router.use(authMiddleware.verifierAuthentification);

// Créer une nouvelle partie
router.post('/jeu/nouvelle-partie', jeuController.creerPartie);

// Afficher ou reprendre une partie
router.get('/jeu/:idPartie', jeuController.afficherPartie);

// Afficher une catégorie et ses questions
router.get(
  '/jeu/:idPartie/categorie/:idCategorie',
  jeuController.afficherCategorie
);

// Enregistrer une réponse classique
router.post(
  '/jeu/:idPartie/categorie/:idCategorie/reponse',
  jeuController.enregistrerReponse
);

// Répondre à la question du boss
router.post(
  '/jeu/:idPartie/categorie/:idCategorie/boss',
  jeuController.repondreBoss
);

// Activer le joker 50/50
router.post(
  '/jeu/:idPartie/categorie/:idCategorie/joker/5050',
  jeuController.activerJoker5050
);

// Utiliser le joker Seconde chance
router.post(
  '/jeu/:idPartie/categorie/:idCategorie/joker/seconde-chance',
  jeuController.utiliserSecondeChance
);

// Utiliser le joker Passer
router.post(
  '/jeu/:idPartie/categorie/:idCategorie/joker/passer',
  jeuController.passerQuestion
);

// Sauvegarder une partie
router.post('/jeu/:idPartie/sauvegarder', jeuController.sauvegarderPartie);

// Terminer une partie
router.post('/jeu/:idPartie/terminer', jeuController.terminerPartie);

module.exports = router;
