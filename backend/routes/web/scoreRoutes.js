// Routes des scores : page d'historique et export PDF

const express = require('express');
const router = express.Router();

const scoreController = require('../../controllers/web/scoreController');
const authMiddleware = require('../../middleware/web/authMiddleware');

// Protéger uniquement les routes /scores
router.use('/scores', authMiddleware.verifierAuthentification);

// Afficher l'historique et le classement
router.get('/scores', scoreController.afficherScores);

// Exporter l'historique en PDF
router.get('/scores/export.pdf', scoreController.exporterHistoriquePdf);

module.exports = router;
