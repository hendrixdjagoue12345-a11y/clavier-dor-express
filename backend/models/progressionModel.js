
const pool = require('../config/db');

// Créer une progression pour une catégorie dans une partie
const creer = async (idPartie, idCategorie, connexion = pool) => {
  const [resultat] = await connexion.query(
    `INSERT INTO progression (id_partie, id_categorie)
     VALUES (?, ?)`,
    [idPartie, idCategorie]
  );

  return resultat.insertId;
};

// Récupérer une progression par son identifiant
const trouverParId = async (idProgression) => {
  const [lignes] = await pool.query(
    `SELECT *
     FROM progression
     WHERE id_progression = ?`,
    [idProgression]
  );

  return lignes[0] || null;
};

// Récupérer toutes les progressions d'une partie, avec le nom de la catégorie
const trouverParPartie = async (idPartie) => {
  const [lignes] = await pool.query(
    `SELECT pr.*, c.nom AS nom_categorie
     FROM progression pr
     INNER JOIN categorie c ON c.id_categorie = pr.id_categorie
     WHERE pr.id_partie = ?
     ORDER BY pr.id_categorie ASC`,
    [idPartie]
  );

  return lignes;
};

// Compter les boss vaincus dans une partie
const compterBossVaincus = async (idPartie, connexion = pool) => {
  const [lignes] = await connexion.query(
    `SELECT COUNT(*) AS total
     FROM progression
     WHERE id_partie = ?
     AND boss_vaincu = 1`,
    [idPartie]
  );

  return Number(lignes[0].total);
};


 // Récupérer la progression d'une catégorie dans une partie
const trouverParPartieEtCategorie = async (
  idPartie,
  idCategorie,
  connexion = pool
) => {
  const [lignes] = await connexion.query(
    `SELECT *
     FROM progression
     WHERE id_partie = ?
     AND id_categorie = ?`,
    [idPartie, idCategorie]
  );

  return lignes[0] || null;
};

// Modifier le score d'une progression
const modifierScore = async (idProgression, score, connexion = pool) => {
  const [resultat] = await connexion.query(
    `UPDATE progression
     SET score = ?
     WHERE id_progression = ?`,
    [score, idProgression]
  );

  return resultat.affectedRows > 0;
};

// Modifier l'état de victoire du boss
const modifierBossVaincu = async (
  idProgression,
  bossVaincu,
  connexion = pool
) => {
  const [resultat] = await connexion.query(
    `UPDATE progression
     SET boss_vaincu = ?
     WHERE id_progression = ?`,
    [bossVaincu ? 1 : 0, idProgression]
  );

  return resultat.affectedRows > 0;
};

module.exports = {
  creer,
  trouverParId,
  trouverParPartie,
  compterBossVaincus,
  trouverParPartieEtCategorie,
  modifierScore,
  modifierBossVaincu,
};
