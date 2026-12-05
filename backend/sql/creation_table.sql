-- Clavier d'Or : schéma complet de la base de données (10 tables)
-- Généré à partir de l'état réel de la base (SHOW CREATE TABLE).
-- Ordre d'exécution : 1) ce fichier  2) questions.sql (les 100 questions)

CREATE DATABASE clavier_dor
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE clavier_dor;

-- Rôles des utilisateurs (Joueur, Administrateur)
CREATE TABLE role (
  id_role  INT AUTO_INCREMENT PRIMARY KEY,
  libelle  VARCHAR(50) NOT NULL UNIQUE
);

-- Comptes utilisateurs (inscription / connexion)
CREATE TABLE utilisateur (
  id_utilisateur  INT AUTO_INCREMENT PRIMARY KEY,
  nom             VARCHAR(100) NOT NULL,
  email           VARCHAR(150) NOT NULL UNIQUE,
  mot_de_passe    VARCHAR(255) NOT NULL,  -- toujours haché (bcrypt), jamais en clair
  id_role         INT NOT NULL,
  FOREIGN KEY (id_role) REFERENCES role(id_role)
);

-- Refresh Tokens : seul le hash SHA-256 du token est stocké
-- Une "famille" regroupe les tokens issus d'une même connexion (rotation et détection de réutilisation)
CREATE TABLE refresh_token (
  id_refresh_token   INT AUTO_INCREMENT PRIMARY KEY,
  id_utilisateur     INT NOT NULL,
  token_hash         CHAR(64) NOT NULL UNIQUE,
  famille_id         CHAR(36) NOT NULL,
  date_creation      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  date_expiration    DATETIME NOT NULL,
  date_revocation    DATETIME DEFAULT NULL,
  remplace_par_hash  CHAR(64) DEFAULT NULL,
  FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE
);

CREATE INDEX idx_refresh_token_utilisateur ON refresh_token (id_utilisateur);
CREATE INDEX idx_refresh_token_famille ON refresh_token (famille_id);

-- Parties jouées (nouvelle partie, reprise, historique)
CREATE TABLE partie (
  id_partie                 INT AUTO_INCREMENT PRIMARY KEY,
  id_utilisateur            INT NOT NULL,
  date_creation             DATETIME DEFAULT CURRENT_TIMESTAMP,
  date_debut                DATETIME DEFAULT NULL,  -- renseignée à la première réponse
  date_derniere_sauvegarde  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  statut                    ENUM('en_cours', 'terminee') NOT NULL DEFAULT 'en_cours',
  FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE
);

-- Catégories du quiz
CREATE TABLE categorie (
  id_categorie  INT AUTO_INCREMENT PRIMARY KEY,
  nom           VARCHAR(100) NOT NULL UNIQUE
);

-- Questions (20 par catégorie : 19 questions classiques + 1 boss, la dernière par id)
CREATE TABLE question (
  id_question    INT AUTO_INCREMENT PRIMARY KEY,
  id_categorie   INT NOT NULL,
  enonce         TEXT NOT NULL,
  reponse_a      VARCHAR(255) NOT NULL,
  reponse_b      VARCHAR(255) NOT NULL,
  reponse_c      VARCHAR(255) NOT NULL,
  reponse_d      VARCHAR(255) NOT NULL,
  bonne_reponse  ENUM('a', 'b', 'c', 'd') NOT NULL,
  FOREIGN KEY (id_categorie) REFERENCES categorie(id_categorie)
);

-- Progression d'une partie dans chaque catégorie (score + boss vaincu ou non)
CREATE TABLE progression (
  id_progression  INT AUTO_INCREMENT PRIMARY KEY,
  id_partie       INT NOT NULL,
  id_categorie    INT NOT NULL,
  score           INT NOT NULL DEFAULT 0,
  boss_vaincu     TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (id_partie) REFERENCES partie(id_partie) ON DELETE CASCADE,
  FOREIGN KEY (id_categorie) REFERENCES categorie(id_categorie),
  UNIQUE (id_partie, id_categorie)  -- une seule progression par catégorie et par partie
);

-- Types de jokers disponibles
CREATE TABLE joker (
  id_joker     INT AUTO_INCREMENT PRIMARY KEY,
  nom          VARCHAR(50) NOT NULL UNIQUE,
  description  VARCHAR(255)
);

-- Stock de jokers d'une progression (quantité de départ et quantité restante)
CREATE TABLE progression_joker (
  id_progression_joker  INT AUTO_INCREMENT PRIMARY KEY,
  id_progression        INT NOT NULL,
  id_joker              INT NOT NULL,
  quantite_initiale     INT NOT NULL DEFAULT 1,
  quantite_restante     INT NOT NULL DEFAULT 1,
  FOREIGN KEY (id_progression) REFERENCES progression(id_progression) ON DELETE CASCADE,
  FOREIGN KEY (id_joker) REFERENCES joker(id_joker),
  UNIQUE (id_progression, id_joker),
  CHECK (quantite_restante >= 0 AND quantite_restante <= quantite_initiale)
);

-- Réponses données pendant une partie (permet de reprendre en plein quiz)
-- reponse_donnee est NULL tant que le joueur n'a pas répondu (question passée ou 50/50 activé)
CREATE TABLE reponse_enregistre (
  id_reponse_enregistre      INT AUTO_INCREMENT PRIMARY KEY,
  id_partie                  INT NOT NULL,
  id_question                INT NOT NULL,
  reponse_donnee             ENUM('a', 'b', 'c', 'd') DEFAULT NULL,
  id_joker_utilise           INT DEFAULT NULL,
  est_correcte               TINYINT(1) NOT NULL,
  seconde_chance_en_attente  TINYINT(1) NOT NULL DEFAULT 0,
  reponse_50_50              ENUM('a', 'b', 'c', 'd') DEFAULT NULL,  -- mauvaise réponse conservée avec la bonne
  date_reponse               DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_partie) REFERENCES partie(id_partie) ON DELETE CASCADE,
  FOREIGN KEY (id_question) REFERENCES question(id_question),
  FOREIGN KEY (id_joker_utilise) REFERENCES joker(id_joker),
  UNIQUE (id_partie, id_question)  -- une même question n'est répondue qu'une fois par partie
);

-- Données de base
-- Les catégories doivent rester dans cet ordre (ids 1 à 5 utilisés par questions.sql)

INSERT INTO role (libelle) VALUES
  ('Joueur'),
  ('Administrateur');

INSERT INTO categorie (nom) VALUES
  ('Algorithmes'),
  ('Métiers de l''informatique'),
  ('Logique'),
  ('Culture générale'),
  ('Anglais');

INSERT INTO joker (nom, description) VALUES
  ('50/50', 'Supprime deux mauvaises réponses'),
  ('Passer', 'Passe la question sans pénalité'),
  ('Seconde chance', 'Permet de répondre une deuxième fois après une mauvaise réponse');
