const clientSelect = document.getElementById("clientSelect");
const clientCinInput = document.getElementById("clientCin");
const container = document.getElementById("tablesContainer");

// 🔽 Récupérer les infos du client depuis localStorage
const clientInfoStr = localStorage.getItem("client_info");
if (clientInfoStr) {
    const clientInfo = JSON.parse(clientInfoStr);
    clientCinInput.value = clientInfo.cin;

    const interval = setInterval(() => {
        const option = [...clientSelect.options].find(opt => opt.value === clientInfo.cin);
        if (option) {
            clientSelect.value = clientInfo.cin;
            clientSelect.dispatchEvent(new Event("change"));
            clearInterval(interval);
        }
    }, 100);
}

// 🔁 Charger les clients
async function chargerClients() {
    const clients = await window.electronAPI.getClients();
    clients.forEach(client => {
        const option = document.createElement("option");
        option.value = client.cin;
        option.textContent = `${client.nom} ${client.prenom}`;
        clientSelect.appendChild(option);
    });
}

clientSelect.addEventListener("change", async () => {
    const cin = clientSelect.value;
    if (!cin) return;

    clientCinInput.value = cin;
    const contrats = await window.electronAPI.getContratsByCin(cin);
    container.innerHTML = "";

    if (!contrats.length) {
        container.innerHTML = "<p>Aucun contrat trouvé pour ce client.</p>";
        return;
    }

    contrats.forEach(contrat => {
        afficherContratPaiement(contrat);
    });
});

