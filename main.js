// main.js
const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { shell } = require("electron");
const dayjs = require("dayjs");
const fs = require('fs');
const { ajouterClient, supprimerClient,mettreAJourClient,ajouterProprietaire,supprimerProprietaire,
        mettreAJourProprietaire, ajouterImmeubleAvecImages, getAllImmeublesAvecImages, getNombreImmeublesParProprietaire,
        getNombreImmeublesParClient, ajouterContrat, getContrats,supprimerContrat,getTypeLocationByImmeubleId,
        getContratsByCin,getPaiementsByContrat,ajouterPaiementEtMettreAJourWallet,getWalletProprietaire,
        retirerMontantWallet,getHistoriqueRetraits,supprimerTousLesPaiements} = require('./dataService');

let db; 

function createWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile("./Interface 1 login/index.html");

  win.on("show", () => {
    win.focus();
  });

  ipcMain.on("forcer-focus-fenetre", () => {
    win.focus();
  });
}

app.whenReady().then(() => {
  // Charger la DB après que app soit prêt
  db = require("./db");

  // Charger les services (qui utilisent db)
  require("./dataService");

  createWindow();
});


ipcMain.on('ajouter-client', (event, data) => {
  ajouterClient(data.cin, data.nom, data.prenom, data.telephone , data.adresse, data.nbimm);
});

ipcMain.handle('get-clients', () => {
  return require('./dataService').getClients();
});

ipcMain.on('supprimer-client', (event, cin) => {
  supprimerClient(cin);
});

ipcMain.on('update-client', (event, client) => {
  mettreAJourClient(client);
});





ipcMain.on('ajouter-proprietaire', (event, data) => {
  ajouterProprietaire(data.cin, data.nom, data.prenom, data.telephone , data.adresse, data.nbIL);
});

ipcMain.handle('get-proprietaire', () => {
  return require('./dataService').getProprietaires();
});

ipcMain.on('supprimer-proprietaire', (event, cin) => {
  supprimerProprietaire(cin);
});

ipcMain.on('update-proprietaire', (event, client) => {
  mettreAJourProprietaire(client);
});




ipcMain.handle("ajouter-immeuble", async (event, immeuble) => {
  return ajouterImmeubleAvecImages(immeuble); 
});

ipcMain.handle("get-all-immeubles", async () => {
  return getAllImmeublesAvecImages();
});

ipcMain.handle('getNombreImmeublesParProprietaire', (event, cin) => {
  return getNombreImmeublesParProprietaire(cin);
});


ipcMain.handle('getNombreImmeublesParClient', (event, cin) => {
  return getNombreImmeublesParClient(cin);
});



ipcMain.on('ajouter-contrat', (event, data) => {
  ajouterContrat(data);
});

ipcMain.handle('get-contrats', () => {
  return require('./dataService').getContrats();
});

ipcMain.on('supprimer-contrat', (event, data) => {
  const { cin_client, id_immeuble, date_debut } = data;
  supprimerContrat(cin_client, id_immeuble, date_debut);
});





ipcMain.handle('get-type-location',(event, id_immeuble) => {
  return getTypeLocationByImmeubleId(id_immeuble);
});


function getDossierModeles() {
  if (app.isPackaged) {
    // en prod → resources/contrats_modeles
    return path.join(process.resourcesPath, 'contrats_modeles');
  } else {
    // en dev → ton projet local
    return path.join(__dirname, 'contrats_modeles');
  }
}

ipcMain.on('ouvrir-contrat-modele', (event, infoContrat) => {
  const { nomFichierModele, cin_client, cin_proprietaire, id_immeuble, date_debut } = infoContrat;

  const dossierModeles = getDossierModeles();
  const dossierDestination = path.join(app.getPath('documents'), 'Agence_Contrats');
  console.log(dossierModeles);
  console.log(dossierDestination);

  const sourcePath = path.join(dossierModeles, nomFichierModele);
  const dateFormatee = new Date(date_debut).toISOString().split('T')[0];
  const nomFinal = `${cin_client}_${cin_proprietaire}_${id_immeuble}_${dateFormatee}.docx`;
  const destPath = path.join(dossierDestination, nomFinal);

  if (!fs.existsSync(dossierDestination)) {
    fs.mkdirSync(dossierDestination, { recursive: true });
  }

  fs.copyFile(sourcePath, destPath, (err) => {
    if (err) {
      console.error("Erreur lors de la copie du contrat :", err);
      return;
    }

    shell.openPath(destPath)
      .then(() => console.log("Contrat ouvert :", destPath))
      .catch(err => console.error("Erreur d'ouverture :", err));
  });
});





ipcMain.handle("get-contrats-by-cin", async (event, cin) => {
  return getContratsByCin(cin);
});

ipcMain.handle("get-paiements-by-contrat", (event, id_contrat) => {
  return getPaiementsByContrat(id_contrat);
});




ipcMain.on('ajouter-paiement-wallet', (event, data) => {
  ajouterPaiementEtMettreAJourWallet(
    data.id_contrat, data.mois, data.montant_paye, data.date_paiement
  );
});


ipcMain.handle('get-wallet-proprietaire', (event, cin) => {
  return getWalletProprietaire(cin);
});


