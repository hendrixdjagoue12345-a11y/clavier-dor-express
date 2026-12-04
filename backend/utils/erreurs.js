// Crée une erreur "métier" : une règle du jeu ou une vérification qui échoue.
// Le statut HTTP permet à errorMiddleware d'afficher le vrai message au joueur
// (400 = requête invalide, 404 = élément introuvable).
// Sans statut, l'erreur est traitée comme une panne serveur (500) et son message est masqué.
const erreurMetier = (message, statut = 400) => {
  const erreur = new Error(message);
  erreur.status = statut;
  return erreur;
};

module.exports = { erreurMetier };
