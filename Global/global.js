// Global/global.js

// Variable globale pour stocker les immeubles
let allImmeubles = [];

// Fonction principale d'initialisation
function initGlobalNavbar() {
    // Charger le HTML de la navbar
    loadNavbarHTML()
        .then(() => {
            // Initialiser les composants une fois le HTML chargé
            initNotifications();
            initSearch();
            loadImmeubles();
        })
        .catch(error => {
            console.error("Erreur lors du chargement de la navbar:", error);
        });
}

// Charger le HTML de la navbar
function loadNavbarHTML() {
    return new Promise((resolve, reject) => {
        // Vérifier si le conteneur existe
        const container = document.getElementById("global-navbar-container");
        if (!container) {
            reject(new Error("Conteneur global-navbar-container introuvable"));
            return;
        }

        // Chemin relatif vers le fichier HTML
        const htmlPath = "../Global/global.html";
        
        fetch(htmlPath)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`Erreur HTTP ${response.status}`);
                }
                return response.text();
            })
            .then(data => {
                container.innerHTML = data;
                resolve();
            })
            .catch(error => {
                reject(error);
            });
    });
}

// Initialiser les notifications
function initNotifications() {
    const bellIcon = document.getElementById('bellIcon');
    const notifBadge = document.getElementById('notifBadge');
    const dropdown = document.getElementById('notificationDropdown');
    const notifItemsContainer = document.getElementById('notifItemsContainer');

    // Vérifier que tous les éléments existent
    if (!bellIcon || !notifBadge || !dropdown || !notifItemsContainer) {
        console.warn("Éléments de notification non trouvés");
        return;
    }

    async function loadNotifications() {
        try {
            const notifications = await window.electronAPI.getPaiementNotifications();
            notifItemsContainer.innerHTML = '';

            if (notifications.length === 0) {
                notifItemsContainer.innerHTML = '<div class="notif-item">Aucune notification</div>';
                notifBadge.style.display = 'none';
            } else {
                notifications.forEach(text => {
                    const item = document.createElement('div');
                    item.className = 'notif-item';
                    item.textContent = text;
                    notifItemsContainer.appendChild(item);
                });
                notifBadge.style.display = 'block';
            }
        } catch (e) {
            console.error("Erreur lors du chargement des notifications:", e);
            notifBadge.style.display = 'none';
        }
    }

    // Charger les notifications au démarrage
    loadNotifications();

    // Gestion du clic sur la cloche
    bellIcon.addEventListener('click', (e) => {
        if (dropdown.classList.contains('show')) {
            dropdown.classList.remove('show');
            notifBadge.style.display = 'none';
        } else {
            dropdown.classList.add('show');
            notifBadge.style.display = 'none';
            loadNotifications();
        }
        e.stopPropagation();
    });

    // Fermer si clic à l'extérieur
    document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target) && !bellIcon.contains(e.target)) {
            dropdown.classList.remove('show');
            notifBadge.style.display = 'none';
        }
    });
}

// Initialiser la recherche
function initSearch() {
    const toggleSearchBtn = document.getElementById('toggleSearch');
    const searchIcon = document.getElementById('searchIcon');
    const closeSearch = document.getElementById('closeSearch');
    const searchOverlay = document.getElementById('searchOverlay');
    const searchInput = document.getElementById('searchInput');

    // Vérifier que tous les éléments existent
    if (!toggleSearchBtn || !searchIcon || !closeSearch || !searchOverlay || !searchInput) {
        console.warn("Éléments de recherche non trouvés");
        return;
    }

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
        e.preventDefault();
        if (searchOverlay.classList.contains('show')) {
            closeSearchOverlay();
        } else {
            openSearch();
        }
    });

    // Close from X inside search bar
    closeSearch.addEventListener('click', closeSearchOverlay);

    // Recherche en temps réel
    searchInput.addEventListener("input", (e) => {
        const term = e.target.value.toLowerCase();
        
        // Filtrer les immeubles
        const filtres = allImmeubles.filter(imm =>
            imm.adresse_imm && imm.adresse_imm.toLowerCase().includes(term) ||
            imm.superficie && imm.superficie.toString().toLowerCase().includes(term) ||
            imm.type_immeuble && imm.type_immeuble.toLowerCase().includes(term) ||
            imm.type_location && imm.type_location.toLowerCase().includes(term) ||
            imm.montant_estime && imm.montant_estime.toString().toLowerCase().includes(term)
        );
        
        afficherImmeubles(filtres);
    });
}

// Charger les immeubles
async function loadImmeubles() {
    try {
        // Vérifier si l'API electron est disponible
        if (window.electronAPI && typeof window.electronAPI.getAllImmeublesAvecImages === 'function') {
            allImmeubles = await window.electronAPI.getAllImmeublesAvecImages();
            afficherImmeubles(allImmeubles);
        } else {
            console.warn("API electron non disponible pour charger les immeubles");
        }
    } catch (error) {
        console.error("Erreur lors du chargement des immeubles:", error);
    }
}

// Afficher les immeubles
function afficherImmeubles(immeubles) {
    const grid = document.getElementById("immeubleGrid");
    if (!grid) return;
    
    grid.innerHTML = "";

    if (!immeubles || immeubles.length === 0) {
        grid.innerHTML = "<p>Aucun immeuble trouvé.</p>";
        return;
    }

    immeubles.forEach((imm) => {
        const card = document.createElement("div");
        card.className = "immeuble-card";

        const imageContainer = document.createElement("div");
        imageContainer.className = "immeuble-image-container";

        const img = document.createElement("img");
        let currentIndex = 0;

        // Chemin d'image par défaut
        const defaultImage = "assets/images/maison.webp";
        
        // Préparer les images
        const images = imm.images && imm.images.length > 0
            ? imm.images.map(b64 => `data:image/jpeg;base64,${b64}`)
            : [defaultImage];

        img.src = images[currentIndex];
        imageContainer.appendChild(img);

        // Flèches de navigation (seulement si plusieurs images)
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
        }

        const info = document.createElement("div");
        info.className = "immeuble-info";
        info.innerHTML = `
            <h4>${imm.adresse_imm || 'Adresse non disponible'}</h4>
            <p><strong>Superficie:</strong> ${imm.superficie || 'N/A'} m²</p>
            <p><strong>Type:</strong> ${imm.type_immeuble || 'N/A'}</p>
            <p><strong>Usage:</strong> ${imm.type_location || 'N/A'}</p>
            <p><strong>Montant estimé:</strong> ${imm.montant_estime || 'N/A'} TND</p>
            <p class="extra" style="display:none;"><strong>Commentaire:</strong> ${imm.commentaire || "—"}</p>
        `;

        // Bouton de fermeture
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

        // Agrandir la carte au clic
        card.addEventListener("click", (e) => {
            e.stopPropagation();
            const isExpanded = card.classList.contains("expanded");

            // Fermer toutes les autres cartes
            document.querySelectorAll(".immeuble-card.expanded").forEach(c => {
                c.classList.remove("expanded");
            });
            
            document.body.classList.remove("expansion-active");

            if (!isExpanded) {
                card.classList.add("expanded");
                document.body.classList.add("expansion-active");
                info.querySelectorAll("p.extra").forEach(p => p.style.display = "block");
            }
        });

        card.appendChild(imageContainer);
        card.appendChild(info);
        grid.appendChild(card);
    });
}

// Initialiser quand le DOM est chargé
document.addEventListener("DOMContentLoaded", initGlobalNavbar);

// Exporter les fonctions pour une utilisation externe
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initGlobalNavbar,
        loadImmeubles,
        afficherImmeubles
    };
}