// ============ ACCORDION ============
document.querySelector(".accordion-proprietaire").addEventListener("click", function () {
  this.classList.toggle("active");
  const panel = document.querySelector(".panel-proprietaire");
  panel.style.display = panel.style.display === "block" ? "none" : "block";
});

document.querySelector(".accordion-immeuble").addEventListener("click", function () {
  this.classList.toggle("active");
  const panel = document.querySelector(".panel-immeuble");
  panel.style.display = panel.style.display === "block" ? "none" : "block";
});

// === Gestion de l'enregistrement du propriétaire ===
document.getElementById("submitProprietaireBtn").addEventListener("click", () => {
  const proprietaire = {
    cin: document.getElementById('CIN').value,
    nom: document.getElementById('nom').value,
    prenom: document.getElementById('prenom').value,
    telephone: document.getElementById('telephone').value,
    adresse: document.getElementById('adresse').value
  };

  if (!proprietaire.cin || !proprietaire.nom || !proprietaire.prenom || !proprietaire.telephone || !proprietaire.adresse) {
    alert("Veuillez remplir tous les champs.");
    return;
  }

  window.electronAPI.mettreAJourProprietaire(proprietaire);
  alert("Propriétaire ajouté avec succès !");
  displayProprietaires();
  resetForm();
});


function resetForm() {
  document.getElementById('CIN').value = "";
  document.getElementById('nom').value = "";
  document.getElementById('prenom').value = "";
  document.getElementById('telephone').value = "";
  document.getElementById('adresse').value = "";
}


async function displayProprietaires() {
  const proprietaires = await window.electronAPI.getProprietaires();
  console.log("Propriétaires récupérés :", proprietaires);
  const tbody = document.getElementById("tbody");
  tbody.innerHTML = "";

  for (const proprietaire of proprietaires) {
    // Appel pour obtenir le nombre d'immeubles
    const nbImmeubles = await window.electronAPI.getNombreImmeublesParProprietaire(proprietaire.cin);
    
    const row = `
      <tr>
        <td>${proprietaire.cin || ''}</td>
        <td>${proprietaire.nom}</td>
        <td>${proprietaire.prenom}</td>
        <td>${proprietaire.telephone || ''}</td>
        <td>${proprietaire.adresse}</td>
        <td>${nbImmeubles}</td>
        <td>${proprietaire.wallet}</td>
        <td><button class="updateBtn" title="Modifier" data-cin="${proprietaire.cin}">📝</button></td>
        <td><button class="bilanBtn" title="Bilan" data-cin="${proprietaire.cin}">📊</button></td>
        <td><button class="retraitBtn" title="Retirer" data-cin="${proprietaire.cin}">💸</button></td>
        <td><button class="historiqueBtn" title="Historique" data-cin="${proprietaire.cin}">📜</button></td>
        <td><button class="deleteBtn" title="Supprimer" data-cin="${proprietaire.cin}">🗑️</button></td>
      </tr>
    `;
    tbody.innerHTML += row;
  }

  // Suppression
  document.querySelectorAll(".deleteBtn").forEach(button => {
    button.addEventListener("click", () => {
      const cin = button.dataset.cin;
      if (confirm("Êtes-vous sûr de vouloir supprimer ce propriétaire ?")) {
        window.electronAPI.supprimerProprietaire(cin);
        displayProprietaires();
        resetForm();
      }
    });
  });

  // Préparation à la mise à jour
  document.querySelectorAll(".updateBtn").forEach(button => {
    button.addEventListener("click", () => {
      const cin = button.dataset.cin;
      const proprietaire = proprietaires.find(p => p.cin === cin);
      if (proprietaire) {
        document.getElementById('CIN').value = proprietaire.cin;
        document.getElementById('nom').value = proprietaire.nom;
        document.getElementById('prenom').value = proprietaire.prenom;
        document.getElementById('telephone').value = proprietaire.telephone;
        document.getElementById('adresse').value = proprietaire.adresse;
      }
    });
  });



  document.querySelectorAll(".retraitBtn").forEach(button => {
    button.addEventListener("click", async () => {
      const cin = button.dataset.cin;
      const modal = document.getElementById("retraitModal");
      modal.style.display = "flex";

      // Récupère le solde actuel du wallet
      const walletSolde = await window.electronAPI.getWalletProprietaire(cin);

      // Annuler retrait
      document.getElementById("annulerRetrait").onclick = () => {
        modal.style.display = "none";
        document.getElementById("montantRetrait").value = "";
      };

      // Confirmer retrait
      document.getElementById("confirmerRetrait").onclick = async () => {
       
        const montant = parseFloat(document.getElementById("montantRetrait").value);

        if (isNaN(montant) || montant <= 0) {
          alert("❌ Veuillez entrer un montant valide.");
          window.electronAPI.forcerFocusFenetre?.();
          return;
        }

        if (montant > walletSolde) {
          alert(`❌ Montant n'existe pas ! Le portefeuille contient seulement ${walletSolde} dt.`);
          window.electronAPI.forcerFocusFenetre?.();
          return;
        }

        try {
          await window.electronAPI.retirerMontantWallet(cin, montant);
          alert(`✅ Retrait de ${montant} dt effectué avec succès.`);
          
          displayProprietaires();
          modal.style.display = "none";
          document.getElementById("montantRetrait").value = "";
          window.electronAPI.forcerFocusFenetre?.();
        } catch (err) {
          console.error("Erreur retrait:", err);
          alert("❌ Une erreur est survenue.");
        }
      };
    });
  });



  document.querySelectorAll(".historiqueBtn").forEach(button => {
    button.addEventListener("click", async () => {
      const cin = button.dataset.cin;
      const historique = await window.electronAPI.getHistoriqueRetraits(cin);

      if (!historique.length) {
        alert("Aucun retrait enregistré.");
        return;
      }

      const lignes = historique.map(r => `🕒 ${new Date(r.date_retrait).toLocaleString()} - 💸 ${r.montant} TND`).join("\n");
      alert(`Historique des retraits:\n\n${lignes}`);
    });
  });



    // Activation des boutons bilan
  document.querySelectorAll('.bilanBtn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cin = btn.dataset.cin;
      afficherBilan(cin);  // fonction définie dans le message précédent
    });
  });


}