ipcMain.handle('retirer-montant-wallet', (event, cin, montant) => {
  return retirerMontantWallet(cin, montant);
});


ipcMain.handle('get-historique-retraits', (event, cin) => {
  return getHistoriqueRetraits(cin);
});



ipcMain.handle("supprimer-tous-les-paiements", () => {
  supprimerTousLesPaiements();
});





ipcMain.handle('get-paiement-notifications', () => {
  const dayjs = require('dayjs');
  const today = dayjs();

  const contrats = db.prepare(`
    SELECT 
      contrats.id AS id_contrat,
      contrats.cin_client,
      contrats.date_debut,
      contrats.date_fin,  -- ⬅️ On récupère la date de fin
      immeubles.adresse_imm,
      clients.nom || ' ' || clients.prenom AS nom_client
    FROM contrats
    JOIN clients ON contrats.cin_client = clients.cin
    JOIN immeubles ON contrats.id_immeuble = immeubles.id
  `).all();

  const paiementCheck = db.prepare(`
    SELECT 1 FROM paiements WHERE id_contrat = ? AND mois = ?
  `);

  const notifications = [];

  for (const contrat of contrats) {
    const jourPaiement = dayjs(contrat.date_debut).date();
    let targetDate = dayjs().date(jourPaiement);

    if (targetDate.isBefore(today, 'day')) {
      targetDate = targetDate.add(1, 'month');
    }

    const diff = targetDate.diff(today, 'day');
    const mois = targetDate.format('MM-YYYY');
    const dejaPaye = paiementCheck.get(contrat.id_contrat, mois);

    // Paiement à venir
    if (!dejaPaye && (diff === 2 || diff === 0)) {
      const msg = diff === 2
        ? `🔔 Paiement dans 3 jours : ${contrat.nom_client} (${contrat.adresse_imm})`
        : `⚠️ Paiement aujourd’hui : ${contrat.nom_client} (${contrat.adresse_imm})`;
      notifications.push(msg);
    }

    // Expiration contrat
    if (contrat.date_fin) {
      const finContrat = dayjs(contrat.date_fin);
      const diffExpiration = finContrat.diff(today, 'day');

      if (diffExpiration === 3) {
        notifications.push(`📅 Contrat expire dans 3 jours : ${contrat.nom_client} (${contrat.adresse_imm})`);
      } else if (diffExpiration === 0) {
        notifications.push(`❗ Contrat expire aujourd’hui : ${contrat.nom_client} (${contrat.adresse_imm})`);
      }
    }
  }

  return notifications;
});







// Fonction utilitaire pour transformer "dayjs" en "Dec 2025"
function toBddMonthFormat(date) {
  const mois = date.format('MMM'); // "Dec", "Jan", etc.
  const annee = date.format('YYYY');
  return `${mois} ${annee}`; // "Dec 2025"
}

ipcMain.handle('get-bilan-proprietaire', async (event, cinProprietaire) => {
  const contrats = db.prepare(`
    SELECT contrats.*, immeubles.adresse_imm AS adresse
    FROM contrats
    JOIN immeubles ON contrats.id_immeuble = immeubles.id
    WHERE contrats.cin_proprietaire = ?
  `).all(cinProprietaire);

  const bilan = [];

  for (const contrat of contrats) {
    const paiements = [];
    const debut = dayjs(contrat.date_debut);
    const fin = dayjs(contrat.date_fin);

    let current = debut.startOf('month');

    // ✅ Ajuster début : si le contrat commence après le 15, on commence au mois suivant
    if (debut.date() > 15) {
      current = current.add(1, 'month');
    }

    // ✅ Ajuster fin : on inclut toujours le mois de fin
    const endMonth = fin.startOf('month');

    while (current.isSame(endMonth) || current.isBefore(endMonth)) {
      const moisBdd = toBddMonthFormat(current);     // ex: "Dec 2025"
      const moisAffiche = current.format('MM-YYYY');

      const totalPaye = db.prepare(`
        SELECT SUM(montant_paye) as total
        FROM paiements
        WHERE id_contrat = ? AND mois = ?
      `).get(contrat.id, moisBdd)?.total || 0;

      console.log(`TEST SELECT FROM paiements WHERE id_contrat=${contrat.id} AND mois='${moisBdd}'`);

      // Affiche seulement les mois payés partiellement ou totalement
      if (totalPaye > 0) {
        paiements.push({
          mois: moisAffiche,
          etat: {
            icone: totalPaye >= contrat.montant ? "✅" : "❌",
            statut: totalPaye >= contrat.montant ? "Payé" : `Non payé (${totalPaye}/${contrat.montant})`,
            color: totalPaye >= contrat.montant ? "green" : "red"
          }
        });

      }

      current = current.add(1, 'month');
    }

    bilan.push({
      adresse: contrat.adresse,
      date_debut: contrat.date_debut,
      date_fin: contrat.date_fin,
      montant: contrat.montant,
      paiements
    });
  }

  return bilan;
});


ipcMain.on('forcer-focus-fenetre', () => {
  BrowserWindow.getAllWindows()[0]?.focus(); // ou win.focus() si tu as une variable "win"
});