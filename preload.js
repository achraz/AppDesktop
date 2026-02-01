// preload.js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  ajouterClient: (client) => ipcRenderer.send('ajouter-client', client),
  getClients: () => ipcRenderer.invoke('get-clients'),
  supprimerClient: (cin) => ipcRenderer.send('supprimer-client', cin),
  mettreAJourClient: (client) => ipcRenderer.send('update-client', client),


  ajouterProprietaire: (proprietaire) => ipcRenderer.send('ajouter-proprietaire', proprietaire),
  getProprietaires: () => ipcRenderer.invoke('get-proprietaire'),
  supprimerProprietaire: (cin) => ipcRenderer.send('supprimer-proprietaire', cin),
  mettreAJourProprietaire: (proprietaire) => ipcRenderer.send('update-proprietaire', proprietaire),



  ajouterImmeubleAvecImages: (immeuble) => ipcRenderer.invoke("ajouter-immeuble", immeuble), // alias
  getAllImmeublesAvecImages: () => ipcRenderer.invoke("get-all-immeubles"),

  getNombreImmeublesParProprietaire: (cin) => ipcRenderer.invoke('getNombreImmeublesParProprietaire', cin),
  getNombreImmeublesParClient: (cin) => ipcRenderer.invoke('getNombreImmeublesParClient', cin),


  ajouterContrat: (contrat) => ipcRenderer.send('ajouter-contrat', contrat),
  getContrats: () => ipcRenderer.invoke('get-contrats'),
  supprimerContrat: (cin_client, id_immeuble, date_debut) => {ipcRenderer.send('supprimer-contrat', { cin_client, id_immeuble, date_debut });},


  getTypeLocation: (id) => ipcRenderer.invoke("get-type-location", id),
  ouvrirContratModele: (infoContrat) => ipcRenderer.send('ouvrir-contrat-modele', infoContrat),


  getContratsByCin: (cin) => ipcRenderer.invoke("get-contrats-by-cin", cin),
  getPaiementsByContrat: (id_contrat) => ipcRenderer.invoke("get-paiements-by-contrat", id_contrat),



  ajouterPaiementWallet: (data) => ipcRenderer.send('ajouter-paiement-wallet', data),
  
  getWalletProprietaire: (cin) => ipcRenderer.invoke("get-wallet-proprietaire", cin),
  retirerMontantWallet: (cin, montant) => ipcRenderer.invoke("retirer-montant-wallet", cin, montant),
  getHistoriqueRetraits: (cin) => ipcRenderer.invoke("get-historique-retraits", cin),


  supprimerTousLesPaiements: () => ipcRenderer.invoke("supprimer-tous-les-paiements"),
  

  getPaiementNotifications: () => ipcRenderer.invoke('get-paiement-notifications'),

  getBilanProprietaire: (cin) => ipcRenderer.invoke('get-bilan-proprietaire', cin),



  forcerFocusFenetre: () => ipcRenderer.send('forcer-focus-fenetre')


});





