const STATE = {
  map: null,
  projects: [],
  filtered: [],
  markers: new Map(),
  selectedId: null,
  activeFilter: "all",
  searchQuery: "",
  savedIds: new Set(JSON.parse(localStorage.getItem("saved_land_projects") || "[]")),
};

const FALLBACK_PROJECTS = [
  {
    id: "antipolo-ridge",
    name: "Antipolo Ridge Parcel",
    category: "Residential",
    status: "Available",
    location: "Cupang, Antipolo, Rizal",
    area: "1,250 sqm",
    price: "₱18,750,000",
    lat: 14.6255,
    lng: 121.1245,
    description: "Elevated corner lot with overlooking city views, concrete road access, and clean title.",
  },
  {
    id: "marikina-valley-hub",
    name: "Valley Commercial Lot",
    category: "Commercial",
    status: "Reserved",
    location: "Marikina Heights, Metro Manila",
    area: "840 sqm",
    price: "₱29,400,000",
    lat: 14.6507,
    lng: 121.1165,
    description: "High-visibility frontage suited for mixed-use retail or boutique office development.",
  },
  {
    id: "tanay-highlands",
    name: "Sierra Agro-Estate",
    category: "Agricultural",
    status: "Available",
    location: "Tanay, Rizal",
    area: "4,800 sqm",
    price: "₱9,600,000",
    lat: 14.5824,
    lng: 121.2862,
    description: "Gently rolling terrain with natural spring water access and cool mountain climate.",
  },
];

// Normalize flexible JSON schemas so your existing land_projects.json works smoothly
function normalizeProject(raw, index) {
  const lat = Number(raw.lat ?? raw.latitude ?? raw.coordinates?.lat);
  const lng = Number(raw.lng ?? raw.lon ?? raw.longitude ?? raw.coordinates?.lng);
  return {
    id: String(raw.id ?? `project-${index + 1}`),
    name: raw.name || raw.title || `Project ${index + 1}`,
    category: raw.category || raw.type || "Land",
    status: raw.status || "Available",
    location: raw.location || raw.address || "Location not specified",
    area: raw.area || raw.lot_area || raw.size || "—",
    price: raw.price || raw.budget || "On Request",
    image: raw.image || raw.photo || "",
    description: raw.description || raw.details || "No description provided yet.",
    lat: Number.isFinite(lat) ? lat : 14.6255,
    lng: Number.isFinite(lng) ? lng : 121.1245,
  };
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[m]));
}

function statusClass(status = "") {
  const s = status.toLowerCase();
  if (s.includes("reserv") || s.includes("pend")) return "reserved";
  if (s.includes("sold") || s.includes("clos")) return "sold";
  return "available";
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2200);
}

async function loadProjects() {
  try {
    const res = await fetch("data/land_projects.json");
    if (!res.ok) throw new Error("JSON not found");
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.projects || data.items || []);
    if (!list.length) throw new Error("Empty JSON");
    return list.map(normalizeProject);
  } catch {
    showToast("Showing sample data (check data/land_projects.json)");
    return FALLBACK_PROJECTS.map(normalizeProject);
  }
}

async function initApp() {
  const { Map } = await google.maps.importLibrary("maps");
  const { AdvancedMarkerElement } = await google.maps.importLibrary("marker");
  const { LatLngBounds } = await google.maps.importLibrary("core");

  STATE.AdvancedMarkerElement = AdvancedMarkerElement;
  STATE.LatLngBounds = LatLngBounds;

  STATE.map = new Map(document.getElementById("map"), {
    center: { lat: 14.6255, lng: 121.1245 },
    zoom: 12,
    mapId: "DEMO_MAP_ID",
    disableDefaultUI: true,
    clickableIcons: false,
    gestureHandling: "greedy",
  });

  STATE.map.addListener("click", () => closeDetail());

  STATE.projects = await loadProjects();
  buildCategoryPills();
  bindControls();
  applyFilters(true);

  // Support shareable deep link (?project=id)
  const deepId = new URLSearchParams(window.location.search).get("project");
  if (deepId && STATE.projects.some((p) => p.id === deepId)) {
    selectProject(deepId);
  }
}

