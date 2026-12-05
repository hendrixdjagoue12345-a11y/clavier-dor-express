// Routes API des scores

const express = require('express');
const router = express.Router();

const scoreApiController = require('../../controllers/api/scoreApiController');
const authApiMiddleware = require('../../middleware/api/authApiMiddleware');

router.use('/scores', authApiMiddleware.verifierAuthentification);

/**
 * @swagger
 * tags:
 *   name: Scores
 *   description: Historique et classement
 */

/**
 * @swagger
 * /api/scores:
 *   get:
 *     summary: Historique des parties du joueur avec un résumé
 *     tags: [Scores]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des parties (score total, boss vaincus, Clavier d'Or) et résumé.
 */
router.get('/scores', scoreApiController.trouverHistorique);

/**
 * @swagger
 * /api/scores/meilleurs:
 *   get:
 *     summary: Classement des meilleures parties terminées
 *     tags: [Scores]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Top 10 des parties.
 */
router.get('/scores/meilleurs', scoreApiController.trouverMeilleursScores);

/**
 * @swagger
 * /api/scores/parties/{id}:
 *   get:
 *     summary: Détail des scores d'une partie, catégorie par catégorie
 *     tags: [Scores]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Détail de la partie.
 *       404:
 *         description: Partie introuvable.
 */
router.get('/scores/parties/:id', scoreApiController.trouverDetailPartie);

module.exports = router;
