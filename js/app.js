/* =========================================================
   LANTAD PROTOTYPE — STATE & CONFIG
========================================================= */
const STORAGE_KEY = 'lantad_projects_v1';
const DEMO_EMAIL = 'admin@lantad.ph';
const DEMO_PASS = 'lantad2026';

let baseProjects = [];
let projects = [];
let priceCheckExecuted = false;
let isLoggedIn = false;
let activeCity = 'All';
let activeStatus = 'All';
let selectedProjectId = null;

let map = null;
let markersLayer = null;
const markerLookup = {};

/* =========================================================
   CORE ENGINE: 0.5x – 2.0x MARKET RANGE CHECK
========================================================= */
function evaluateProject(p) {
  const area = Number(p.landAreaSqm);
  const marketRate = Number(p.marketRatePerSqm);
  const declared = Number(p.declaredPrice);

  const estMarketValue = area * marketRate;
  const minValid = estMarketValue * 0.5;
  const maxValid = estMarketValue * 2.0;
  const derivedRate = area > 0 ? declared / area : 0;
  const ratio = estMarketValue > 0 ? declared / estMarketValue : 0;
  const variancePct = estMarketValue > 0 ? ((declared - estMarketValue) / estMarketValue) * 100 : 0;

  const isFlagged = declared < minValid || declared > maxValid;
  const direction = declared > maxValid ? 'above' : declared < minValid ? 'below' : 'within';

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
    ...p,
    estMarketValue,
    minValid,
    maxValid,
    derivedPricePerSqm: derivedRate,
    ratio,
    variancePct,
    isFlagged,
    direction,
    status: isFlagged ? 'Potential Malicious Project' : 'Within Market Range'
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

function formatPHP(amount) {
  return '₱' + Math.round(amount).toLocaleString('en-PH');
}

function formatShortPHP(amount) {
  if (amount >= 1e9) return '₱' + (amount / 1e9).toFixed(2) + 'B';
  if (amount >= 1e6) return '₱' + (amount / 1e6).toFixed(1) + 'M';
  return formatPHP(amount);
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[m]));
}

/* =========================================================
   INITIALIZATION & DATA LOADING
========================================================= */
async function initApp() {
  try {
    // Load from your GitHub data folder (tries root path, then parent path)
    let res = await fetch('./data/land_projects.json');
    if (!res.ok) res = await fetch('../data/land_projects.json');
    baseProjects = await res.json();
  } catch (err) {
    console.error('Failed to fetch data/land_projects.json. Run via Live Server or GitHub Pages.', err);
    showToast('Could not load data/land_projects.json. Open via Live Server or GitHub Pages.');
    baseProjects = [];
  }

  const saved = localStorage.getItem(STORAGE_KEY);
  const rawList = saved ? JSON.parse(saved) : baseProjects;
  projects = rawList.map(evaluateProject);

  // Run initial check so Welcome KPIs populate immediately
  priceCheckExecuted = true;
  updateWelcomeKPIs();
  renderAdminTable();
function statusClass(status = "") {
  const s = status.toLowerCase();
  if (s.includes("reserv") || s.includes("pend")) return "reserved";
  if (s.includes("sold") || s.includes("clos")) return "sold";
  return "available";
}

function persistProjects() {
  const cleanToSave = projects.map(({
    id, title, city, barangay, lat, lng, landAreaSqm, declaredPrice, derivedPricePerSqm, marketRatePerSqm, sources
  }) => ({
    id, title, city, barangay, lat, lng, landAreaSqm, declaredPrice, derivedPricePerSqm, marketRatePerSqm, sources
  }));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanToSave));
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2200);
}

/* =========================================================
   VIEW NAVIGATION
========================================================= */
function showView(viewName) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(`view-${viewName}`).classList.add('active');

  if (viewName === 'explorer') {
    initMapIfNeeded();
    setTimeout(() => {
      map.invalidateSize();
      renderExplorer();
    }, 60);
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
  if (viewName === 'welcome') updateWelcomeKPIs();
  if (viewName === 'admin') renderAdminTable();
  updateAuthButton();
}

