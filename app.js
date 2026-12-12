const STORAGE_KEY = "lantad_projects_v1";
const AUTH_KEY = "lantad_auth_v1";

const STATE = {
  projects: [],
  isChecked: true,
  sort: "ratio-desc",
  cityFilter: "All",
  statusFilter: "All",
  selectedId: null,
  isLoggedIn: localStorage.getItem(AUTH_KEY) === "true",
  map: null,
  markersLayer: null,
};

// Formatters
const phpFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

const numFormatter = new Intl.NumberFormat("en-PH", {
  maximumFractionDigits: 2,
});

function formatPHP(val) {
  return Number.isFinite(val) ? phpFormatter.format(val) : "—";
}

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[m]));
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.add("hidden"), 2600);
}

// Normalize records from data/land_projects.json or Admin edits
function normalizeProject(raw, index) {
  const area = Number(raw.area_sqm ?? raw.area ?? raw.lot_area ?? 1000) || 1000;
  const marketRate =
    Number(
      raw.marketRate ??
        raw.market_rate_per_sqm ??
        raw.market_rate ??
        raw.benchmark_rate ??
        15000
    ) || 15000;
  const declared =
    Number(raw.declared ?? raw.declared_price ?? raw.price ?? raw.amount ?? area * marketRate) || 0;
  const lat = Number(raw.lat ?? raw.latitude ?? raw.coordinates?.lat ?? 14.5764);
  const lng = Number(raw.lng ?? raw.lon ?? raw.longitude ?? raw.coordinates?.lng ?? 121.0851);

  let sources = [];
  if (Array.isArray(raw.sources)) {
    sources = raw.sources;
  } else if (raw.source) {
    sources = [raw.source];
  }

  return {
    id: String(raw.id ?? `LNT-${String(index + 1).padStart(3, "0")}`),
    title: raw.title ?? raw.name ?? raw.project_name ?? `Land Project ${index + 1}`,
    city: raw.city ?? raw.municipality ?? "Pasig City",
    barangay: raw.barangay ?? raw.location ?? "Unspecified Barangay",
    lat: Number.isFinite(lat) ? lat : 14.5764,
    lng: Number.isFinite(lng) ? lng : 121.0851,
    area,
    marketRate,
    declared,
    sources,
  };
}

function evaluateProject(p) {
  const marketValue = p.area * p.marketRate;
  const minAcceptable = marketValue * 0.5;
  const maxAcceptable = marketValue * 2.0;
  const ratio = marketValue > 0 ? p.declared / marketValue : 1;
  const derivedRate = p.area > 0 ? p.declared / p.area : 0;
  const isNormal = p.declared >= minAcceptable && p.declared <= maxAcceptable;

  return {
    marketValue,
    minAcceptable,
    maxAcceptable,
    ratio,
    derivedRate,
    isNormal,
    status: !STATE.isChecked
      ? "Not Yet Checked"
      : isNormal
      ? "Within Market Range"
      : "Flagged for Review",
  };
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE.projects));
}

// =========================================================
// NAVIGATION & AUTH
// =========================================================
function showView(viewName) {
  if (viewName === "admin" && !STATE.isLoggedIn) {
    viewName = "login";
  }

  document.querySelectorAll(".view").forEach((el) => el.classList.remove("active"));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add("active");

  updateAuthButtons();

  if (viewName === "welcome") {
    updateWelcomeKPIs();
  } else if (viewName === "explorer") {
    initMap();
    setTimeout(() => {
      if (STATE.map) STATE.map.invalidateSize();
      renderExplorer(true);
    }, 60);
  } else if (viewName === "admin") {
    renderAdminTable();
  }
}

function openExplorerWithCity(city) {
  STATE.cityFilter = city;
  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.city === city);
  });
  showView("explorer");
}

function updateAuthButtons() {
  const navBtn = document.getElementById("nav-auth-btn");
  if (navBtn) {
    navBtn.textContent = STATE.isLoggedIn ? "Admin Repository" : "Staff Login";
  }
}

function handleAuthNav() {
  showView(STATE.isLoggedIn ? "admin" : "login");
}

function handleLogin(event) {
  event.preventDefault();
  const email = document.getElementById("login-email").value.trim().toLowerCase();
  const password = document.getElementById("login-password").value;
  const errBox = document.getElementById("login-error");

  if (email === "admin@lantad.ph" && password === "lantad2026") {
    STATE.isLoggedIn = true;
    localStorage.setItem(AUTH_KEY, "true");
    errBox.classList.add("hidden");
    showToast("Signed in as Lantad Staff");
    showView("admin");
  } else {
    errBox.classList.remove("hidden");
  }
}