async function afficherContratPaiement(contrat) {
  const { id, montant, date_debut, date_fin } = contrat;
  const startDate = new Date(date_debut);
  const endDate = new Date(date_fin);

  const paiements = await window.electronAPI.getPaiementsByContrat(id);

  const table = document.createElement("table");
  table.dataset.contratId = id;

  const thead = document.createElement("thead");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  // En-tête du contrat
  const headerRow = document.createElement("tr");
  const thContrat = document.createElement("th");
  thContrat.colSpan = 13;
  thContrat.textContent = `Contrat - ${montant} TND/mois | ${date_debut} → ${date_fin}`;
  headerRow.appendChild(thContrat);
  thead.appendChild(headerRow);

  // Ligne des mois
  const monthHeaderRow = document.createElement("tr");
  const thYear = document.createElement("th");
  thYear.textContent = "Année";
  monthHeaderRow.appendChild(thYear);

  months.forEach(month => {
    const th = document.createElement("th");
    th.textContent = month;
    monthHeaderRow.appendChild(th);
  });
  thead.appendChild(monthHeaderRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");

  const startYear = startDate.getFullYear();
  const endYear = endDate.getFullYear();

  let paiementAutorisé = true; // placé ici pour suivre l'état à travers les années

  for (let year = startYear; year <= endYear; year++) {
    const row = document.createElement("tr");
    const yearCell = document.createElement("td");
    yearCell.textContent = `${year}`;
    row.appendChild(yearCell);

    for (let m = 0; m < 12; m++) {
      const monthDate = new Date(year, m, 1);
      const moisStr = months[m];
      const moisComplet = `${moisStr} ${year}`;
      const td = document.createElement("td");
      td.dataset.month = moisStr;
      td.dataset.year = year;

      if (monthDate < startDate || monthDate > endDate) {
        td.classList.add("disabled");
        td.textContent = "";
      } else {
        const montantPaye = paiements
        .filter(p => p.mois === moisComplet)
        .reduce((somme, p) => somme + p.montant_paye, 0);

        if (montantPaye >= montant) {
          td.textContent = `${montantPaye} TND`;
          td.style.backgroundColor = "green";
          td.classList.add("paid");
          paiementAutorisé = true;
        } else if (montantPaye > 0) {
          td.textContent = `${montantPaye} TND`;
          td.style.backgroundColor = "orange";
          td.classList.add("partial");

          td.addEventListener("click", () => {
            ouvrirModal(td, moisStr, montant, year);
          });

          paiementAutorisé = false;
        } else if (paiementAutorisé) {
          td.classList.add("not-paid");
          td.style.backgroundColor = "red";

          td.addEventListener("click", () => {
            ouvrirModal(td, moisStr, montant, year);
          });

          paiementAutorisé = false;
        } else {
          td.classList.add("disabled");
          td.textContent = "🔒";
          td.style.backgroundColor = "red";
        }
      }

      row.appendChild(td);
    }

    tbody.appendChild(row);
  }


  table.appendChild(tbody);
  container.appendChild(table);
}





function genererListeMois(dateDebutStr, dateFinStr) {
    const result = [];
    const debut = new Date(dateDebutStr);
    const fin = new Date(dateFinStr);

    while (debut <= fin) {
        const mois = debut.toLocaleString('default', { month: 'long' });
        const annee = debut.getFullYear();
        result.push(`${mois} ${annee}`);
        debut.setMonth(debut.getMonth() + 1);
    }

    return result;
}

async function afficherPaiementsClient(cinClient) {
    const contrats = await window.electronAPI.getContratsByCin(cinClient);
    const container = document.getElementById("paiements-container");
    container.innerHTML = "";

    for (const contrat of contrats) {
        const moisContrat = genererListeMois(contrat.date_debut, contrat.date_fin);
        const paiements = await window.electronAPI.getPaiementsByContrat(contrat.id);

        moisContrat.forEach(mois => {
            const montantContrat = contrat.montant;
            const paye = paiements.filter(p => p.mois === mois).reduce((acc, p) => acc + p.montant_paye, 0);

            let couleur = "red";
            if (paye >= montantContrat) couleur = "green";
            else if (paye > 0) couleur = "orange";

            const div = document.createElement("div");
            div.classList.add("cadre-mois");
            div.style.backgroundColor = couleur;
            div.textContent = `${mois} - ${paye}/${montantContrat} DH`;

            div.onclick = async () => {
                ouvrirModalPaiementMensuel(contrat.id, mois, montantContrat, cinClient);
            };

            container.appendChild(div);
        });
    }
}

// ✅ Modal JS
let selectedTd = null;
let montantDuMois = 0;
let montantDejaPaye = 0;


function ouvrirModal(td, mois, montant, annee) {
  selectedTd = td;
  montantDuMois = montant;

  const contenu = td.textContent.replace("TND", "").trim();
  montantDejaPaye = contenu ? parseFloat(contenu) : 0;

  const montantRestant = montantDuMois - montantDejaPaye;

  const tableParent = td.closest("table");
  selectedContratId = tableParent?.dataset.contratId;
  selectedMois = mois;
  selectedAnnee = annee;

  document.getElementById("modalMonth").textContent = `Montant pour ${mois} ${annee}`;
  document.getElementById("montantInput").value = "";
  document.getElementById("paiementModal").classList.remove("hidden");

  if (montantDejaPaye > 0 && montantRestant > 0) {
    document.getElementById("modalMonth").textContent += ` (reste ${montantRestant} TND)`;
  }
}



function fermerModal() {
    document.getElementById("paiementModal").classList.add("hidden");
}

document.getElementById("confirmerPaiementBtn").addEventListener("click", async () => {
    const val = parseFloat(document.getElementById("montantInput").value);

    if (isNaN(val) || val <= 0) {
        alert("Veuillez entrer un montant valide.");
        return;
    }

    const montantRestant = montantDuMois - montantDejaPaye;

    if (val > montantRestant) {
        alert(`Le montant dépasse le montant restant de ${montantRestant} TND.`);
        return;
    }



    const estPayé = val + montantDejaPaye === montantDuMois;
    const moisText = selectedTd.dataset.month;
    const idContrat = selectedTd.closest("table").dataset.contratId;

    console.log('idContrat:', idContrat, 'mois:', moisText, 'montant:', val);

    const moisIndex = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(moisText);
    const datePaiement = new Date(selectedAnnee, moisIndex, 1).toISOString();

    try {
        await window.electronAPI.ajouterPaiementWallet({
            id_contrat: parseInt(selectedContratId),
            mois: moisText,
            montant_paye: val,
            date_paiement: datePaiement 
        });

        const totalApresPaiement = montantDejaPaye + val;
        selectedTd.textContent = `${totalApresPaiement} TND`;

        selectedTd.classList.remove("not-paid", "partial", "paid");
        selectedTd.classList.add(estPayé ? "paid" : "partial");
        selectedTd.style.backgroundColor = estPayé ? "green" : "orange";

        if (estPayé) {
            const tdSuivant = selectedTd.nextElementSibling;
            if (tdSuivant && tdSuivant.classList.contains("disabled")) {
                tdSuivant.classList.remove("disabled");
                tdSuivant.textContent = "";
                tdSuivant.classList.add("not-paid");
                tdSuivant.style.backgroundColor = "red";

                tdSuivant.addEventListener("click", () => {
                    ouvrirModal(tdSuivant, tdSuivant.dataset.month, montantDuMois);
                });
            }

            selectedTd.replaceWith(selectedTd.cloneNode(true)); // désactive le click sur cellule payée
        }

        fermerModal();
    } catch (error) {
        alert("Erreur lors de l'enregistrement du paiement.");
        console.error(error);
    }
});






// Paiement mensuel (dans le cadre externe)
async function ouvrirModalPaiementMensuel(id_contrat, mois, montantContrat, cinClient) {
    const montant = prompt(`Saisir montant payé pour ${mois} :`);
    if (montant) {
    await window.electronAPI.ajouterPaiementWallet({
        id_contrat: parseInt(selectedContratId),
        mois: moisText,
        montant_paye: val,
        date_paiement: datePaiement // ✅ ici tu enregistres la bonne date
    });
        afficherPaiementsClient(cinClient);
    }
}



document.getElementById("btnResetPaiements").addEventListener("click", async () => {
  if (confirm("Voulez-vous vraiment supprimer tous les paiements ?")) {
    await window.electronAPI.supprimerTousLesPaiements();
    alert("Tous les paiements ont été supprimés.");
    location.reload(); // pour rafraîchir l'affichage
  }
});




// Initialiser
chargerClients();
