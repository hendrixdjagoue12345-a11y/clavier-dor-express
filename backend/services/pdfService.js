// Export PDF de l'historique des scores (bibliothèque pdfkit)
// Le PDF est écrit directement dans le flux fourni (la réponse HTTP).

const PDFDocument = require('pdfkit');
const { NB_CATEGORIES } = require('../config/regles');

const MARGE = 50;
const HAUTEUR_LIGNE = 24;

// Colonnes du tableau : titre et largeur en points
const COLONNES = [
  { titre: 'Date', largeur: 140 },
  { titre: 'Statut', largeur: 90 },
  { titre: 'Score', largeur: 90 },
  { titre: 'Boss vaincus', largeur: 90 },
  { titre: "Clavier d'Or", largeur: 85 },
];

const pad = (n) => String(n).padStart(2, '0');

// Formater une date en JJ/MM/AAAA HH:MM
const formaterDate = (valeur) => {
  const d = new Date(valeur);
  return (
    `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}`
  );
};

// Écrire une ligne de texte : une cellule par colonne, puis un trait de séparation
const dessinerLigne = (doc, cellules, gras = false) => {
  const y = doc.y;
  let x = MARGE;

  doc.font(gras ? 'Helvetica-Bold' : 'Helvetica').fontSize(10).fillColor('#222222');

  COLONNES.forEach((colonne, i) => {
    doc.text(cellules[i], x, y + 7, { width: colonne.largeur, lineBreak: false });
    x += colonne.largeur;
  });

  const bas = y + HAUTEUR_LIGNE;
  doc.moveTo(MARGE, bas).lineTo(545, bas).strokeColor('#CCCCCC').stroke();
  doc.y = bas;
};

// PDF : historique des scores d'un joueur
const genererPdfHistorique = (flux, { utilisateur, historique }) => {
  const { parties, resume } = historique;

  const doc = new PDFDocument({
    size: 'A4',
    margin: MARGE,
    info: { Title: "Clavier d'Or - Historique des scores", Author: "Clavier d'Or" },
  });
  doc.pipe(flux);

  // Titre et informations du joueur
  doc.font('Helvetica-Bold').fontSize(22).fillColor('#B8860B').text("Clavier d'Or");
  doc.font('Helvetica').fontSize(14).fillColor('#222222').text('Historique des scores');
  doc.moveDown(0.5);
  doc.fontSize(10).fillColor('#777777').text(
    `Joueur : ${utilisateur.nom} - Exporté le ${formaterDate(new Date())}`
  );
  doc.moveDown(0.5);
  doc.fillColor('#222222').text(
    `${resume.nombreParties} partie(s) jouée(s), meilleur score : ${resume.meilleurScore}, ` +
    `Clavier d'Or obtenus : ${resume.clavierDorObtenus}`
  );
  doc.moveDown(1.5);

  if (parties.length === 0) {
    doc.text("Aucune partie enregistrée pour l'instant.");
    return doc.end();
  }

  // Tableau des parties, avec l'en-tête répété à chaque page
  dessinerLigne(doc, COLONNES.map((c) => c.titre), true);

  parties.forEach((partie) => {
    if (doc.y + HAUTEUR_LIGNE > doc.page.height - MARGE) {
      doc.addPage();
      dessinerLigne(doc, COLONNES.map((c) => c.titre), true);
    }

    dessinerLigne(doc, [
      formaterDate(partie.dateCreation),
      partie.statut === 'terminee' ? 'Terminée' : 'En cours',
      `${partie.scoreTotal} / ${partie.scoreMaximum}`,
      `${partie.bossVaincus} / ${NB_CATEGORIES}`,
      partie.clavierDor ? 'Oui' : '-',
    ]);
  });

  return doc.end();
};

module.exports = { genererPdfHistorique };