function logout() {
  STATE.isLoggedIn = false;
  localStorage.removeItem(AUTH_KEY);
  showToast("Logged out");
  showView("welcome");
}

// =========================================================
// WELCOME KPIS & PRICE CHECK
// =========================================================
function updateWelcomeKPIs() {
  const total = STATE.projects.length;
  let normalCount = 0;
  let flaggedCount = 0;
  let totalDeclared = 0;

  STATE.projects.forEach((p) => {
    const evalRes = evaluateProject(p);
    totalDeclared += p.declared;
    if (evalRes.isNormal) normalCount++;
    else flaggedCount++;
  });

  document.getElementById("kpi-total").textContent = total;
  document.getElementById("kpi-normal").textContent = normalCount;
  document.getElementById("kpi-flagged").textContent = flaggedCount;
  document.getElementById("kpi-value").textContent = formatPHP(totalDeclared);
}

function runPriceCheck(notify = false) {
  STATE.isChecked = true;
  const pill = document.getElementById("check-status-pill");
  if (pill) {
    pill.textContent = "Checked (0.5× – 2.0×)";
    pill.classList.add("checked");
  }

  updateWelcomeKPIs();
  renderExplorer(false);
  renderAdminTable();

  if (STATE.selectedId) {
    const current = STATE.projects.find((p) => p.id === STATE.selectedId);
    if (current) openDrawer(current);
  }

  if (notify) {
    const flagged = STATE.projects.filter((p) => !evaluateProject(p).isNormal).length;
    showToast(`Price check complete: ${flagged} project(s) flagged for review.`);
  }
}

// =========================================================
// MAP EXPLORER & DRAWER (100% Free OpenStreetMap — No API Key)
// =========================================================
function initMap() {
  if (STATE.map) return;

  STATE.map = L.map("map", {
    center: [14.605, 121.085],
    zoom: 12,
  });

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(STATE.map);

  STATE.markersLayer = L.layerGroup().addTo(STATE.map);
}

function setCityFilter(city) {
  STATE.cityFilter = city;
  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.city === city);
  });
  renderExplorer(true);
}

function setStatusFilter(status) {
  STATE.statusFilter = status;
  if (status !== "All" && !STATE.isChecked) {
    STATE.isChecked = true;
    const pill = document.getElementById("check-status-pill");
    if (pill) {
      pill.textContent = "Checked (0.5× – 2.0×)";
      pill.classList.add("checked");
    }
  }
  document.querySelectorAll(".status-pills .pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.status === status);
  });
  renderExplorer(false);
}

