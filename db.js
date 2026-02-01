// db.js
const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");
const { app } = require("electron");

// Récupérer chemin userData (persiste entre les mises à jour)
const userDataPath = app.getPath("userData");

// Construire le chemin de la base
const dbPath = path.join(userDataPath, "app.db");

// Vérifier si le fichier existe, sinon le créer (premier lancement)
if (!fs.existsSync(dbPath)) {
  fs.writeFileSync(dbPath, "");
}
console.log(userDataPath);
console.log(dbPath);

// Ouvrir/créer la DB
const db = new Database(dbPath);

// Crée les tables si elles n'existent pas encore
db.exec(`
  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cin TEXT UNIQUE,
    nom TEXT,
    prenom TEXT,
    telephone  TEXT,
    adresse TEXT,
    nbimm INTEGER
  );

  CREATE TABLE IF NOT EXISTS proprietaires (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cin TEXT UNIQUE,
    nom TEXT,
    prenom TEXT,
    telephone TEXT,
    adresse TEXT,
    nbIL INTEGER,
    wallet REAL DEFAULT 0
  );


  CREATE TABLE IF NOT EXISTS immeubles (
    id INTEGER PRIMARY KEY,
    adresse_imm TEXT NOT NULL,
    superficie REAL NOT NULL,
    type_immeuble TEXT CHECK (type_immeuble IN ('appartement', 'villa', 'magasin')),
    montant_estime REAL NOT NULL,
    type_location TEXT CHECK (type_location IN ('commercial', 'habitation')),
    commentaire TEXT,
    cin_proprietaire TEXT,
    image BLOB,
    FOREIGN KEY (cin_proprietaire) REFERENCES proprietaires(cin) ON DELETE CASCADE
  );



  CREATE TABLE IF NOT EXISTS images_immeuble (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    id_immeuble INTEGER NOT NULL,
    image BLOB NOT NULL,
    FOREIGN KEY (id_immeuble) REFERENCES immeubles(id) ON DELETE CASCADE
  );





  CREATE TABLE IF NOT EXISTS contrats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,        
    cin_client TEXT NOT NULL,
    cin_proprietaire TEXT NOT NULL,
    id_immeuble INTEGER NOT NULL,
    date_debut TEXT NOT NULL,
    date_fin TEXT NOT NULL,
    montant REAL NOT NULL,
    type_contrat TEXT CHECK (type_contrat IN ('Homme_Homme', 'Homme_Femme', 'Femme_Femme', 'Femme_Homme'))
  );



  CREATE TABLE IF NOT EXISTS paiements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    id_contrat INTEGER,
    mois TEXT,
    montant_paye REAL,
    date_paiement TEXT,
    FOREIGN KEY (id_contrat) REFERENCES contrats(id)
  );


CREATE TABLE IF NOT EXISTS retraits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cin_proprietaire TEXT,
  montant REAL,
  date_retrait TEXT,
  FOREIGN KEY (cin_proprietaire) REFERENCES proprietaires(cin)
);

`);







module.exports = db;
