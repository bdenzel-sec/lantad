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
  };
}

function formatPHP(amount) {
  return '₱' + Math.round(amount).toLocaleString('en-PH');
}

function formatShortPHP(amount) {
  if (amount >= 1e9) return '₱' + (amount / 1e9).toFixed(2) + 'B';
  if (amount >= 1e6) return '₱' + (amount / 1e6).toFixed(1) + 'M';
  return formatPHP(amount);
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
}

function persistProjects() {
  const cleanToSave = projects.map(({
    id, title, city, barangay, lat, lng, landAreaSqm, declaredPrice, derivedPricePerSqm, marketRatePerSqm, sources
  }) => ({
    id, title, city, barangay, lat, lng, landAreaSqm, declaredPrice, derivedPricePerSqm, marketRatePerSqm, sources
  }));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanToSave));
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
  }
  if (viewName === 'welcome') updateWelcomeKPIs();
  if (viewName === 'admin') renderAdminTable();
  updateAuthButton();
}

function openExplorerWithCity(city) {
  activeCity = city;
  document.querySelectorAll('.seg-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.city === city);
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

/* =========================================================
   END-TO-END ACTION: RUN PRICE CHECK
========================================================= */
function runPriceCheck(notify = false) {
  projects = projects.map(evaluateProject);
  priceCheckExecuted = true;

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

function setCityFilter(city) {
  activeCity = city;
  document.querySelectorAll('.seg-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.city === city);
  });
  renderExplorer();
}

function setStatusFilter(status) {
  activeStatus = status;
  document.querySelectorAll('.pill').forEach(pill => {
    pill.classList.toggle('active', pill.dataset.status === status);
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

    const marker = L.marker([p.lat, p.lng], { icon })
      .bindTooltip(`<strong>${p.title}</strong><br>${formatShortPHP(p.declaredPrice)} vs ${formatShortPHP(p.estMarketValue)} mkt`)
      .on('click', () => selectProject(p.id));

    marker.addTo(markersLayer);
    markerLookup[p.id] = marker;
    bounds.push([p.lat, p.lng]);
  });

  if (bounds.length > 0 && !selectedProjectId) {
    map.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
  }
}

function selectProject(id) {
  selectedProjectId = id;
  const project = projects.find(p => p.id === id);
  if (!project) return;

  renderExplorer();
  if (map) {
    map.flyTo([project.lat, project.lng], 15, { duration: 0.6 });
  }
  openDrawer(project);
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

function closeDrawer() {
  selectedProjectId = null;
  document.getElementById('inspection-drawer').classList.add('hidden');
  renderExplorer();
}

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
}

function handleAuthNav() {
  showView(isLoggedIn ? 'admin' : 'login');
}

function updateAuthButton() {
  const btn = document.getElementById('nav-auth-btn');
  if (btn) btn.textContent = isLoggedIn ? 'Admin Repo' : 'Staff Login';
}

function logout() {
  isLoggedIn = false;
  document.getElementById('login-form').reset();
  showToast('Logged out.');
  showView('welcome');
}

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
}

function jumpToMap(id) {
  activeCity = 'All';
  activeStatus = 'All';
  showView('explorer');
  setTimeout(() => selectProject(id), 120);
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
  } else {
    document.getElementById('modal-title').textContent = 'Add Land Project';
    document.getElementById('form-id').value = '';
  }

  updateLiveFlagPreview();
  modal.classList.remove('hidden');
}

function closeProjectModal() {
  document.getElementById('project-modal').classList.add('hidden');
}

function updateLiveFlagPreview() {
  const area = Number(document.getElementById('form-area').value);
  const rate = Number(document.getElementById('form-market-rate').value);
  const declared = Number(document.getElementById('form-declared').value);
  const box = document.getElementById('live-flag-preview');

  if (!area || !rate || !declared) {
    box.className = 'live-preview';
    box.textContent = 'Enter area, market rate, and declared price to preview the automated flag.';
    return;
  }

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

  persistProjects();
  closeProjectModal();
  renderAdminTable();
  updateWelcomeKPIs();
}

function deleteProject(id) {
  if (!confirm(`Delete project ${id}?`)) return;
  projects = projects.filter(p => p.id !== id);
  persistProjects();
  renderAdminTable();
  updateWelcomeKPIs();
  showToast(`Deleted ${id}.`);
}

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
}

document.addEventListener('DOMContentLoaded', initApp);