function getFilteredProjects() {
  const query = (document.getElementById("search-input")?.value || "").trim().toLowerCase();

  const list = STATE.projects.filter((p) => {
    if (STATE.cityFilter !== "All" && p.city !== STATE.cityFilter) return false;

    const evalRes = evaluateProject(p);
    if (STATE.statusFilter !== "All" && evalRes.status !== STATE.statusFilter) return false;

    if (query) {
      const hay = `${p.id} ${p.title} ${p.city} ${p.barangay}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
  const r = (p) => evaluateProject(p).ratio;
  const sorts = {
    "ratio-desc": (a, b) => r(b) - r(a),
    "ratio-asc": (a, b) => r(a) - r(b),
    "declared-desc": (a, b) => b.declared - a.declared,
    title: (a, b) => a.title.localeCompare(b.title),
  };
  return list.sort(sorts[STATE.sort] || sorts["ratio-desc"]);
}

function setSort(v) { STATE.sort = v; renderExplorer(false); }

function resetFilters() {
  const s = document.getElementById("search-input"); if (s) s.value = "";
  STATE.statusFilter = "All"; STATE.cityFilter = "All";
  document.querySelectorAll(".status-pills .pill").forEach((b) => b.classList.toggle("active", b.dataset.status === "All"));
  document.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.city === "All"));
  renderExplorer(true);
}

function renderExplorer(fitBounds = false) {
  const listEl = document.getElementById("project-list");
  const countEl = document.getElementById("sidebar-count");
  if (!listEl || !countEl) return;

  const filtered = getFilteredProjects();
  countEl.textContent = `SHOWING ${filtered.length} LAND PROJECT${filtered.length === 1 ? "" : "S"}`;

  listEl.innerHTML = "";
  if (STATE.markersLayer) STATE.markersLayer.clearLayers();

  if (!filtered.length) {
    listEl.innerHTML = `<div class="empty-state"><strong>No matching projects</strong>Try a different search or clear your filters.<br><button type="button" class="btn btn-outline btn-sm" onclick="resetFilters()">Clear filters</button></div>`;
    return;
  }

  const bounds = [];

  filtered.forEach((p) => {
    const evalRes = evaluateProject(p);
    const badgeClass = !STATE.isChecked
      ? "tag-neutral"
      : evalRes.isNormal
      ? "tag-green"
      : "tag-red";

    const card = document.createElement("button");
    card.type = "button";
    card.className = `project-card ${STATE.selectedId === p.id ? "active" : ""}`;
    card.dataset.state = evalRes.isNormal ? "ok" : "flag";
    card.setAttribute("aria-pressed", String(STATE.selectedId === p.id));
    card.innerHTML = `
      <div class="card-top">
        <span class="mono" style="font-size:11px;opacity:0.7;">${escapeHtml(p.id)}</span>
        <span class="tag ${badgeClass}">${escapeHtml(evalRes.status)}</span>
      </div>
      <h3 style="font-size:14px;margin:4px 0;">${escapeHtml(p.title)}</h3>
      <div style="font-size:12px;opacity:0.8;">${escapeHtml(p.barangay)}, ${escapeHtml(p.city)}</div>
      <span class="ratio mono ${evalRes.isNormal ? "text-green" : "text-red"}">${evalRes.ratio.toFixed(2)}×</span>
      <div class="mono" style="font-size:13px;font-weight:600;margin-top:6px;">${formatPHP(p.declared)}</div>
    `;
    card.addEventListener("click", () => openDrawer(p));
    listEl.appendChild(card);

    if (STATE.map && STATE.markersLayer) {
      const color = !STATE.isChecked ? "#6BAED6" : evalRes.isNormal ? "#059669" : "#DC2626";
      const marker = L.circleMarker([p.lat, p.lng], {
        radius: STATE.selectedId === p.id ? 11 : 8,
        fillColor: color,
        color: "#FFFFFF",
        weight: 2.5,
        opacity: 1,
        fillOpacity: 0.92,
      }).addTo(STATE.markersLayer);

      marker.bindTooltip(`${p.title} (${formatPHP(p.declared)})`, { direction: "top" });
      marker.on("click", () => openDrawer(p));
      bounds.push([p.lat, p.lng]);
    }
  });

  if (fitBounds && STATE.map && bounds.length) {
    STATE.map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
  }
}

function openDrawer(project) {
  STATE.selectedId = project.id;
  const evalRes = evaluateProject(project);

  document.getElementById("drawer-city").textContent = project.city;
  document.getElementById("drawer-title").textContent = project.title;

  const alertEl = document.getElementById("drawer-alert");
  if (!STATE.isChecked) {
    alertEl.className = "alert-box";
    alertEl.innerHTML = `<strong>Pending Check:</strong> Click <em>Run Price Check</em> to compare against local benchmarks.`;
  } else if (evalRes.isNormal) {
    alertEl.className = "alert-box alert-green";
    alertEl.innerHTML = `<strong>Within Market Range:</strong> Declared price is ${evalRes.ratio.toFixed(2)}× of estimated market value (inside 0.5× – 2.0×).`;
  } else {
    alertEl.className = "alert-box alert-red";
    alertEl.innerHTML = `<strong>Flagged for Review:</strong> Declared price is ${evalRes.ratio.toFixed(2)}× of estimated market value (outside 0.5× – 2.0× range).`;
  }

  document.getElementById("drawer-variance").textContent = `${evalRes.ratio.toFixed(2)}× benchmark`;
  document.getElementById("drawer-range-text").textContent = `${formatPHP(evalRes.minAcceptable)} – ${formatPHP(evalRes.maxAcceptable)}`;
  document.getElementById("drawer-declared-text").textContent = formatPHP(project.declared);

  const maxScale = Math.max(evalRes.maxAcceptable, project.declared, 1);
  document.getElementById("bar-market").style.width = `${Math.min(100, (evalRes.maxAcceptable / maxScale) * 100)}%`;

  const barDeclared = document.getElementById("bar-declared");
  barDeclared.style.width = `${Math.min(100, (project.declared / maxScale) * 100)}%`;
  barDeclared.className = `bar-fill ${evalRes.isNormal ? "bar-green" : "bar-red"}`;

  document.getElementById("detail-barangay").textContent = project.barangay;
  document.getElementById("detail-area").textContent = `${numFormatter.format(project.area)} sq m`;
  document.getElementById("detail-market-rate").textContent = `${formatPHP(project.marketRate)} / sq m`;
  document.getElementById("detail-market-val").textContent = formatPHP(evalRes.marketValue);
  document.getElementById("detail-range").textContent = `${formatPHP(evalRes.minAcceptable)} – ${formatPHP(evalRes.maxAcceptable)}`;
  document.getElementById("detail-declared").textContent = formatPHP(project.declared);
  document.getElementById("detail-derived-rate").textContent = `${formatPHP(evalRes.derivedRate)} / sq m`;
  document.getElementById("detail-coords").textContent = `${project.lat.toFixed(5)}, ${project.lng.toFixed(5)}`;

  const sourcesEl = document.getElementById("detail-sources");
  if (project.sources.length) {
    sourcesEl.innerHTML = project.sources
      .filter((u) => /^https?:\/\//i.test(u))
      .map((url) => `<li><a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(url)}</a></li>`)
      .join("");
  } else {
    sourcesEl.innerHTML = `<li>Public Procurement / Land Registry Record (${escapeHtml(project.id)})</li>`;
  }

  document.getElementById("inspection-drawer").classList.remove("hidden");

  if (STATE.map) {
    STATE.map.flyTo([project.lat, project.lng], Math.max(STATE.map.getZoom(), 14), { duration: 0.6 });
  }
  renderExplorer(false);
}

function closeDrawer() {
  STATE.selectedId = null;
  document.getElementById("inspection-drawer").classList.add("hidden");
  renderExplorer(false);
}

// =========================================================
// ADMIN JSON REPOSITORY & MODAL
// =========================================================
function renderAdminTable() {
  const tbody = document.getElementById("admin-table-body");
  if (!tbody) return;

  tbody.innerHTML = STATE.projects
    .map((p) => {
      const evalRes = evaluateProject(p);
      const flagClass = evalRes.isNormal ? "tag-green" : "tag-red";
      const flagLabel = evalRes.isNormal ? "Within Market Range" : "Flagged for Review";

      return `
        <tr>
          <td class="mono">${escapeHtml(p.id)}</td>
          <td><strong>${escapeHtml(p.title)}</strong><br><small style="color:#1E4E79;">${escapeHtml(p.barangay)}</small></td>
          <td>${escapeHtml(p.city)}</td>
          <td class="num mono">${numFormatter.format(p.area)}</td>
          <td class="num mono">${formatPHP(evalRes.marketValue)}</td>
          <td class="num mono">${formatPHP(p.declared)}</td>
          <td><span class="tag ${flagClass}">${flagLabel} (${evalRes.ratio.toFixed(2)}×)</span></td>
          <td>
            <button class="btn btn-outline btn-sm" data-id="${escapeHtml(p.id)}" onclick="openProjectModal(this.dataset.id)">Edit</button>
            <button class="btn btn-danger btn-sm" data-id="${escapeHtml(p.id)}" onclick="deleteProject(this.dataset.id)">Delete</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function openProjectModal(id = null) {
  const modal = document.getElementById("project-modal");
  const titleEl = document.getElementById("modal-title");
  document.getElementById("project-form").reset();

  if (id) {
    const p = STATE.projects.find((item) => item.id === id);
    if (!p) return;
    titleEl.textContent = "Edit Land Project";
    document.getElementById("form-id").value = p.id;
    document.getElementById("form-title").value = p.title;
    document.getElementById("form-city").value = p.city;
    document.getElementById("form-barangay").value = p.barangay;
    document.getElementById("form-lat").value = p.lat;
    document.getElementById("form-lng").value = p.lng;
    document.getElementById("form-area").value = p.area;
    document.getElementById("form-market-rate").value = p.marketRate;
    document.getElementById("form-declared").value = p.declared;
    document.getElementById("form-source").value = p.sources[0] || "";
    updateLiveFlagPreview();
  } else {
    titleEl.textContent = "Add Land Project";
    document.getElementById("form-id").value = "";
    document.getElementById("live-flag-preview").textContent =
      "Enter area, market rate, and declared price to preview the automated flag.";
  }

  modal.classList.remove("hidden");
}

function closeProjectModal() {
  document.getElementById("project-modal").classList.add("hidden");
}

function updateLiveFlagPreview() {
  const area = Number(document.getElementById("form-area").value);
  const rate = Number(document.getElementById("form-market-rate").value);
  const declared = Number(document.getElementById("form-declared").value);
  const preview = document.getElementById("live-flag-preview");

  if (area > 0 && rate > 0 && declared > 0) {
    const marketVal = area * rate;
    const ratio = declared / marketVal;
    const ok = declared >= marketVal * 0.5 && declared <= marketVal * 2.0;
    preview.innerHTML = `Market Value: <strong>${formatPHP(marketVal)}</strong> (${ratio.toFixed(2)}×) &rarr; <strong>${
      ok ? "Within Market Range" : "Flagged for Review"
    }</strong>`;
  }
}

function saveProjectForm(event) {
  event.preventDefault();
  const existingId = document.getElementById("form-id").value;
  const sourceVal = document.getElementById("form-source").value.trim();

  const record = {
    id: existingId || `LNT-${Date.now().toString(36).toUpperCase()}`,
    title: document.getElementById("form-title").value.trim(),
    city: document.getElementById("form-city").value,
    barangay: document.getElementById("form-barangay").value.trim(),
    lat: Number(document.getElementById("form-lat").value),
    lng: Number(document.getElementById("form-lng").value),
    area: Number(document.getElementById("form-area").value),
    marketRate: Number(document.getElementById("form-market-rate").value),
    declared: Number(document.getElementById("form-declared").value),
    sources: sourceVal ? [sourceVal] : [],
  };

  if (existingId) {
    const idx = STATE.projects.findIndex((p) => p.id === existingId);
    if (idx !== -1) STATE.projects[idx] = record;
    showToast("Record updated");
  } else {
    STATE.projects.push(record);
    showToast("New land project added");
  }

  saveToStorage();
  closeProjectModal();
  updateWelcomeKPIs();
  renderAdminTable();
  renderExplorer(false);
}

function deleteProject(id) {
  if (!confirm("Delete this record? This cannot be undone.")) return;
  STATE.projects = STATE.projects.filter((p) => p.id !== id);
  saveToStorage();
  updateWelcomeKPIs();
  renderAdminTable();
  renderExplorer(false);
  showToast("Record deleted");
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(STATE.projects, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "land_projects.json";
  a.click();
  URL.revokeObjectURL(url);
  showToast("Exported land_projects.json");
}

function importJSON(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      const list = Array.isArray(parsed) ? parsed : parsed.projects || parsed.data || [];
      if (!list.length) throw new Error("No records found");
      STATE.projects = list.map(normalizeProject);
      saveToStorage();
      updateWelcomeKPIs();
      renderAdminTable();
      renderExplorer(true);
      showToast(`Imported ${STATE.projects.length} record(s)`);
    } catch {
      showToast("Invalid JSON file");
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

async function resetToBaseData() {
  localStorage.removeItem(STORAGE_KEY);
  await loadBaseData();
  updateWelcomeKPIs();
  renderAdminTable();
  renderExplorer(true);
  showToast("Reset to base data/land_projects.json");
}

// =========================================================
// INITIALIZATION
// =========================================================
async function loadBaseData() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length) {
        STATE.projects = parsed.map(normalizeProject);
        return;
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  try {
    const res = await fetch("./data/land_projects.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const raw = await res.json();
    const list = Array.isArray(raw) ? raw : raw.projects || raw.data || [];
    STATE.projects = list.map(normalizeProject);
  } catch (err) {
    console.error("Could not load data/land_projects.json:", err);
    STATE.projects = [];
    showToast("Could not load data/land_projects.json");
  }
}

async function init() {
  await loadBaseData();
  updateAuthButtons();
  updateWelcomeKPIs();
}

// =========================================================
// UX HELPERS: share link, CSV export, keyboard, deep link
// =========================================================
function copyProjectLink() {
  if (!STATE.selectedId) return;
  const url = `${location.origin}${location.pathname}#project-${encodeURIComponent(STATE.selectedId)}`;
  (navigator.clipboard?.writeText(url) || Promise.reject())
    .then(() => showToast("Link copied"))
    .catch(() => showToast(url));
}

function exportCSV() {
  const rows = [["ID","Title","City","Barangay","Area sqm","Market rate/sqm","Declared price","Ratio","Status"]];
  getFilteredProjects().forEach((p) => {
    const e = evaluateProject(p);
    rows.push([p.id, p.title, p.city, p.barangay, p.area, p.marketRate, p.declared, e.ratio.toFixed(2), e.status]);
  });
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
  a.download = "lantad_projects.csv";
  a.click();
  URL.revokeObjectURL(a.href);
  showToast(`Exported ${rows.length - 1} project(s)`);
}

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const modal = document.getElementById("project-modal");
  if (modal && !modal.classList.contains("hidden")) return closeProjectModal();
  if (STATE.selectedId) closeDrawer();
});

document.querySelectorAll('.brand[role="button"]').forEach((el) =>
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.click(); }
  })
);

function openFromHash() {
  const m = location.hash.match(/^#project-(.+)$/);
  if (!m) return;
  const p = STATE.projects.find((x) => x.id === decodeURIComponent(m[1]));
  if (p) { showView("explorer"); setTimeout(() => openDrawer(p), 120); }
}

init().then(openFromHash);