const bilanModal = document.getElementById('bilanModal');
const bilanContent = document.getElementById('bilanContent');
const fermerBilan = document.getElementById('fermerBilan');

// Bouton pour ouvrir le bilan (à mettre par exemple dans une ligne du tableau propriétaire)
async function afficherBilan(cinProprietaire) {
  const bilan = await window.electronAPI.getBilanProprietaire(cinProprietaire);
  bilanContent.innerHTML = '';

  bilan.forEach(imm => {
    // Générer la liste des paiements
    const paiementsHTML = imm.paiements.map(p => {
      return `<li>${p.mois} : <strong style="color: ${p.etat.color}">${p.etat.icone} ${p.etat.statut}</strong></li>`;
    }).join('');

    // Créer le bloc d’un immeuble
    const immeubleDiv = document.createElement('div');
    immeubleDiv.innerHTML = `
      <h3>${imm.adresse}</h3>
      <p>Contrat du ${imm.date_debut} au ${imm.date_fin} — ${imm.montant} DT/mois</p>
      <ul style="margin-bottom: 15px;">
        ${paiementsHTML}
      </ul>
    `;
    bilanContent.appendChild(immeubleDiv);
  });


  bilanModal.style.display = 'flex';
}

fermerBilan.addEventListener('click', () => {
  bilanModal.style.display = 'none';
});










function filtrerProprietaires() {
  const searchTerm = document.getElementById("chercher").value.toLowerCase();
  const rows = document.querySelectorAll("#tbody tr");

  rows.forEach(row => {
    const text = row.textContent.toLowerCase();
    row.style.display = text.includes(searchTerm) ? "" : "none";
  });
}



window.addEventListener('DOMContentLoaded', () => {
  displayProprietaires();
  document.getElementById("chercher").addEventListener("input", filtrerProprietaires);
});





let panelCount = 1;