function openExplorerWithCity(city) {
  activeCity = city;
  document.querySelectorAll('.seg-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.city === city);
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
  showView('explorer');
}

function updateWelcomeKPIs() {
  const total = projects.length;
  const flagged = projects.filter(p => p.isFlagged).length;
  const normal = total - flagged;
  const totalValue = projects.reduce((sum, p) => sum + Number(p.declaredPrice), 0);

  document.getElementById('kpi-total').textContent = total;
  document.getElementById('kpi-normal').textContent = normal;
  document.getElementById('kpi-flagged').textContent = flagged;
  document.getElementById('kpi-value').textContent = formatShortPHP(totalValue);
}
  STATE.map.addListener("click", () => closeDetail());

/* =========================================================
   END-TO-END ACTION: RUN PRICE CHECK
========================================================= */
function runPriceCheck(notify = false) {
  projects = projects.map(evaluateProject);
  priceCheckExecuted = true;
  STATE.projects = await loadProjects();
  buildCategoryPills();
  bindControls();
  applyFilters(true);

  updateWelcomeKPIs();
  renderExplorer();
  renderAdminTable();

  if (selectedProjectId) {
    const selected = projects.find(p => p.id === selectedProjectId);
    if (selected) openDrawer(selected);
  }

  if (notify) {
    const flaggedCount = projects.filter(p => p.isFlagged).length;
    showToast(`Price check complete: ${flaggedCount} of ${projects.length} projects flagged outside market range.`);
  // Support shareable deep link (?project=id)
  const deepId = new URLSearchParams(window.location.search).get("project");
  if (deepId && STATE.projects.some((p) => p.id === deepId)) {
    selectProject(deepId);
}
}

/* =========================================================
   MAP & EXPLORER (SCREEN 2)
========================================================= */
function initMapIfNeeded() {
  if (map) return;
  map = L.map('map').setView([14.62, 121.09], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  markersLayer = L.layerGroup().addTo(map);
}
function buildCategoryPills() {
  const container = document.getElementById("filter-pills");
  const categories = [...new Set(STATE.projects.map((p) => p.category))];

function setCityFilter(city) {
  activeCity = city;
  document.querySelectorAll('.seg-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.city === city);
  categories.forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = "pill";
    btn.dataset.filter = `cat:${cat}`;
    btn.textContent = cat;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", "false");
    container.appendChild(btn);
});
  renderExplorer();
}

function setStatusFilter(status) {
  activeStatus = status;
  document.querySelectorAll('.pill').forEach(pill => {
    pill.classList.toggle('active', pill.dataset.status === status);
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
  renderExplorer();
}

function getFilteredProjects() {
  const q = (document.getElementById('search-input')?.value || '').trim().toLowerCase();
  return projects.filter(p => {
    const matchCity = activeCity === 'All' || p.city === activeCity;
    const matchStatus = activeStatus === 'All' || (priceCheckExecuted && p.status === activeStatus);
    const matchSearch = !q ||
      p.title.toLowerCase().includes(q) ||
      p.barangay.toLowerCase().includes(q) ||
      p.city.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q);
    return matchCity && matchStatus && matchSearch;
  });
}
function applyFilters(shouldFitBounds = false) {
  const q = STATE.searchQuery.toLowerCase();

function renderExplorer() {
  const listEl = document.getElementById('project-list');
  const countEl = document.getElementById('sidebar-count');
  const statusPill = document.getElementById('check-status-pill');
  const filtered = getFilteredProjects();

  countEl.textContent = `SHOWING ${filtered.length} LAND PROJECT${filtered.length === 1 ? '' : 'S'}`;
  statusPill.textContent = priceCheckExecuted ? 'Checked (0.5×–2.0×)' : 'Unchecked';
  statusPill.classList.toggle('checked', priceCheckExecuted);

  // Render Sidebar Cards
  listEl.innerHTML = filtered.map(p => {
    const badgeClass = !priceCheckExecuted ? 'badge-gray' : p.isFlagged ? 'badge-red' : 'badge-green';
    const badgeIcon = !priceCheckExecuted ? '?' : p.isFlagged ? '&#9888;' : '&#10003;';
    const badgeText = !priceCheckExecuted ? 'Pending Check' : p.status;

    return `
      <article class="project-card ${p.id === selectedProjectId ? 'selected' : ''}" onclick="selectProject('${p.id}')">
        <div class="card-top">
          <span class="tag tag-neutral">LAND PURCHASE</span>
          <span class="mono" style="font-size:11px; color:#64748B;">${p.id}</span>
        </div>
        <div class="card-title">${p.title}</div>
        <div class="card-meta">${p.city} • Brgy. ${p.barangay} • ${Number(p.landAreaSqm).toLocaleString()} sq m</div>
        <div class="card-prices">
          <div class="price-col">
            <span>Declared Price</span>
            <strong class="mono">${formatShortPHP(p.declaredPrice)}</strong>
          </div>
          <div class="price-col">
            <span>Est. Market Value</span>
            <strong class="mono">${formatShortPHP(p.estMarketValue)}</strong>
          </div>
        </div>
        <span class="badge ${badgeClass}">${badgeIcon} ${badgeText}</span>
      </article>
    `;
  }).join('');

  // Render Map Pins
  if (!map || !markersLayer) return;
  markersLayer.clearLayers();
  Object.keys(markerLookup).forEach(k => delete markerLookup[k]);

  const bounds = [];
  filtered.forEach(p => {
    const colorClass = !priceCheckExecuted ? 'pin-gray' : p.isFlagged ? 'pin-red' : 'pin-green';
    const selectedClass = p.id === selectedProjectId ? 'pin-selected' : '';
    const icon = L.divIcon({
      className: 'custom-pin-wrapper',
      html: `<div class="pin-marker ${colorClass} ${selectedClass}"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
  STATE.filtered = STATE.projects.filter((p) => {
    if (STATE.activeFilter === "saved" && !STATE.savedIds.has(p.id)) return false;
    if (STATE.activeFilter.startsWith("cat:") && p.category !== STATE.activeFilter.slice(4)) return false;
    if (q) {
      const hay = `${p.name} ${p.location} ${p.category} ${p.status} ${p.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

    const marker = L.marker([p.lat, p.lng], { icon })
      .bindTooltip(`<strong>${p.title}</strong><br>${formatShortPHP(p.declaredPrice)} vs ${formatShortPHP(p.estMarketValue)} mkt`)
      .on('click', () => selectProject(p.id));
  renderList();
  renderMarkers();

    marker.addTo(markersLayer);
    markerLookup[p.id] = marker;
    bounds.push([p.lat, p.lng]);
  });
  const count = STATE.filtered.length;
  document.getElementById("result-count").textContent =
    `${count} ${count === 1 ? "project" : "projects"} shown`;

  if (bounds.length > 0 && !selectedProjectId) {
    map.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
  }
  if (shouldFitBounds && count > 0) fitVisibleBounds();
}

function selectProject(id) {
  selectedProjectId = id;
  const project = projects.find(p => p.id === id);
  if (!project) return;
function renderList() {
  const listEl = document.getElementById("project-list");

  renderExplorer();
  if (map) {
    map.flyTo([project.lat, project.lng], 15, { duration: 0.6 });
  if (!STATE.filtered.length) {
    listEl.innerHTML = `<div class="empty-state">No matching land projects found. Try clearing your search or filter.</div>`;
    return;
}
  openDrawer(project);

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

/* =========================================================
   PROJECT INSPECTION DRAWER (SCREEN 3)
========================================================= */
function openDrawer(p) {
  document.getElementById('drawer-city').textContent = p.city;
  document.getElementById('drawer-title').textContent = p.title;

  const alertEl = document.getElementById('drawer-alert');
  if (p.isFlagged) {
    const reason = p.direction === 'above' ? 'exceeds' : 'falls below';
    alertEl.className = 'alert-box alert-red';
    alertEl.innerHTML = `
      <strong>&#9888; Potential Malicious Project</strong><br>
      Declared price (<strong>${formatPHP(p.declaredPrice)}</strong>) ${reason} the acceptable market range
      (${formatShortPHP(p.minValid)} – ${formatShortPHP(p.maxValid)}).
    `;
  } else {
    alertEl.className = 'alert-box alert-green';
    alertEl.innerHTML = `
      <strong>&#10003; Within Market Range</strong><br>
      Declared price falls within the 0.5× – 2.0× local market benchmark (${formatShortPHP(p.minValid)} – ${formatShortPHP(p.maxValid)}).
    `;
  }
function renderMarkers() {
  STATE.markers.forEach(({ marker }) => { marker.map = null; });
  STATE.markers.clear();

  const sign = p.variancePct >= 0 ? '+' : '';
  const varianceEl = document.getElementById('drawer-variance');
  varianceEl.textContent = `${sign}${p.variancePct.toFixed(1)}% (${p.ratio.toFixed(2)}× Market)`;
  varianceEl.className = `mono variance-label ${p.isFlagged ? 'text-red' : 'text-green'}`;

  document.getElementById('drawer-range-text').textContent = `${formatShortPHP(p.minValid)} – ${formatShortPHP(p.maxValid)}`;
  document.getElementById('drawer-declared-text').textContent = formatShortPHP(p.declaredPrice);

  const maxScale = Math.max(p.maxValid, p.declaredPrice) || 1;
  document.getElementById('bar-market').style.width = `${Math.min(100, (p.maxValid / maxScale) * 100)}%`;
  const declaredBar = document.getElementById('bar-declared');
  declaredBar.style.width = `${Math.min(100, (p.declaredPrice / maxScale) * 100)}%`;
  declaredBar.className = `bar-fill ${p.isFlagged ? 'bar-red' : 'bar-navy'}`;

  document.getElementById('detail-barangay').textContent = p.barangay;
  document.getElementById('detail-area').textContent = `${Number(p.landAreaSqm).toLocaleString()} sq m`;
  document.getElementById('detail-market-rate').textContent = `${formatPHP(p.marketRatePerSqm)} / sq m`;
  document.getElementById('detail-market-val').textContent = formatPHP(p.estMarketValue);
  document.getElementById('detail-range').textContent = `${formatPHP(p.minValid)} – ${formatPHP(p.maxValid)}`;
  document.getElementById('detail-declared').textContent = formatPHP(p.declaredPrice);
  document.getElementById('detail-derived-rate').textContent = `${formatPHP(p.derivedPricePerSqm)} / sq m`;
  document.getElementById('detail-coords').textContent = `${Number(p.lat).toFixed(4)}° N, ${Number(p.lng).toFixed(4)}° E`;

  const sourcesEl = document.getElementById('detail-sources');
  sourcesEl.innerHTML = (p.sources && p.sources.length)
    ? p.sources.map((url, idx) => `<li><a href="${url}" target="_blank" rel="noopener">Source ${idx + 1}: ${url}</a></li>`).join('')
    : '<li style="font-size:12px; color:#64748B;">No source links provided.</li>';

  document.getElementById('inspection-drawer').classList.remove('hidden');
}
  STATE.filtered.forEach((p) => {
    const pin = document.createElement("div");
    pin.className = `map-pin ${STATE.selectedId === p.id ? "active" : ""}`;
    pin.innerHTML = `<span class="status-dot ${statusClass(p.status)}"></span><span>${escapeHtml(p.name)}</span>`;

function closeDrawer() {
  selectedProjectId = null;
  document.getElementById('inspection-drawer').classList.add('hidden');
  renderExplorer();
}
    const marker = new STATE.AdvancedMarkerElement({
      map: STATE.map,
      position: { lat: p.lat, lng: p.lng },
      content: pin,
      title: p.name,
    });

/* =========================================================
   STAFF LOGIN & INVALID CREDENTIALS (SCREENS 4 & 5)
========================================================= */
function handleLogin(event) {
  event.preventDefault();
  const emailInput = document.getElementById('login-email');
  const passInput = document.getElementById('login-password');
  const errorBox = document.getElementById('login-error');

  if (emailInput.value.trim() === DEMO_EMAIL && passInput.value === DEMO_PASS) {
    isLoggedIn = true;
    errorBox.classList.add('hidden');
    emailInput.classList.remove('input-error');
    passInput.classList.remove('input-error');
    showToast('Signed in as Staff Admin.');
    showView('admin');
  } else {
    errorBox.classList.remove('hidden');
    emailInput.classList.add('input-error');
    passInput.classList.add('input-error');
  }
    marker.addListener("click", () => selectProject(p.id));
    STATE.markers.set(p.id, { marker, pin });
  });
}

function handleAuthNav() {
  showView(isLoggedIn ? 'admin' : 'login');
}
function selectProject(id) {
  const project = STATE.projects.find((p) => p.id === id);
  if (!project) return;

function updateAuthButton() {
  const btn = document.getElementById('nav-auth-btn');
  if (btn) btn.textContent = isLoggedIn ? 'Admin Repo' : 'Staff Login';
}
  STATE.selectedId = id;

function logout() {
  isLoggedIn = false;
  document.getElementById('login-form').reset();
  showToast('Logged out.');
  showView('welcome');
}
  // Update active pin & list highlight
  STATE.markers.forEach(({ pin }, key) => pin.classList.toggle("active", key === id));
  document.querySelectorAll(".project-card").forEach((el) => {
    el.classList.toggle("selected", el.dataset.id === id);
  });

/* =========================================================
   ADMIN REPOSITORY & CRUD (SCREEN 6)
========================================================= */
function renderAdminTable() {
  const tbody = document.getElementById('admin-table-body');
  if (!tbody) return;

  tbody.innerHTML = projects.map(p => {
    const badgeClass = p.isFlagged ? 'badge-red' : 'badge-green';
    const badgeIcon = p.isFlagged ? '&#9888;' : '&#10003;';
    return `
      <tr>
        <td class="mono">${p.id}</td>
        <td><strong>${p.title}</strong><br><span style="font-size:12px; color:#64748B;">Brgy. ${p.barangay}</span></td>
        <td>${p.city}</td>
        <td class="num mono">${Number(p.landAreaSqm).toLocaleString()}</td>
        <td class="num mono">${formatPHP(p.estMarketValue)}</td>
        <td class="num mono">${formatPHP(p.declaredPrice)}</td>
        <td><span class="badge ${badgeClass}">${badgeIcon} ${p.status}</span></td>
        <td>
          <div class="table-actions">
            <button class="btn btn-outline btn-xs" onclick="openProjectModal('${p.id}')">Edit</button>
            <button class="btn btn-outline btn-xs" onclick="jumpToMap('${p.id}')">Map</button>
            <button class="btn btn-outline btn-xs text-red" onclick="deleteProject('${p.id}')">Delete</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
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

function jumpToMap(id) {
  activeCity = 'All';
  activeStatus = 'All';
  showView('explorer');
  setTimeout(() => selectProject(id), 120);
function closeDetail() {
  STATE.selectedId = null;
  document.getElementById("detail-sheet").classList.add("hidden");
  STATE.markers.forEach(({ pin }) => pin.classList.remove("active"));
  document.querySelectorAll(".project-card").forEach((el) => el.classList.remove("selected"));
}

function openProjectModal(editId = null) {
  const modal = document.getElementById('project-modal');
  const form = document.getElementById('project-form');
  form.reset();

  if (editId) {
    const p = projects.find(item => item.id === editId);
    if (!p) return;
    document.getElementById('modal-title').textContent = `Edit ${p.id}`;
    document.getElementById('form-id').value = p.id;
    document.getElementById('form-title').value = p.title;
    document.getElementById('form-city').value = p.city;
    document.getElementById('form-barangay').value = p.barangay;
    document.getElementById('form-lat').value = p.lat;
    document.getElementById('form-lng').value = p.lng;
    document.getElementById('form-area').value = p.landAreaSqm;
    document.getElementById('form-market-rate').value = p.marketRatePerSqm;
    document.getElementById('form-declared').value = p.declaredPrice;
    document.getElementById('form-source').value = (p.sources && p.sources[0]) || '';
function toggleSave(id) {
  if (STATE.savedIds.has(id)) {
    STATE.savedIds.delete(id);
    showToast("Removed from Saved");
} else {
    document.getElementById('modal-title').textContent = 'Add Land Project';
    document.getElementById('form-id').value = '';
    STATE.savedIds.add(id);
    showToast("Saved to your shortlist");
}

  updateLiveFlagPreview();
  modal.classList.remove('hidden');
  localStorage.setItem("saved_land_projects", JSON.stringify([...STATE.savedIds]));
  const project = STATE.projects.find((p) => p.id === id);
  if (project) renderDetailSheet(project);
  if (STATE.activeFilter === "saved") applyFilters(false);
}

function closeProjectModal() {
  document.getElementById('project-modal').classList.add('hidden');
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

function updateLiveFlagPreview() {
  const area = Number(document.getElementById('form-area').value);
  const rate = Number(document.getElementById('form-market-rate').value);
  const declared = Number(document.getElementById('form-declared').value);
  const box = document.getElementById('live-flag-preview');

  if (!area || !rate || !declared) {
    box.className = 'live-preview';
    box.textContent = 'Enter area, market rate, and declared price to preview the automated flag.';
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

  const check = evaluateProject({ landAreaSqm: area, marketRatePerSqm: rate, declaredPrice: declared });
  box.className = `live-preview ${check.isFlagged ? 'alert-red' : 'alert-green'}`;
  box.innerHTML = `
    <strong>Live Preview: ${check.status}</strong><br>
    Est. Market Value: ${formatPHP(check.estMarketValue)} |
    Acceptable Range: ${formatShortPHP(check.minValid)} – ${formatShortPHP(check.maxValid)}
  `;
}

function saveProjectForm(event) {
  event.preventDefault();
  const editId = document.getElementById('form-id').value;
  const city = document.getElementById('form-city').value;
  const sourceVal = document.getElementById('form-source').value.trim();

  const record = {
    id: editId || `${city.startsWith('Pasig') ? 'PSG' : 'QC'}-${String(projects.length + 1).padStart(3, '0')}`,
    title: document.getElementById('form-title').value.trim(),
    city,
    barangay: document.getElementById('form-barangay').value.trim(),
    lat: Number(document.getElementById('form-lat').value),
    lng: Number(document.getElementById('form-lng').value),
    landAreaSqm: Number(document.getElementById('form-area').value),
    marketRatePerSqm: Number(document.getElementById('form-market-rate').value),
    declaredPrice: Number(document.getElementById('form-declared').value),
    sources: sourceVal ? [sourceVal] : []
  };

  const evaluated = evaluateProject(record);
  if (editId) {
    projects = projects.map(p => (p.id === editId ? evaluated : p));
    showToast(`Updated ${editId}.`);
  } else {
    projects.push(evaluated);
    showToast(`Added ${evaluated.id}.`);
  }
  clearBtn.addEventListener("click", () => {
    searchInput.value = "";
    clearBtn.classList.add("hidden");
    STATE.searchQuery = "";
    applyFilters(true);
    searchInput.focus();
  });

  persistProjects();
  closeProjectModal();
  renderAdminTable();
  updateWelcomeKPIs();
}
  document.getElementById("toggle-panel-btn").addEventListener("click", () => {
    document.getElementById("explorer-panel").classList.toggle("collapsed");
  });

function deleteProject(id) {
  if (!confirm(`Delete project ${id}?`)) return;
  projects = projects.filter(p => p.id !== id);
  persistProjects();
  renderAdminTable();
  updateWelcomeKPIs();
  showToast(`Deleted ${id}.`);
}
  document.getElementById("close-detail-btn").addEventListener("click", closeDetail);
  document.getElementById("fit-bounds-btn").addEventListener("click", fitVisibleBounds);
  document.getElementById("zoom-in-btn").addEventListener("click", () => STATE.map.setZoom(STATE.map.getZoom() + 1));
  document.getElementById("zoom-out-btn").addEventListener("click", () => STATE.map.setZoom(STATE.map.getZoom() - 1));

function exportJSON() {
  const clean = projects.map(({
    id, title, city, barangay, lat, lng, landAreaSqm, declaredPrice, derivedPricePerSqm, marketRatePerSqm, sources
  }) => ({
    id, title, city, barangay, lat, lng, landAreaSqm, declaredPrice, derivedPricePerSqm, marketRatePerSqm, sources
  }));

  const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'land_projects.json';
  a.click();
  URL.revokeObjectURL(url);
}
  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      STATE.map.setMapTypeId(btn.dataset.mapType);
    });
  });

function importJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!Array.isArray(parsed)) throw new Error('JSON must be an array.');
      projects = parsed.map(evaluateProject);
      persistProjects();
      renderAdminTable();
      updateWelcomeKPIs();
      showToast(`Imported ${projects.length} land projects.`);
    } catch (err) {
      showToast('Invalid JSON file format.');
  // Keyboard shortcuts: "/" to search, "Escape" to close detail sheet
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === "Escape") {
      closeDetail();
}
  };
  reader.readAsText(file);
  event.target.value = '';
}

function resetToBaseData() {
  localStorage.removeItem(STORAGE_KEY);
  projects = baseProjects.map(evaluateProject);
  renderAdminTable();
  updateWelcomeKPIs();
  showToast('Reset to original data/land_projects.json.');
}

/* =========================================================
   UTILITY: TOAST
========================================================= */
let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
  });
}

document.addEventListener('DOMContentLoaded', initApp);
window.initApp = initApp;
