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

// Sauvegarder une partie
router.post('/jeu/:idPartie/sauvegarder', jeuController.sauvegarderPartie);

// Terminer une partie
router.post('/jeu/:idPartie/terminer', jeuController.terminerPartie);

module.exports = router;