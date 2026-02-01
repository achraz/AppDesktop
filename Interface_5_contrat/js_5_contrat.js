// Accordéons
const accordions = document.querySelectorAll(".accordion-contrat");

accordions.forEach((accordion) => {
  accordion.addEventListener("click", function () {
    this.classList.toggle("active");
    const panel = this.nextElementSibling;
    panel.style.display = (panel.style.display === "block") ? "none" : "block";
  });
});




const clientInput = document.getElementById('clientInput');
const clientList = document.getElementById('clientList');

let clients = [];

window.electronAPI.getClients().then(data => {
  clients = data;
}).catch(err => {
  console.error("Erreur de chargement des clients :", err);
});


// Fonction pour afficher la liste filtrée
function showClientList(filter = '') {
  clientList.innerHTML = '';
  const filtered = clients.filter(client =>
    (client.nom + ' ' + client.prenom).toLowerCase().includes(filter.toLowerCase())
  );
  filtered.forEach(c => {
    const li = document.createElement('li');
    li.textContent = c.nom + ' ' + c.prenom;
    li.dataset.cin = c.cin;
    clientList.appendChild(li);
  });

  clientList.style.display = filtered.length ? 'block' : 'none';
}

// Afficher toute la liste au focus
clientInput.addEventListener('focus', () => {
  showClientList();
});

// Filtrer à chaque frappe
clientInput.addEventListener('input', () => {
  showClientList(clientInput.value);
});

// Quand on clique sur un élément de la liste
clientList.addEventListener('click', e => {
  if(e.target.tagName === 'LI') {
    clientInput.value = e.target.dataset.cin; // met le CIN dans l'input
    clientList.style.display = 'none';
  }
});

// Cacher la liste si on clique à côté
document.addEventListener('click', (e) => {
  if (!clientInput.contains(e.target) && !clientList.contains(e.target)) {
    clientList.style.display = 'none';
  }
});






const proprietaireInput = document.getElementById('proprietaireInput');
const proprietaireList = document.getElementById('proprietaireList');

let proprietaires = [];

window.electronAPI.getProprietaires().then(data => {
  proprietaires = data;
}).catch(err => {
  console.error("Erreur de chargement des proprietaires :", err);
});


// Fonction pour afficher la liste filtrée
function showProprietaireList(filter = '') {
  proprietaireList.innerHTML = '';
  const filtered = proprietaires.filter(proprietaire =>
    (proprietaire.nom + ' ' + proprietaire.prenom).toLowerCase().includes(filter.toLowerCase())
  );
  filtered.forEach(c => {
    const li = document.createElement('li');
    li.textContent = c.nom + ' ' + c.prenom;
    li.dataset.cin = c.cin;
    proprietaireList.appendChild(li);
  });

  proprietaireList.style.display = filtered.length ? 'block' : 'none';
}

// Afficher toute la liste au focus
proprietaireInput.addEventListener('focus', () => {
  showProprietaireList();
});

// Filtrer à chaque frappe
proprietaireInput.addEventListener('input', () => {
  showProprietaireList(proprietaireInput.value);
});

// Quand on clique sur un élément de la liste
proprietaireList.addEventListener('click', e => {
  if(e.target.tagName === 'LI') {
    proprietaireInput.value = e.target.dataset.cin; // met le CIN dans l'input
    proprietaireList.style.display = 'none';
  }
});

// Cacher la liste si on clique à côté
document.addEventListener('click', (e) => {
  if (!proprietaireInput.contains(e.target) && !proprietaireList.contains(e.target)) {
    proprietaireList.style.display = 'none';
  }
});










const immeubletInput = document.getElementById('immeubletInput');
const immeubleList = document.getElementById('immeubleList');

let immeubles = [];

window.electronAPI.getAllImmeublesAvecImages().then(data => {
  immeubles = data;
}).catch(err => {
  console.error("Erreur de chargement des immeubles :", err);
});


// Fonction pour afficher la liste filtrée
function showImmeubleList(filter = '') {
  immeubleList.innerHTML = '';
  const filtered = immeubles.filter(immeuble =>
    (immeuble.adresse_imm  + ' ' + immeuble.superficie + ' '+ immeuble.type_immeuble  + ' ' + immeuble.commentaire ).toLowerCase().includes(filter.toLowerCase())
  );
  filtered.forEach(c => {
    const li = document.createElement('li');
    li.textContent = 'adresse : '+c.adresse_imm  + ' / superficie :  ' + c.superficie + ' / type immeuble :  '+ c.type_immeuble  + ' /  ' + c.commentaire;
    li.dataset.id = c.id;
    immeubleList.appendChild(li);
  });

  immeubleList.style.display = filtered.length ? 'block' : 'none';
}

// Afficher toute la liste au focus
immeubletInput.addEventListener('focus', () => {
  showImmeubleList();
});

// Filtrer à chaque frappe
immeubletInput.addEventListener('input', () => {
  showImmeubleList(immeubletInput.value);
});

