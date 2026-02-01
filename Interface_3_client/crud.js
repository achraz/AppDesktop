// === Gestion de l'accordion ===
const acc = document.querySelector(".accordion");
const panel = document.querySelector(".panel");

acc.addEventListener("click", function () {
  this.classList.toggle("active");
  panel.style.display = panel.style.display === "block" ? "none" : "block";
});

// === Gestion de l'enregistrement du client ===
document.getElementById("submitBtn").addEventListener("click", () => {
  const client = {
    cin: document.getElementById('CIN').value,
    nom: document.getElementById('nom').value,
    prenom: document.getElementById('prenom').value,
    telephone: document.getElementById('telephone').value,
    adresse: document.getElementById('adresse').value,
    //nbimm: parseInt(document.getElementById('nbimm').value)
  };

  // Vérification simple des champs
  if (!client.cin || !client.nom || !client.prenom || !client.telephone || !client.adresse ) {
    alert("Veuillez remplir tous les champs.");
    return;
  }

  // Appel à Electron via preload.js
  // Après ajout
  //window.electronAPI.ajouterClient(client);
  window.electronAPI.mettreAJourClient(client);
  alert("Client ajouté avec succès !");
  displayClients();
  resetForm();
});

// Réinitialiser les champs
function resetForm() {
  document.getElementById('CIN').value = "";
  document.getElementById('nom').value = "";
  document.getElementById('prenom').value = "";
  document.getElementById('telephone').value = "";
  document.getElementById('adresse').value = "";
  //document.getElementById('nbimm').value = "";
}


async function displayClients() {
  const clients = await window.electronAPI.getClients(); // récupère depuis la DB
  const tbody = document.getElementById("tbody");
  tbody.innerHTML = "";

  for (const client of clients) {
    const nbImmeubles = await window.electronAPI.getNombreImmeublesParClient(client.cin);

    const row = `
      <tr>
        <td>${client.cin || ''}</td>
        <td>${client.nom}</td>
        <td>${client.prenom}</td>
        <td>${client.telephone || ''}</td>
        <td>${client.adresse}</td>
        <td>${nbImmeubles}</td>
        <td>${client.id || ''}</td>
        <td>
          <button class="updateBtn" title="Modifier" data-cin="${client.cin}">📝</button>
          <button class="deleteBtn" title="Supprimer" data-cin="${client.cin}">🗑️</button>
          <button class="payBtn" title="Paiement" data-cin="${client.cin}">💸</button>
        </td>
      </tr>
    `;
    tbody.innerHTML += row;
  }

  // === Gestion de la suppression ===
  document.querySelectorAll(".deleteBtn").forEach(button => {
    button.addEventListener("click", () => {
      const cin = button.dataset.cin;
      if (confirm("ya hoooosem are youuuu suuuuure ?")) {
        window.electronAPI.supprimerClient(cin);
        displayClients(); // Rafraîchir l'affichage
        resetForm();
      }
    });
  });

  // === Préparation pour la mise à jour ===
  document.querySelectorAll(".updateBtn").forEach(button => {
    button.addEventListener("click", () => {
      const cin = button.dataset.cin;
      const client = clients.find(c => c.cin === cin);
      if (client) {
        document.getElementById('CIN').value = client.cin;
        document.getElementById('nom').value = client.nom;
        document.getElementById('prenom').value = client.prenom;
        document.getElementById('telephone').value = client.telephone;
        document.getElementById('adresse').value = client.adresse;
      }
    });
  });


  // === Redirection vers l'interface de paiement ===
  document.querySelectorAll(".payBtn").forEach(button => {
    button.addEventListener("click", () => {
     const cin = button.dataset.cin;
      
      // Stocker le CIN dans localStorage pour le récupérer dans html_6_paiement.html
    const client = clients.find(c => c.cin === cin);
    localStorage.setItem("client_info", JSON.stringify({
      cin: client.cin,
      nom: client.nom,
      prenom: client.prenom
    }));

      // Rediriger vers l'interface paiement
      window.location.href = "../Interface_6_paiement/html_6_paiement.html";
    });
  });

}


function filtrerClients() {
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


// Au démarrage de la page
window.addEventListener('DOMContentLoaded', () => {
  displayClients();
  document.getElementById("searchInput").addEventListener("input", filtrerClients);
});

