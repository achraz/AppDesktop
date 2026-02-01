// dataService.js
const db = require('./db');
db.pragma('foreign_keys = ON');


// Ajouter un client
function ajouterClient(cin, nom, prenom, telephone, adresse, nbimm) {
  console.log("=> Insertion client:", cin, nom, prenom, telephone, adresse, nbimm);
  const stmt = db.prepare('INSERT INTO clients (cin, nom, prenom, telephone, adresse, nbimm) VALUES (?, ?, ?, ?, ?, ?)');
  stmt.run(cin, nom, prenom, telephone, adresse, nbimm);
}

function getClients() {
  const stmt = db.prepare('SELECT * FROM clients');
  return stmt.all(); // Renvoie tous les clients
}


function supprimerClient(cin) {
  const stmt = db.prepare('DELETE FROM clients WHERE cin = ?');
  stmt.run(cin);
}

function mettreAJourClient(client) {
  const clientExistant = db.prepare('SELECT * FROM clients WHERE cin = ?').get(client.cin);

  if (clientExistant) {
    // Mise à jour
    const stmt = db.prepare(`
      UPDATE clients SET
        nom = ?,
        prenom = ?,
        telephone = ?,
        adresse = ?,
      WHERE cin = ?
    `);
    stmt.run(client.nom, client.prenom, client.telephone, client.adresse, client.cin);
  } else {
    // Ajout
    const stmt = db.prepare(`
      INSERT INTO clients (cin, nom, prenom, telephone, adresse)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(client.cin, client.nom, client.prenom, client.telephone, client.adresse);
  }
}






// Ajouter un proprietaire
function ajouterProprietaire(cin, nom, prenom, telephone, adresse, nbIL) {
  console.log("=> Insertion proprietaire:", cin, nom, prenom, telephone, adresse, nbIL);
  const stmt = db.prepare('INSERT INTO proprietaires (cin, nom, prenom, telephone, adresse, nbIL) VALUES (?, ?, ?, ?, ?, ?)');
  stmt.run(cin, nom, prenom, telephone, adresse, nbIL);
}

function getProprietaires() {
  const stmt = db.prepare('SELECT * FROM proprietaires');
  return stmt.all(); // Renvoie tous les clients
}


function supprimerProprietaire(cin) {
  const stmt = db.prepare('DELETE FROM proprietaires WHERE cin = ?');
  stmt.run(cin);
}

function mettreAJourProprietaire(proprietaire) {
  const proprietaireExistant  = db.prepare('SELECT * FROM proprietaires WHERE cin = ?').get(proprietaire.cin);

  if (proprietaireExistant) {
    // Mise à jour
    const stmt = db.prepare(`
      UPDATE proprietaires SET
        nom = ?,
        prenom = ?,
        telephone = ?,
        adresse = ?,
        nbIL = ?
      WHERE cin = ?
    `);
    stmt.run(proprietaire.nom, proprietaire.prenom, proprietaire.telephone, proprietaire.adresse, proprietaire.nbIL, proprietaire.cin);
  } else {
    // Ajout
    const stmt = db.prepare(`
      INSERT INTO proprietaires (cin, nom, prenom, telephone, adresse, nbIL)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(proprietaire.cin, proprietaire.nom, proprietaire.prenom, proprietaire.telephone, proprietaire.adresse, proprietaire.nbIL);
  }
}











// Convertir image buffer en base64 pour le front
function toBase64(buffer) {
  return buffer ? Buffer.from(buffer).toString("base64") : null;
}

function ajouterImmeubleAvecImages(immeuble) {
  const stmt = db.prepare(`
    INSERT INTO immeubles (adresse_imm, superficie, type_immeuble, montant_estime, type_location, commentaire, cin_proprietaire)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    immeuble.adresse_imm,
    immeuble.superficie,
    immeuble.type_immeuble,
    immeuble.montant_estime,
    immeuble.type_location,
    immeuble.commentaire,
    immeuble.cin_proprietaire
  );

  const idImmeuble = result.lastInsertRowid;

  // ✅ boucle sur images
  const insertImage = db.prepare(`INSERT INTO images_immeuble (id_immeuble, image) VALUES (?, ?)`);
  for (const image of immeuble.images || []) {
    insertImage.run(idImmeuble, Buffer.from(image));
  }
}

function getAllImmeublesAvecImages() {
  const immeubles = db.prepare("SELECT * FROM immeubles").all();

  const getImages = db.prepare("SELECT image FROM images_immeuble WHERE id_immeuble = ?");

  return immeubles.map(imm => {
    const images = getImages.all(imm.id).map(img => toBase64(img.image));
    return { ...imm, images };
  });
}


function getNombreImmeublesParProprietaire(cin) {
  const row = db.prepare(`SELECT COUNT(*) as count FROM immeubles WHERE cin_proprietaire = ?`).get(cin);
  return row.count;
}


function getNombreImmeublesParClient(cin) {
  const row = db.prepare(`SELECT COUNT(*) as count FROM contrats WHERE cin_client = ?`).get(cin);
  return row.count;
}



// Ajouter un contrat
function ajouterContrat(contrat) {
  try {
    const stmt = db.prepare(`
      INSERT INTO contrats (cin_client, cin_proprietaire, id_immeuble, date_debut, date_fin, montant, type_contrat)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      contrat.cin_client,
      contrat.cin_proprietaire,
      contrat.id_immeuble,
      contrat.date_debut,
      contrat.date_fin,
      contrat.montant,
      contrat.type_contrat
    );
  } catch (err) {
    console.error("Erreur lors de l'ajout du contrat :", err.message);
    throw err;
  }
}


