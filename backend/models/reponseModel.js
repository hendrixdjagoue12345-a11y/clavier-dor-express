
const pool = require('../config/db');
const { JOKERS } = require('../config/regles');

// Enregistrer une réponse donnée par le joueur

const creer = async (
  idPartie,
  idQuestion,
  reponseDonnee,
  estCorrecte,
  idJokerUtilise = null,
  secondeChanceEnAttente = false,
  reponse5050 = null,
  connexion = pool
) => {
  const [resultat] = await connexion.query(
    `INSERT INTO reponse_enregistre
      (
        id_partie,
        id_question,
        reponse_donnee,
        est_correcte,
        id_joker_utilise,
        seconde_chance_en_attente,
        reponse_50_50
      )
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      idPartie,
      idQuestion,
      reponseDonnee,
      estCorrecte ? 1 : 0,
      idJokerUtilise,
      secondeChanceEnAttente ? 1 : 0,
      reponse5050
    ]
  );

  return resultat.insertId;
};

// Récupérer une réponse par son identifiant
const trouverParId = async (idReponse) => {
  const [lignes] = await pool.query(
    `SELECT *
     FROM reponse_enregistre
     WHERE id_reponse_enregistre = ?`,
    [idReponse]
  );

  return lignes[0] || null;
};

// Récupérer toutes les réponses d'une partie
const trouverParPartie = async (idPartie, connexion = pool) => {
  const [lignes] = await connexion.query(
    `SELECT r.*, j.nom AS nom_joker
     FROM reponse_enregistre r
     LEFT JOIN joker j
       ON r.id_joker_utilise = j.id_joker
     WHERE r.id_partie = ?
     ORDER BY r.date_reponse ASC`,
    [idPartie]
  );

  return lignes;
};

// Récupérer la réponse donnée à une question précise
const trouverParPartieEtQuestion = async (
  idPartie,
  idQuestion,
  connexion = pool
) => {
  const [lignes] = await connexion.query(
    `SELECT *
     FROM reponse_enregistre
     WHERE id_partie = ?
     AND id_question = ?`,
    [idPartie, idQuestion]
  );

  return lignes[0] || null;
};

// Modifier une réponse, notamment après une Seconde chance

const modifier = async (
  idPartie,
  idQuestion,
  reponseDonnee,
  estCorrecte,
  idJokerUtilise = null,
  secondeChanceEnAttente = false,
  reponse5050 = null,
  connexion = pool
) => {
  const [resultat] = await connexion.query(
    `UPDATE reponse_enregistre
     SET reponse_donnee = ?,
         est_correcte = ?,
         id_joker_utilise = ?,
         seconde_chance_en_attente = ?,
         reponse_50_50 = ?,
         date_reponse = CURRENT_TIMESTAMP
     WHERE id_partie = ?
     AND id_question = ?`,
    [
      reponseDonnee,
      estCorrecte ? 1 : 0,
      idJokerUtilise,
      secondeChanceEnAttente ? 1 : 0,
      reponse5050,
      idPartie,
      idQuestion
    ]
  );

  return resultat.affectedRows;
};


// Compter les bonnes réponses parmi les 19 premières questions
const compterBonnesReponses = async (
  idPartie,
  idCategorie,
  connexion = pool
) => {
  const [lignes] = await connexion.query(
    `SELECT COUNT(*) AS total
     FROM reponse_enregistre r
     INNER JOIN question q
       ON r.id_question = q.id_question
     WHERE r.id_partie = ?
     AND q.id_categorie = ?
     AND r.est_correcte = 1
     AND r.seconde_chance_en_attente = 0
     AND q.id_question <> (
       SELECT id_question
       FROM question
       WHERE id_categorie = ?
       ORDER BY id_question DESC
       LIMIT 1
     )`,
    [idPartie, idCategorie, idCategorie]
  );

  return lignes[0].total;
};

// Compter les questions réellement terminées dans une catégorie
const compterReponsesParPartieEtCategorie = async (
  idPartie,
  idCategorie,
  connexion = pool
) => {
  const [lignes] = await connexion.query(
    `SELECT COUNT(*) AS total
     FROM reponse_enregistre r
     INNER JOIN question q
       ON r.id_question = q.id_question
     LEFT JOIN joker j
       ON r.id_joker_utilise = j.id_joker
     WHERE r.id_partie = ?
     AND q.id_categorie = ?
     AND r.seconde_chance_en_attente = 0
     AND (
       r.reponse_donnee IS NOT NULL
       OR j.nom = ?
     )`,
    [idPartie, idCategorie, JOKERS.PASSER]
  );

  return lignes[0].total;
};

// Supprimer les réponses d'une catégorie lors d'un recommencement
const supprimerParPartieEtCategorie = async (
  idPartie,
  idCategorie,
  connexion = pool
) => {
  const [resultat] = await connexion.query(
    `DELETE r
     FROM reponse_enregistre r
     INNER JOIN question q
       ON r.id_question = q.id_question
     WHERE r.id_partie = ?
     AND q.id_categorie = ?`,
    [idPartie, idCategorie]
  );

  return resultat.affectedRows;
};

module.exports = {
  creer,
  trouverParId,
  trouverParPartie,
  trouverParPartieEtQuestion,
  modifier,
  compterBonnesReponses,
  compterReponsesParPartieEtCategorie,
  supprimerParPartieEtCategorie,
};