document.getElementById("addPanelBtn").addEventListener("click", function () {
  const container = document.getElementById("panel-container");
  const originalPanel = container.firstElementChild;
  const newPanel = originalPanel.cloneNode(true);
  panelCount++;

  // Nettoyer les champs du nouveau panel
  const inputs = newPanel.querySelectorAll('input');
  inputs.forEach(input => {
    if (input.type === "radio") {
      input.checked = false;
    } else {
      input.value = "";
    }
  });

  // Modifier les noms des radios pour éviter les conflits
  const radios = newPanel.querySelectorAll('input[type="radio"]');
  radios.forEach(radio => {
    if (radio.name.includes("type_immeuble")) {
      radio.name = "type_immeuble_" + panelCount;
    }
    if (radio.name.includes("type_location")) {
      radio.name = "type_location_" + panelCount;
    }
  });

  container.appendChild(newPanel);
});




const bellIcon = document.getElementById('bellIcon');
const notifBadge = document.getElementById('notifBadge');
const dropdown = document.getElementById('notificationDropdown');
const notifItemsContainer = document.getElementById('notifItemsContainer');

async function loadNotifications() {
  try {
    const notifications = await window.electronAPI.getPaiementNotifications();
    notifItemsContainer.innerHTML = '';

    if (notifications.length === 0) {
      notifItemsContainer.innerHTML = '<div class="notif-item">Aucune notification</div>';
      notifBadge.style.display = 'none'; // Pas de notifications => pas de badge
    } else {
      notifications.forEach(text => {
        const item = document.createElement('div');
        item.className = 'notif-item';
        item.textContent = text;
        notifItemsContainer.appendChild(item);
      });
      notifBadge.style.display = 'block'; // Affiche le badge rouge
    }
  } catch (e) {
    console.error("Erreur lors du chargement des notifications:", e);
    notifBadge.style.display = 'none';
  }
}

// Charger notifications dès le chargement de la page pour savoir s’il faut afficher le badge
window.addEventListener('DOMContentLoaded', loadNotifications);

bellIcon.addEventListener('click', (e) => {
  if (dropdown.classList.contains('show')) {
    // Si déjà ouvert, on ferme et on enlève la classe active
    dropdown.classList.remove('show');
    notifBadge.style.display = 'none'; // on enlève le badge au clic (tu peux changer ça si tu veux)
  } else {
    // Sinon on ouvre, charge notifications et enlève le badge
    dropdown.classList.add('show');
    notifBadge.style.display = 'none';
    loadNotifications();
  }
  e.stopPropagation();
});

document.addEventListener('click', (e) => {
  // Clic en dehors de la cloche et dropdown => on ferme dropdown et on enlève le badge
  if (!dropdown.contains(e.target) && !bellIcon.contains(e.target)) {
    dropdown.classList.remove('show');
    notifBadge.style.display = 'none';
  }
});







function resetForm2() {
  document.getElementById('CIN').value = "";
  document.getElementById('nom').value = "";
  document.getElementById('prenom').value = "";
  document.getElementById('telephone').value = "";
  document.getElementById('adresse').value = "";
}

//search bar immeuble
const toggleSearchBtn = document.getElementById('toggleSearch');
const searchIcon = document.getElementById('searchIcon');
const closeSearch = document.getElementById('closeSearch');
const searchOverlay = document.getElementById('searchOverlay');

function openSearch() {
  searchOverlay.classList.add('show');
  searchIcon.classList.remove('fa-search');
  searchIcon.classList.add('fa-times');
}

function closeSearchOverlay() {
  searchOverlay.classList.remove('show');
  searchIcon.classList.remove('fa-times');
  searchIcon.classList.add('fa-search');
}

// Toggle search from nav icon
toggleSearchBtn.addEventListener('click', (e) => {
  e.preventDefault(); // Prevent jump to top if <a href="#">
  if (searchOverlay.classList.contains('show')) {
    closeSearchOverlay();
  } else {
    openSearch();
  }
});

// Close from X inside search bar
closeSearch.addEventListener('click', closeSearchOverlay);









