# Clavier d’Or

## Présentation

**Clavier d’Or** est une application web de quiz permettant aux joueurs de tester leurs connaissances à travers cinq catégories : algorithmes, métiers de l’informatique, logique, culture générale et anglais.

Chaque catégorie comporte 20 questions, dont une question finale appelée « Boss ». Le jeu propose également des jokers pour aider les joueurs au cours de leur progression.

## Technologies utilisées

- **Node.js** et **Express.js** : développement du serveur.
- **EJS** : génération des interfaces utilisateur.
- **MySQL** : gestion de la base de données.
- **JavaScript** et **CSS** : interactions et mise en forme.
- **Git** et **GitHub** : gestion du code source.

## Prérequis

Avant de commencer, installer :

- [Node.js](https://nodejs.org/)
- [MySQL](https://dev.mysql.com/downloads/)
- Git

## Installation

### 1. Cloner le dépôt

```bash
git clone https://github.com/hendrixdjagoue12345-a11y/clavier-dor-express.git
```

Accéder au projet :

```bash
cd clavier-dor-express
```

### 2. Installer les dépendances

```bash
cd backend
npm install
```

### 3. Configurer la base de données

- Démarrer MySQL.
- Créer la base de données du projet.
- Importer le script SQL de création et les données initiales.
- Configurer les informations de connexion dans le fichier `.env`.

Le fichier `.env` doit rester privé et ne doit pas être publié sur GitHub.

## 4. Démarrer l'application

L'application démarre depuis le fichier `server.js`, qui initialise le serveur HTTP et utilise `app.js` pour récupérer la configuration de l'application Express.

- `server.js` : point d'entrée du serveur et lancement de l'écoute sur le port 3000.
- `app.js` : configuration de l'application Express, des middlewares, des routes, des vues EJS et des fichiers statiques.

Depuis le dossier `backend`, exécuter :

**En mode développement :**

```bash
npm run dev
```

**En mode normal :**

```bash
npm start
```

Ces commandes exécutent le fichier `server.js` grâce aux scripts définis dans `package.json`.

Une fois le serveur démarré, accéder à l'application depuis :

**http://localhost:3000**

## Tests

Pour exécuter les tests automatisés :

```bash
npm test
```

## Structure du projet

```text
clavier-dor-express/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── app.js
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   └── views/
│
└── README.md
```

---

**Clavier d’Or — Projet de développement informatique.**