// Quand on clique sur un élément de la liste
immeubleList.addEventListener('click', e => {
  if(e.target.tagName === 'LI') {
    immeubletInput.value = e.target.dataset.id; // met le id dans l'input
    immeubleList.style.display = 'none';
  }
});

// Cacher la liste si on clique à côté
document.addEventListener('click', (e) => {
  if (!immeubletInput.contains(e.target) && !immeubleList.contains(e.target)) {
    immeubleList.style.display = 'none';
  }
});











// Bouton Signer contrat
document.getElementById("submitBtn").addEventListener("click", async () => {
  const contrat = {
    cin_client: document.getElementById("clientInput").value,
    cin_proprietaire: document.getElementById("proprietaireInput").value,
    id_immeuble: parseInt(document.getElementById("immeubletInput").value),
    date_debut: document.getElementById("date_debut").value,
    date_fin: document.getElementById("date_fin").value,
    montant: parseFloat(document.getElementById("montant").value),
    type_contrat: document.querySelector('input[name="Type_contrat"]:checked')?.value || ''
  };

  if (
    contrat.cin_client && contrat.cin_proprietaire &&
    contrat.id_immeuble && contrat.date_debut &&
    contrat.date_fin && contrat.montant && contrat.type_contrat
  ) {
    try {
      // Ajouter le contrat
      await window.electronAPI.ajouterContrat(contrat);
      await displayContrats();

      // ✅ Ouvrir le bon modèle de contrat
      // Charger le type de location
      window.electronAPI.getTypeLocation(contrat.id_immeuble).then(typeLocation => {
      const nomFichierModele = `${contrat.type_contrat.toLowerCase()}_${typeLocation.toLowerCase()}.docx`;

      window.electronAPI.ouvrirContratModele({
        nomFichierModele,
        cin_client: contrat.cin_client,
        cin_proprietaire: contrat.cin_proprietaire,
        id_immeuble: contrat.id_immeuble,
        date_debut: contrat.date_debut
      });
    })

      alert("Contrat ajouté !");

      // ✅ Réinitialisation du formulaire
      const formPanel = document.querySelector(".signer-contrat");
      const inputs = formPanel.querySelectorAll('input');
      inputs.forEach(input => {
        if (input.type === "radio") input.checked = false;
        else input.value = "";
      });

    } catch (err) {
      console.error("Erreur lors de l'ajout ou ouverture :", err);
      alert("Erreur : impossible d'ajouter ou d'ouvrir le contrat.");
    }
  } else {
    alert("Veuillez remplir tous les champs !");
  }
});










// Fonction pour afficher tous les contrats dans le tableau
async function displayContrats() {
  try {
    const contrats = await window.electronAPI.getContrats(); 
    const tbody = document.getElementById("tbody");
    tbody.innerHTML = "";

    contrats.forEach((contrat) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${contrat.cin_client || ''}</td>
        <td>${contrat.cin_proprietaire || ''}</td>
        <td>${contrat.id_immeuble || ''}</td>
        <td>${contrat.date_debut || ''}</td>
        <td>${contrat.date_fin || ''}</td>
        <td>${contrat.montant || ''}</td>
        <td>${contrat.type_contrat || ''}</td>
        <td>
          <button class="deleteBtn" 
            data-cin="${contrat.cin_client}" 
            data-id="${contrat.id_immeuble}" 
            data-debut="${contrat.date_debut}">
            🗑️
          </button>
        </td>
      `;
      tbody.appendChild(row);
    });

    // Ajouter les écouteurs de suppression après avoir ajouté les lignes
    document.querySelectorAll(".deleteBtn").forEach(button => {
      button.addEventListener("click", () => {
        const cin = button.dataset.cin;
        const id = button.dataset.id;
        const date_debut = button.dataset.debut;

        if (confirm("Êtes-vous sûr de vouloir supprimer ce contrat ?")) {
          window.electronAPI.supprimerContrat(cin, id, date_debut);
          displayContrats(); // Recharger la table après suppression
        }
      });
    });

  } catch (error) {
    console.error("Erreur lors de l'affichage des contrats :", error);
  }
}



function filtrerContrats() {
  const searchTerm = document.getElementById("searchInput").value.toLowerCase();
  const rows = document.querySelectorAll("#tbody tr");

  rows.forEach(row => {
    const text = row.textContent.toLowerCase();
    if (text.includes(searchTerm)) {
      row.style.display = ""; // Affiche la ligne
    } else {
      row.style.display = "none"; // Masque la ligne
    }
  });
}


// Charger les contrats quand le DOM est prêt
window.addEventListener('DOMContentLoaded', () => {
  if (window.electronAPI?.getContrats) {
    displayContrats();
    document.getElementById("searchInput").addEventListener("input", filtrerContrats);
  } else {
    console.error("⚠️ electronAPI.getContrats n'est pas disponible.");
  }
});
