document.getElementById("submitAllImmeublesBtn").addEventListener("click", async () => {
  const immeubles = [];
  const immeubleForms = document.querySelectorAll(".immeuble-form");

  let allValid = true;

  for (const [index, form] of [...immeubleForms].entries()) {
    const adresse_imm = form.querySelector(".adresse_imm").value.trim();
    const superficie = form.querySelector(".superficie").value.trim();
    const montant_estime = form.querySelector(".montant_imme").value.trim();
    const commentaire = form.querySelector(".commentaire").value.trim();
    const cin_proprietaire = form.querySelector(".CIN_prop").value.trim();

    const type_immeuble = form.querySelector(`input[name^="type_immeuble"]:checked`)?.value || "";
    const type_location = form.querySelector(`input[name^="type_location"]:checked`)?.value || "";

    const imageInput = form.querySelector(".imageUpload");
    const files = imageInput?.files || [];

    if (!adresse_imm || !superficie || !type_immeuble || !montant_estime || !type_location || !cin_proprietaire) {
      alert(`Veuillez remplir tous les champs pour l’immeuble ${index + 1}.`);
      allValid = false;
      break;
    }

    // 🔄 Lire toutes les images
    const images = [];
    for (const file of files) {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Array.from(new Uint8Array(arrayBuffer));
      images.push(buffer);
    }

    immeubles.push({
      adresse_imm,
      superficie: parseFloat(superficie),
      type_immeuble,
      montant_estime: parseFloat(montant_estime),
      type_location,
      commentaire,
      cin_proprietaire,
      images, // ✅ tableau de buffers
    });
  }

  if (!allValid) return;

  // 🔄 Envoi à Electron
  for (const immeuble of immeubles) {
    await window.electronAPI.ajouterImmeubleAvecImages(immeuble);
  }

  alert("Immeuble(s) ajoutés avec succès !");
  resetForm2(); // vide les champs
  displayProprietaires(); // recharge les propriétaires
  const allImmeubles = await window.electronAPI.getAllImmeublesAvecImages();
  afficherImmeubles(allImmeubles); // met à jour l'affichage
});






function resetForm2() {
  const container = document.getElementById("panel-container");
  const panels = container.querySelectorAll(".immeuble-form");

  panels.forEach((panel, index) => {
    if (index === 0) {
      const inputs = panel.querySelectorAll("input, textarea");
      inputs.forEach(input => {
        if (input.type === "radio") {
          input.checked = false;
        } else {
          input.value = "";
        }
      });

      const preview = panel.querySelector(".imagePreview");
      if (preview) {
        preview.src = "";
        preview.style.display = "none";
      }

      const imageInput = panel.querySelector(".imageUpload");
      if (imageInput) {
        imageInput.value = ""; // reset file input
      }

    } else {
      panel.remove(); // remove others
    }
  });

  panelCount = 1;
}





// 1. Quand je clique sur le bouton de téléchargement
document.addEventListener("click", function (e) {
  const uploadBtn = e.target.closest(".upload-button");
  if (uploadBtn) {
    const fileInput = uploadBtn.parentElement.querySelector(".imageUpload");
    if (fileInput) {
      fileInput.click(); // Ouvre le sélecteur de fichier
    }
  }
  //afficherImmeubles(allImmeubles); 
});

// 2. Quand un fichier est sélectionné (upload)
document.addEventListener("change", function (e) {
  if (e.target.classList.contains("imageUpload")) {
    const fileInput = e.target;
    const file = fileInput.files[0];

    if (file) {
      fileInput.setAttribute("data-path", file.path); // 👈 stocke le chemin, pas base64

      const reader = new FileReader();
      reader.onload = function (event) {
        const base64Image = event.target.result;

        // Pour l'aperçu visuel seulement
        const preview = fileInput.closest(".immeuble-form")?.querySelector(".imagePreview");
        if (preview) {
          preview.src = base64Image;
          preview.style.display = "block";
        }
      };
      reader.readAsDataURL(file);
    }
  }
});







document.getElementById("searchInput").addEventListener("input", (e) => {
  const term = e.target.value.toLowerCase();

  const filtres = allImmeubles.filter(imm =>
    imm.adresse_imm.toLowerCase().includes(term) ||
    imm.superficie.toString().toLowerCase().includes(term) ||
    imm.type_immeuble.toLowerCase().includes(term) ||
    imm.type_location.toLowerCase().includes(term) ||
    imm.montant_estime.toString().toLowerCase().includes(term)
  );

  afficherImmeubles(filtres);
});