// Récupérer tous les contrats
function getContrats() {
  return db.prepare('SELECT * FROM contrats').all();
}


function supprimerContrat(cin_client, id_immeuble, date_debut) {
  db.prepare(`
    DELETE FROM contrats
    WHERE cin_client = ? AND id_immeuble = ? AND date_debut = ?
  `).run(cin_client, id_immeuble, date_debut);
}



function getTypeLocationByImmeubleId(id_immeuble) {
  const stmt = db.prepare('SELECT type_location FROM immeubles WHERE id = ?');
  const row = stmt.get(id_immeuble);
  return row ? row.type_location : null;
}



function getContratsByCin(cin) {
  return db.prepare(`
    SELECT id, montant, date_debut, date_fin
    FROM contrats
    WHERE cin_client = ?
  `).all(cin);
}



// main.js
function getPaiementsByContrat(id_contrat){
  return db.prepare(`
    SELECT mois, montant_paye FROM paiements WHERE id_contrat = ?
  `).all(id_contrat);
};




function ajouterPaiementEtMettreAJourWallet(id_contrat, mois, montant_paye, date_paiement) {
  // mois = ex: "Aug"
  // date_paiement est une string ou Date

  // Extraire l'année à partir de date_paiement
  const date = new Date(date_paiement);
  const annee = date.getFullYear();

  // Construire la chaîne complète mois + année, ex: "Aug 2025"
  const moisComplet = `${mois} ${annee}`;

  const insertStmt = db.prepare(`
    INSERT INTO paiements (id_contrat, mois, montant_paye, date_paiement)
    VALUES (?, ?, ?, ?)
  `);
  insertStmt.run(id_contrat, moisComplet, montant_paye, date_paiement);

  // Récupérer le cin_proprietaire depuis le contrat
  const contrat = db.prepare('SELECT cin_proprietaire FROM contrats WHERE id = ?').get(id_contrat);

  if (contrat && contrat.cin_proprietaire) {
    db.prepare(`
      UPDATE proprietaires
      SET wallet = wallet + ?
      WHERE cin = ?
    `).run(montant_paye, contrat.cin_proprietaire);
  }
}






function getWalletProprietaire (cin) {
  const row = db.prepare(`SELECT wallet FROM proprietaires WHERE cin = ?`).get(cin);
  return row?.wallet ?? 0;
};

function retirerMontantWallet ( cin, montant) {
  db.prepare(`
    INSERT INTO retraits (cin_proprietaire, montant, date_retrait)
    VALUES (?, ?, ?)
  `).run(cin, montant, new Date().toISOString());

  db.prepare(`UPDATE proprietaires SET wallet = wallet - ? WHERE cin = ?`).run(montant, cin);
};



function getHistoriqueRetraits (cin) {
  return db.prepare(`
    SELECT montant, date_retrait FROM retraits
    WHERE cin_proprietaire = ?
    ORDER BY date_retrait DESC
  `).all(cin);
};



function supprimerTousLesPaiements() {
  db.prepare("DELETE FROM paiements").run();
}








// Exporter les fonctions
module.exports = {
  ajouterClient,
  getClients,
  supprimerClient,
  mettreAJourClient,
  ajouterProprietaire,
  getProprietaires,
  supprimerProprietaire,
  mettreAJourProprietaire,
  ajouterImmeubleAvecImages,
  getAllImmeublesAvecImages,
  getNombreImmeublesParProprietaire,
  getNombreImmeublesParClient,
  ajouterContrat,
  getContrats,
  supprimerContrat,
  getTypeLocationByImmeubleId,
  getContratsByCin,
  getPaiementsByContrat,
  ajouterPaiementEtMettreAJourWallet,
  getWalletProprietaire,
  retirerMontantWallet,
  getHistoriqueRetraits,
  supprimerTousLesPaiements,
  
};
