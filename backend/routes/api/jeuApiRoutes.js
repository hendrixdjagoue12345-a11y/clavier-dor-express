
const express = require('express');
const router = express.Router();

const jeuApiController = require('../../controllers/api/jeuApiController');
const authApiMiddleware = require('../../middleware/api/authApiMiddleware');

// Toutes les routes /api/jeu nécessitent une authentification
router.use('/jeu', authApiMiddleware.verifierAuthentification);

/**
 * @swagger
 * tags:
 *   name: Jeu
 *   description: Gestion des parties du joueur
 */

/**
 * @swagger
 * /api/jeu/parties:
 *   post:
 *     summary: Créer une nouvelle partie
 *     tags: [Jeu]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Partie créée avec ses cinq progressions.
 *       401:
 *         description: Authentification requise.
 */
router.post('/jeu/parties', jeuApiController.creerPartie);

/**
 * @swagger
 * /api/jeu/parties:
 *   get:
 *     summary: Récupérer toutes les parties du joueur
 *     tags: [Jeu]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des parties.
 *       401:
 *         description: Authentification requise.
 */
router.get('/jeu/parties', jeuApiController.trouverMesParties);

/**
 * @swagger
 * /api/jeu/parties/en-cours:
 *   get:
 *     summary: Récupérer les parties en cours
 *     tags: [Jeu]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des parties en cours.
 */
router.get(
  '/jeu/parties/en-cours',
  jeuApiController.trouverMesPartiesEnCours
);

/**
 * @swagger
 * /api/jeu/parties/{id}:
 *   get:
 *     summary: Consulter une partie précise
 *     tags: [Jeu]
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
 *         description: Détails de la partie.
 *       404:
 *         description: Partie introuvable.
 */
router.get('/jeu/parties/:id', jeuApiController.trouverMaPartie);

/**
 * @swagger
 * /api/jeu/parties/{id}/reprise:
 *   get:
 *     summary: Reprendre une partie en cours
 *     tags: [Jeu]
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
 *         description: Partie récupérée.
 *       400:
 *         description: Partie déjà terminée.
 *       404:
 *         description: Partie introuvable.
 */
router.get(
  '/jeu/parties/:id/reprise',
  jeuApiController.reprendrePartie
);

/**
 * @swagger
 * /api/jeu/parties/{id}:
 *   patch:
 *     summary: Sauvegarder une partie en cours
 *     tags: [Jeu]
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
 *         description: Partie sauvegardée.
 *       400:
 *         description: Partie déjà terminée.
 *       404:
 *         description: Partie introuvable.
 */
router.patch(
  '/jeu/parties/:id',
  jeuApiController.sauvegarderPartie
);

/**
 * @swagger
 * /api/jeu/parties/{id}/terminer:
 *   patch:
 *     summary: Terminer une partie
 *     tags: [Jeu]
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
 *         description: Partie terminée.
 *       404:
 *         description: Partie introuvable.
 */
router.patch(
  '/jeu/parties/:id/terminer',
  jeuApiController.terminerPartie
);

/**
 * @swagger
 * /api/jeu/parties/{id}/categories/{idCategorie}:
 *   get:
 *     summary: Afficher une catégorie de la partie
 *     tags: [Jeu]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: idCategorie
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Questions, réponses, jokers et prochaine question.
 *       400:
 *         description: Action refusée par les règles du jeu
 *       404:
 *         description: Partie ou catégorie introuvable
 */
router.get(
  '/jeu/parties/:id/categories/:idCategorie',
  jeuApiController.afficherCategorie
);

/**
 * @swagger
 * /api/jeu/parties/{id}/categories/{idCategorie}/reponse:
 *   post:
 *     summary: Répondre à une question
 *     tags: [Jeu]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: idCategorie
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - idQuestion
 *               - reponse
 *             properties:
 *               idQuestion:
 *                 type: integer
 *               reponse:
 *                 type: string
 *                 enum: [a, b, c, d]
 *     responses:
 *       200:
 *         description: Résultat de la réponse.
 *       400:
 *         description: Action refusée par les règles du jeu
 *       404:
 *         description: Partie ou catégorie introuvable
 */
router.post(
  '/jeu/parties/:id/categories/:idCategorie/reponse',
  jeuApiController.enregistrerReponse
);

/**
 * @swagger
 * /api/jeu/parties/{id}/categories/{idCategorie}/boss:
 *   post:
 *     summary: Répondre à la question du boss
 *     tags: [Jeu]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: idCategorie
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - idQuestion
 *               - reponse
 *             properties:
 *               idQuestion:
 *                 type: integer
 *               reponse:
 *                 type: string
 *                 enum: [a, b, c, d]
 *     responses:
 *       200:
 *         description: Résultat du boss (et fin de partie éventuelle).
 *       400:
 *         description: Action refusée par les règles du jeu
 *       404:
 *         description: Partie ou catégorie introuvable
 */
router.post(
  '/jeu/parties/:id/categories/:idCategorie/boss',
  jeuApiController.repondreBoss
);

/**
 * @swagger
 * /api/jeu/parties/{id}/categories/{idCategorie}/jokers/5050:
 *   post:
 *     summary: Utiliser le joker 50/50
 *     tags: [Jeu]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: idCategorie
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - idQuestion
 *             properties:
 *               idQuestion:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Les deux réponses restantes.
 *       400:
 *         description: Action refusée par les règles du jeu
 *       404:
 *         description: Partie ou catégorie introuvable
 */
router.post(
  '/jeu/parties/:id/categories/:idCategorie/jokers/5050',
  jeuApiController.activerJoker5050
);

/**
 * @swagger
 * /api/jeu/parties/{id}/categories/{idCategorie}/jokers/seconde-chance:
 *   post:
 *     summary: Utiliser le joker Seconde chance
 *     tags: [Jeu]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: idCategorie
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - idQuestion
 *             properties:
 *               idQuestion:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Seconde chance accordée.
 *       400:
 *         description: Action refusée par les règles du jeu
 *       404:
 *         description: Partie ou catégorie introuvable
 */
router.post(
  '/jeu/parties/:id/categories/:idCategorie/jokers/seconde-chance',
  jeuApiController.utiliserSecondeChance
);

/**
 * @swagger
 * /api/jeu/parties/{id}/categories/{idCategorie}/jokers/passer:
 *   post:
 *     summary: Utiliser le joker Passer
 *     tags: [Jeu]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: idCategorie
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - idQuestion
 *             properties:
 *               idQuestion:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Question passée.
 *       400:
 *         description: Action refusée par les règles du jeu
 *       404:
 *         description: Partie ou catégorie introuvable
 */
router.post(
  '/jeu/parties/:id/categories/:idCategorie/jokers/passer',
  jeuApiController.passerQuestion
);

/**
 * @swagger
 * /api/jeu/parties/{id}/categories/{idCategorie}/recommencer:
 *   post:
 *     summary: Recommencer une catégorie
 *     description: Possible uniquement si les 19 questions sont terminées avec moins de 15 bonnes réponses. Les réponses et le score de la catégorie sont effacés, les jokers consommés ne sont pas récupérés.
 *     tags: [Jeu]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: idCategorie
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Catégorie réinitialisée.
 *       400:
 *         description: La catégorie ne peut pas être recommencée.
 *       404:
 *         description: Partie ou catégorie introuvable.
 */
router.post(
  '/jeu/parties/:id/categories/:idCategorie/recommencer',
  jeuApiController.recommencerCategorie
);

module.exports = router;