function afficherImmeubles(immeubles) {
  const grid = document.getElementById("immeubleGrid");
  grid.innerHTML = "";

  if (immeubles.length === 0) {
    grid.innerHTML = "<p>Aucun immeuble trouvé.</p>";
    return;
  }

  immeubles.forEach((imm, idx) => {
    const card = document.createElement("div");
    card.className = "immeuble-card";

    const imageContainer = document.createElement("div");
    imageContainer.className = "immeuble-image-container";

    const img = document.createElement("img");
    let currentIndex = 0;
    let slideshowInterval;

    const images = imm.images && imm.images.length > 0
      ? imm.images.map(b64 => `data:image/jpeg;base64,${b64}`)
      : ["../Interface_4_proprietaire/assets/images/maison.webp"];

    img.src = images[currentIndex];
    imageContainer.appendChild(img);

    // Flèches de navigation
    if (images.length > 1) {
      const leftArrow = document.createElement("span");
      leftArrow.className = "arrow left";
      leftArrow.textContent = "❮";

      const rightArrow = document.createElement("span");
      rightArrow.className = "arrow right";
      rightArrow.textContent = "❯";

      leftArrow.addEventListener("click", (e) => {
        e.stopPropagation();
        currentIndex = (currentIndex - 1 + images.length) % images.length;
        img.src = images[currentIndex];
      });

      rightArrow.addEventListener("click", (e) => {
        e.stopPropagation();
        currentIndex = (currentIndex + 1) % images.length;
        img.src = images[currentIndex];
      });

      imageContainer.appendChild(leftArrow);
      imageContainer.appendChild(rightArrow);

      // Auto-slide (interrompu si carte rechargée)
      slideshowInterval = setInterval(() => {
        currentIndex = (currentIndex + 1) % images.length;
        img.src = images[currentIndex];
      }, 4000);
    }

    const info = document.createElement("div");
    info.className = "immeuble-info";
    info.innerHTML = `
      <h4>${imm.adresse_imm}</h4>
      <p><strong>Superficie:</strong> ${imm.superficie} m²</p>
      <p><strong>Type:</strong> ${imm.type_immeuble}</p>
      <p><strong>Usage:</strong> ${imm.type_location}</p>
      <p><strong>Montant estimé:</strong> ${imm.montant_estime} TND</p>
      <p class="extra" style="display:none;"><strong>Commentaire:</strong> ${imm.commentaire || "—"}</p>
    `;

    // Bouton ✖ pour fermer
    const closeButton = document.createElement("button");
    closeButton.className = "close-btn";
    closeButton.textContent = "✖";
    closeButton.addEventListener("click", (e) => {
      e.stopPropagation();
      card.classList.remove("expanded");
      document.body.classList.remove("expansion-active");
      info.querySelectorAll("p.extra").forEach(p => p.style.display = "none");
    });
    card.appendChild(closeButton);

    // Click pour agrandir la carte
    card.addEventListener("click", (e) => {
      e.stopPropagation();
      const isExpanded = card.classList.contains("expanded");

      document.body.classList.remove("expansion-active");
      document.querySelectorAll(".immeuble-card").forEach(c => {
        c.classList.remove("expanded");
        c.querySelectorAll("p.extra").forEach(p => p.style.display = "none");
      });

      if (!isExpanded) {
        card.classList.add("expanded");
        document.body.classList.add("expansion-active");
        info.querySelectorAll("p.extra").forEach(p => p.style.display = "block");
      }
    });

    // Ajout des éléments à la carte
    card.appendChild(imageContainer);
    card.appendChild(info);
    grid.appendChild(card);
  });
}









let allImmeubles = [];

document.addEventListener("DOMContentLoaded", async () => {
  allImmeubles = await window.electronAPI.getAllImmeublesAvecImages();
  afficherImmeubles(allImmeubles);
  document.body.classList.remove("expansion-active");
  document.querySelectorAll(".immeuble-card.expanded").forEach(card => {
    card.classList.remove("expanded");
    card.querySelectorAll("p.extra").forEach(p => p.style.display = "none");
  });
});