function buildCategoryPills() {
  const container = document.getElementById("filter-pills");
  const categories = [...new Set(STATE.projects.map((p) => p.category))];

  categories.forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = "pill";
    btn.dataset.filter = `cat:${cat}`;
    btn.textContent = cat;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", "false");
    container.appendChild(btn);
  });

  container.addEventListener("click", (e) => {
    const pill = e.target.closest(".pill");
    if (!pill) return;
    container.querySelectorAll(".pill").forEach((p) => {
      p.classList.remove("active");
      p.setAttribute("aria-selected", "false");
    });
    pill.classList.add("active");
    pill.setAttribute("aria-selected", "true");
    STATE.activeFilter = pill.dataset.filter;
    applyFilters(true);
  });
}

function applyFilters(shouldFitBounds = false) {
  const q = STATE.searchQuery.toLowerCase();

  STATE.filtered = STATE.projects.filter((p) => {
    if (STATE.activeFilter === "saved" && !STATE.savedIds.has(p.id)) return false;
    if (STATE.activeFilter.startsWith("cat:") && p.category !== STATE.activeFilter.slice(4)) return false;
    if (q) {
      const hay = `${p.name} ${p.location} ${p.category} ${p.status} ${p.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  renderList();
  renderMarkers();

  const count = STATE.filtered.length;
  document.getElementById("result-count").textContent =
    `${count} ${count === 1 ? "project" : "projects"} shown`;

  if (shouldFitBounds && count > 0) fitVisibleBounds();
}

function renderList() {
  const listEl = document.getElementById("project-list");

  if (!STATE.filtered.length) {
    listEl.innerHTML = `<div class="empty-state">No matching land projects found. Try clearing your search or filter.</div>`;
    return;
  }

  listEl.innerHTML = STATE.filtered.map((p) => `
    <button class="project-card ${STATE.selectedId === p.id ? "selected" : ""}" data-id="${escapeHtml(p.id)}">
      <div class="card-top">
        <h2 class="card-title">${escapeHtml(p.name)}</h2>
        <span class="status-badge">
          <span class="status-dot ${statusClass(p.status)}"></span>
          ${escapeHtml(p.status)}
        </span>
      </div>
      <div class="card-meta">
        <span>${escapeHtml(p.location)}</span>
        <span>&middot;</span>
        <span>${escapeHtml(p.area)}</span>
      </div>
    </button>
  `).join("");

  listEl.querySelectorAll(".project-card").forEach((card) => {
    card.addEventListener("click", () => selectProject(card.dataset.id));
  });
}

function renderMarkers() {
  STATE.markers.forEach(({ marker }) => { marker.map = null; });
  STATE.markers.clear();

  STATE.filtered.forEach((p) => {
    const pin = document.createElement("div");
    pin.className = `map-pin ${STATE.selectedId === p.id ? "active" : ""}`;
    pin.innerHTML = `<span class="status-dot ${statusClass(p.status)}"></span><span>${escapeHtml(p.name)}</span>`;

    const marker = new STATE.AdvancedMarkerElement({
      map: STATE.map,
      position: { lat: p.lat, lng: p.lng },
      content: pin,
      title: p.name,
    });

    marker.addListener("click", () => selectProject(p.id));
    STATE.markers.set(p.id, { marker, pin });
  });
}

function selectProject(id) {
  const project = STATE.projects.find((p) => p.id === id);
  if (!project) return;

  STATE.selectedId = id;

  // Update active pin & list highlight
  STATE.markers.forEach(({ pin }, key) => pin.classList.toggle("active", key === id));
  document.querySelectorAll(".project-card").forEach((el) => {
    el.classList.toggle("selected", el.dataset.id === id);
  });

  // Smooth spatial pan & zoom
  STATE.map.panTo({ lat: project.lat, lng: project.lng });
  if (STATE.map.getZoom() < 14) STATE.map.setZoom(15);

  renderDetailSheet(project);
}

function renderDetailSheet(p) {
  const isSaved = STATE.savedIds.has(p.id);
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;

  const content = document.getElementById("detail-content");
  content.innerHTML = `
    ${p.image ? `<img class="detail-image" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" />` : ""}
    <span class="status-badge">
      <span class="status-dot ${statusClass(p.status)}"></span>
      ${escapeHtml(p.status)} &middot; ${escapeHtml(p.category)}
    </span>
    <h2 class="detail-title">${escapeHtml(p.name)}</h2>
    <p class="detail-location">${escapeHtml(p.location)}</p>

    <div class="metrics-grid">
      <div class="metric-box">
        <span class="metric-label">Lot Area</span>
        <span class="metric-value">${escapeHtml(p.area)}</span>
      </div>
      <div class="metric-box">
        <span class="metric-label">Price</span>
        <span class="metric-value">${escapeHtml(p.price)}</span>
      </div>
    </div>

    <p class="detail-desc">${escapeHtml(p.description)}</p>

    <div class="action-row">
      <a class="btn-primary" href="${directionsUrl}" target="_blank" rel="noopener">Directions</a>
      <button class="btn-secondary" id="save-btn">${isSaved ? "Saved ✓" : "Save"}</button>
      <button class="btn-secondary" id="share-btn">Share</button>
    </div>
  `;

  document.getElementById("save-btn").addEventListener("click", () => toggleSave(p.id));
  document.getElementById("share-btn").addEventListener("click", () => shareProject(p.id));
  document.getElementById("detail-sheet").classList.remove("hidden");
}

function closeDetail() {
  STATE.selectedId = null;
  document.getElementById("detail-sheet").classList.add("hidden");
  STATE.markers.forEach(({ pin }) => pin.classList.remove("active"));
  document.querySelectorAll(".project-card").forEach((el) => el.classList.remove("selected"));
}

function toggleSave(id) {
  if (STATE.savedIds.has(id)) {
    STATE.savedIds.delete(id);
    showToast("Removed from Saved");
  } else {
    STATE.savedIds.add(id);
    showToast("Saved to your shortlist");
  }
  localStorage.setItem("saved_land_projects", JSON.stringify([...STATE.savedIds]));
  const project = STATE.projects.find((p) => p.id === id);
  if (project) renderDetailSheet(project);
  if (STATE.activeFilter === "saved") applyFilters(false);
}

async function shareProject(id) {
  const url = new URL(window.location.href);
  url.searchParams.set("project", id);
  try {
    await navigator.clipboard.writeText(url.toString());
    showToast("Project link copied");
  } catch {
    showToast("Unable to copy link");
  }
}

function fitVisibleBounds() {
  if (STATE.filtered.length === 1) {
    const p = STATE.filtered[0];
    STATE.map.panTo({ lat: p.lat, lng: p.lng });
    STATE.map.setZoom(15);
    return;
  }
  const bounds = new STATE.LatLngBounds();
  STATE.filtered.forEach((p) => bounds.extend({ lat: p.lat, lng: p.lng }));
  STATE.map.fitBounds(bounds, { top: 60, right: 60, bottom: 60, left: window.innerWidth > 820 ? 400 : 40 });
}

function bindControls() {
  const searchInput = document.getElementById("search-input");
  const clearBtn = document.getElementById("clear-search-btn");
  let debounceTimer;

  searchInput.addEventListener("input", (e) => {
    clearBtn.classList.toggle("hidden", !e.target.value);
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      STATE.searchQuery = e.target.value.trim();
      applyFilters(false);
    }, 180);
  });

  clearBtn.addEventListener("click", () => {
    searchInput.value = "";
    clearBtn.classList.add("hidden");
    STATE.searchQuery = "";
    applyFilters(true);
    searchInput.focus();
  });

  document.getElementById("toggle-panel-btn").addEventListener("click", () => {
    document.getElementById("explorer-panel").classList.toggle("collapsed");
  });

  document.getElementById("close-detail-btn").addEventListener("click", closeDetail);
  document.getElementById("fit-bounds-btn").addEventListener("click", fitVisibleBounds);
  document.getElementById("zoom-in-btn").addEventListener("click", () => STATE.map.setZoom(STATE.map.getZoom() + 1));
  document.getElementById("zoom-out-btn").addEventListener("click", () => STATE.map.setZoom(STATE.map.getZoom() - 1));

  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      STATE.map.setMapTypeId(btn.dataset.mapType);
    });
  });

  // Keyboard shortcuts: "/" to search, "Escape" to close detail sheet
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === "Escape") {
      closeDetail();
    }
  });
}

window.initApp = initApp;
