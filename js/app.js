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
  markerById: {},
  cardById: {},
};

// Formatters
const phpFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

const compactPhpFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  notation: "compact",
  maximumFractionDigits: 2,
});

const numFormatter = new Intl.NumberFormat("en-PH", {
  maximumFractionDigits: 2,
});

function formatPHP(val) {
  return Number.isFinite(val) ? phpFormatter.format(val) : "—";
}

function formatCompactPHP(val) {
  return Number.isFinite(val) ? compactPhpFormatter.format(val) : "—";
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
    image: typeof raw.image === "string" ? raw.image.trim() : "",
    sources,
  };
}

function getProjectImage(p) {
  const fallback =
    p.city === "Quezon City"
      ? "./Quezon-Memorial-Circle-1.jpg"
      : "./Pasig City Photo.jpg";
  return {
    src: p.image || fallback,
    fallback,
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
    updateWelcomeKPIs(false);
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

function openExplorerWithStatus(status) {
  STATE.cityFilter = "All";
  STATE.statusFilter = status;
  if (status !== "All" && !STATE.isChecked) {
    STATE.isChecked = true;
    const pill = document.getElementById("check-status-pill");
    if (pill) {
      pill.textContent = "Checked (0.5× – 2.0×)";
      pill.classList.add("checked");
    }
  }
  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.city === "All");
  });
  document.querySelectorAll(".status-pills .pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.status === status);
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
// WELCOME KPIS (WITH SMOOTH COUNT-UP) & PRICE CHECK
// =========================================================
function animateMetricValue(el, target, formatter, duration = 650) {
  if (!el) return;
  const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced || target === 0) {
    el.textContent = formatter(target);
    return;
  }

  const start = performance.now();
  function step(now) {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(target * eased);
    el.textContent = formatter(current);
    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      el.textContent = formatter(target);
    }
  }
  requestAnimationFrame(step);
}

function updateWelcomeKPIs(animate = false) {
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

  const elTotal = document.getElementById("kpi-total");
  const elNormal = document.getElementById("kpi-normal");
  const elFlagged = document.getElementById("kpi-flagged");
  const elValue = document.getElementById("kpi-value");

  if (animate) {
    animateMetricValue(elTotal, total, (n) => String(n), 500);
    animateMetricValue(elNormal, normalCount, (n) => String(n), 550);
    animateMetricValue(elFlagged, flaggedCount, (n) => String(n), 550);
    animateMetricValue(elValue, totalDeclared, formatPHP, 750);
  } else {
    if (elTotal) elTotal.textContent = total;
    if (elNormal) elNormal.textContent = normalCount;
    if (elFlagged) elFlagged.textContent = flaggedCount;
    if (elValue) elValue.textContent = formatPHP(totalDeclared);
  }
}

function runPriceCheck(notify = false) {
  STATE.isChecked = true;
  const pill = document.getElementById("check-status-pill");
  if (pill) {
    pill.textContent = "Checked (0.5× – 2.0×)";
    pill.classList.add("checked");
  }

  updateWelcomeKPIs(false);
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
// PUBLIC INTERACTIVE PRICE CHECKER SIMULATOR
// =========================================================
const SIM_PRESETS = {
  normal: { area: 822, rate: 14000, declared: 11508000 },
  overpriced: { area: 1200, rate: 15000, declared: 57600000 },
  undervalued: { area: 2400, rate: 16000, declared: 11520000 },
};

function applySimulatorPreset(presetKey) {
  const preset = SIM_PRESETS[presetKey];
  if (!preset) return;

  document.querySelectorAll(".sim-preset-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.preset === presetKey);
  });

  const areaEl = document.getElementById("sim-area");
  const areaRange = document.getElementById("sim-area-range");
  const rateEl = document.getElementById("sim-rate");
  const rateRange = document.getElementById("sim-rate-range");
  const declEl = document.getElementById("sim-declared");
  const declRange = document.getElementById("sim-declared-range");

  if (!areaEl) return;
  areaEl.value = preset.area;
  areaRange.value = Math.min(15000, preset.area);
  rateEl.value = preset.rate;
  rateRange.value = Math.min(50000, preset.rate);
  declEl.value = preset.declared;
  declRange.value = Math.min(200000000, preset.declared);

  updatePriceSimulator("preset");
}

function updatePriceSimulator(source = "input") {
  const areaEl = document.getElementById("sim-area");
  const areaRange = document.getElementById("sim-area-range");
  const rateEl = document.getElementById("sim-rate");
  const rateRange = document.getElementById("sim-rate-range");
  const declEl = document.getElementById("sim-declared");
  const declRange = document.getElementById("sim-declared-range");
  if (!areaEl || !rateEl || !declEl) return;

  if (source !== "preset") {
    document.querySelectorAll(".sim-preset-btn").forEach((b) => b.classList.remove("active"));
  }

  let area = source === "range" ? Number(areaRange.value) : Number(areaEl.value);
  let rate = source === "range" ? Number(rateRange.value) : Number(rateEl.value);
  let declared = source === "range" ? Number(declRange.value) : Number(declEl.value);

  area = Math.max(1, Number.isFinite(area) ? area : 1);
  rate = Math.max(1, Number.isFinite(rate) ? rate : 1);
  declared = Math.max(0, Number.isFinite(declared) ? declared : 0);

  if (source === "range") {
    areaEl.value = area;
    rateEl.value = rate;
    declEl.value = declared;
  } else if (source === "input") {
    areaRange.value = Math.min(15000, Math.max(100, area));
    rateRange.value = Math.min(50000, Math.max(5000, rate));
    declRange.value = Math.min(200000000, Math.max(1000000, declared));
  }

  const marketVal = area * rate;
  const minOk = marketVal * 0.5;
  const maxOk = marketVal * 2.0;
  const ratio = marketVal > 0 ? declared / marketVal : 0;
  const derivedRate = area > 0 ? declared / area : 0;
  const isNormal = declared >= minOk && declared <= maxOk;
  const variancePct = marketVal > 0 ? ((declared - marketVal) / marketVal) * 100 : 0;

  const badge = document.getElementById("sim-status-badge");
  const ratioPill = document.getElementById("sim-ratio-badge");
  const summaryEl = document.getElementById("sim-summary-text");
  const barMarket = document.getElementById("sim-bar-market");
  const barDeclared = document.getElementById("sim-bar-declared");

  badge.className = `tag ${isNormal ? "tag-green" : "tag-red"}`;
  badge.textContent = isNormal ? "Within Market Range" : "Flagged for Review";
  ratioPill.textContent = `${ratio.toFixed(2)}× benchmark`;

  if (isNormal) {
    summaryEl.textContent =
      "Declared price falls within the 0.5× – 2.0× neighborhood benchmark band and passes automated screening.";
  } else if (declared > maxOk) {
    summaryEl.textContent =
      "Flagged: Declared price exceeds 2.0× of estimated local market value and warrants procurement audit.";
  } else {
    summaryEl.textContent =
      "Flagged: Declared price is below 0.5× of estimated local market value and warrants valuation verification.";
  }

  const maxScale = Math.max(maxOk, declared, 1);
  barMarket.style.width = `${Math.min(100, (maxOk / maxScale) * 100)}%`;
  barDeclared.style.width = `${Math.min(100, (declared / maxScale) * 100)}%`;
  barDeclared.className = `bar-fill ${isNormal ? "bar-green" : "bar-red"}`;

  document.getElementById("sim-max-text").textContent = formatPHP(maxOk);
  document.getElementById("sim-declared-text").textContent = formatPHP(declared);
  document.getElementById("sim-market-val").textContent = formatPHP(marketVal);
  document.getElementById("sim-range-val").textContent = `${formatCompactPHP(minOk)} – ${formatCompactPHP(maxOk)}`;
  document.getElementById("sim-derived-rate").textContent = `${formatPHP(derivedRate)} / sq m`;
  document.getElementById("sim-variance-pct").textContent = `${variancePct >= 0 ? "+" : ""}${variancePct.toFixed(0)}%`;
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

function focusMapArea(area) {
  if (!STATE.map) return;
  if (area === "Quezon City") {
    STATE.map.flyTo([14.676, 121.068], 13, { duration: 0.6 });
  } else if (area === "Pasig City") {
    STATE.map.flyTo([14.565, 121.082], 13, { duration: 0.6 });
  } else {
    const filtered = getFilteredProjects();
    if (filtered.length) {
      const bounds = filtered.map((p) => [p.lat, p.lng]);
      STATE.map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    } else {
      STATE.map.flyTo([14.605, 121.085], 12, { duration: 0.6 });
    }
  }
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

function setSort(v) {
  STATE.sort = v;
  renderExplorer(false);
}

function resetFilters() {
  const s = document.getElementById("search-input");
  if (s) s.value = "";
  STATE.statusFilter = "All";
  STATE.cityFilter = "All";
  document.querySelectorAll(".status-pills .pill").forEach((b) =>
    b.classList.toggle("active", b.dataset.status === "All")
  );
  document.querySelectorAll(".seg-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.city === "All")
  );
  renderExplorer(true);
}

// Two-way hover sync between sidebar cards and Leaflet pins
function highlightProjectPair(projectId, isHovered) {
  const card = STATE.cardById[projectId];
  const marker = STATE.markerById[projectId];
  const isSelected = STATE.selectedId === projectId;

  if (card) {
    card.classList.toggle("is-hovered", isHovered);
  }
  if (marker) {
    marker.setRadius(isHovered ? 13 : isSelected ? 11 : 8);
    marker.setStyle({
      weight: isHovered ? 4 : 2.5,
      color: isHovered ? "#FDE047" : "#FFFFFF",
    });
    if (isHovered) {
      marker.bringToFront();
      marker.openTooltip();
    } else if (!isSelected) {
      marker.closeTooltip();
    }
  }
}

function renderExplorer(fitBounds = false) {
  const listEl = document.getElementById("project-list");
  const countEl = document.getElementById("sidebar-count");
  if (!listEl || !countEl) return;

  const filtered = getFilteredProjects();
  countEl.textContent = `SHOWING ${filtered.length} LAND PROJECT${filtered.length === 1 ? "" : "S"}`;

  listEl.innerHTML = "";
  STATE.markerById = {};
  STATE.cardById = {};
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
    card.addEventListener("mouseenter", () => highlightProjectPair(p.id, true));
    card.addEventListener("mouseleave", () => highlightProjectPair(p.id, false));
    listEl.appendChild(card);
    STATE.cardById[p.id] = card;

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

      const img = getProjectImage(p);
      const tooltipHtml = `
        <div style="width:230px;white-space:normal;font-family:Inter,sans-serif;color:#081F5C;">
          <img
            src="${escapeHtml(img.src)}"
            alt="${escapeHtml(p.barangay)}"
            onerror="this.onerror=null;this.src='${img.fallback}';"
            style="width:100%;height:112px;object-fit:cover;border-radius:7px;display:block;margin-bottom:8px;"
          />
          <div style="font-weight:700;font-size:13px;line-height:1.3;margin-bottom:3px;">
            ${escapeHtml(p.title)}
          </div>
          <div style="font-size:11.5px;color:#3A528C;margin-bottom:4px;">
            ${escapeHtml(p.barangay)}, ${escapeHtml(p.city)}
          </div>
          <div style="font-family:'JetBrains Mono',monospace;font-weight:700;font-size:12.5px;color:#08519C;">
            ${formatPHP(p.declared)}
          </div>
        </div>
      `;

      marker.bindTooltip(tooltipHtml, {
        direction: "top",
        offset: [0, -8],
        opacity: 1,
      });
      marker.on("mouseover", () => {
        highlightProjectPair(p.id, true);
        card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
      marker.on("mouseout", () => highlightProjectPair(p.id, false));
      marker.on("click", () => openDrawer(p));

      STATE.markerById[p.id] = marker;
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

  // Populate site photo banner (accessible on both mobile tap and desktop click)
  const photoEl = document.getElementById("drawer-photo");
  const captionEl = document.getElementById("drawer-photo-caption");
  if (photoEl && captionEl) {
    const img = getProjectImage(project);
    photoEl.onerror = () => {
      photoEl.onerror = null;
      photoEl.src = img.fallback;
    };
    photoEl.src = img.src;
    photoEl.alt = `${project.barangay}, ${project.city} site preview`;
    captionEl.textContent = `Brgy. ${project.barangay}, ${project.city} — Site Location Context`;
  }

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
// ADMIN JSON REPOSITORY & MODAL (WITH BARANGAY AUTO-FILL)
// =========================================================
const ADMIN_BARANGAY_PRESETS = {
  "psg-san-nicolas": { city: "Pasig City", barangay: "San Nicolas", lat: 14.5592, lng: 121.0806, marketRate: 14000 },
  "psg-kapitolyo": { city: "Pasig City", barangay: "Kapitolyo", lat: 14.5724, lng: 121.0598, marketRate: 18000 },
  "psg-kalawaan": { city: "Pasig City", barangay: "Kalawaan", lat: 14.5518, lng: 121.0884, marketRate: 12000 },
  "psg-pinagbuhatan": { city: "Pasig City", barangay: "Pinagbuhatan", lat: 14.5546, lng: 121.0972, marketRate: 16000 },
  "qc-bagong-silangan": { city: "Quezon City", barangay: "Bagong Silangan", lat: 14.7042, lng: 121.1125, marketRate: 15000 },
  "qc-commonwealth": { city: "Quezon City", barangay: "Commonwealth", lat: 14.6968, lng: 121.0844, marketRate: 22000 },
};

function applyAdminBarangayPreset(key) {
  const preset = ADMIN_BARANGAY_PRESETS[key];
  if (!preset) return;
  document.getElementById("form-city").value = preset.city;
  document.getElementById("form-barangay").value = preset.barangay;
  document.getElementById("form-lat").value = preset.lat;
  document.getElementById("form-lng").value = preset.lng;
  document.getElementById("form-market-rate").value = preset.marketRate;
  updateLiveFlagPreview();
}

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
  const presetSelect = document.getElementById("form-preset");
  if (presetSelect) presetSelect.value = "";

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
    document.getElementById("form-image").value = p.image || "";
    document.getElementById("form-source").value = p.sources[0] || "";
    updateLiveFlagPreview();
  } else {
    titleEl.textContent = "Add Land Project";
    document.getElementById("form-id").value = "";
    document.getElementById("form-image").value = "";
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
  const imageVal = document.getElementById("form-image").value.trim();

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
    image: imageVal,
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
  updateWelcomeKPIs(false);
  renderAdminTable();
  renderExplorer(false);
}

function deleteProject(id) {
  if (!confirm("Delete this record? This cannot be undone.")) return;
  STATE.projects = STATE.projects.filter((p) => p.id !== id);
  saveToStorage();
  updateWelcomeKPIs(false);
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
      updateWelcomeKPIs(false);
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
  updateWelcomeKPIs(false);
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
  updateWelcomeKPIs(true);
  applySimulatorPreset("normal");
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

// =========================================================
// TEAM MEMBER PROFILE & CONTRIBUTIONS LIGHTBOX
// =========================================================
const TEAM_MEMBERS = [
  {
    key: "denzel",
    name: "Denzel Balbin",
    role: "Project Manager | UI/UX",
    badge: "TEAM LEAD",
    initials: "DB",
    photo: "./team-denzel.jpg",
    summary:
      "Leads product direction, interface architecture, and end-to-end visual design for the Lantad Land Purchase Price Checker.",
    contributions: [
      "Directed overall project roadmap, task delegation, and milestone reviews across the 7-member team.",
      "Designed the 5-color monochromatic civic palette, frosted-glass hero layout, and responsive typography system.",
      "Architected the interactive Public Price Benchmark Simulator and slide-over parcel inspection drawer.",
    ],
  },
  {
    key: "jomari",
    name: "Jomari Academia",
    role: "Map Integration",
    badge: "CORE TEAM",
    initials: "JA",
    photo: "./team-jomari.jpg",
    summary:
      "Engineered the interactive geospatial map canvas and pin synchronization for Quezon City and Pasig City land records.",
    contributions: [
      "Integrated Leaflet.js with OpenStreetMap layers for zero-key geospatial parcel visualization.",
      "Built color-coded benchmark markers, automatic bounding-box framing, and quick QC/Pasig camera controls.",
      "Connected sidebar project cards with two-way map pin highlighting and rich site-photo hover tooltips.",
    ],
  },
  {
    key: "tristan",
    name: "Tristan Aragon",
    role: "Member",
    badge: "CORE TEAM",
    initials: "TA",
    photo: "./team-tristan.jpg",
    summary:
      "Supported frontend component styling, cross-device layout verification, and prototype usability checks.",
    contributions: [
      "Tested responsive grid behavior across desktop, tablet, and mobile viewports.",
      "Assisted in reviewing navigation flows between the Landing Page, About Us view, and Map Explorer.",
      "Contributed feedback during team design iterations to keep civic metrics clear for first-time visitors.",
    ],
  },
  {
    key: "dimart",
    name: "Dimart Cebuano",
    role: "Backend Developer",
    badge: "CORE TEAM",
    initials: "DC",
    photo: "./team-dimart.jpg",
    summary:
      "Developed the data normalization pipeline, automated benchmark calculation engine, and Admin JSON repository.",
    contributions: [
      "Implemented the automated 0.5× – 2.0× market-value threshold check and per-square-meter variance math.",
      "Built full CRUD management, browser storage persistence, and JSON/CSV import-export utilities for staff.",
      "Engineered multi-criteria search, status filtering, sorting, and direct shareable project deep links.",
    ],
  },
  {
    key: "zhereline",
    name: "Zhereline Manalo",
    role: "Documentation & Quality Assurance",
    badge: "CORE TEAM",
    initials: "ZM",
    photo: "./team-zhereline.jpg",
    summary:
      "Led project documentation, transparency disclosures, and end-to-end quality assurance across all prototype screens.",
    contributions: [
      "Authored project documentation, methodology explanations, and public audit disclaimers.",
      "Executed QA test cases on benchmark flagging thresholds, login validation, and admin form inputs.",
      "Verified WCAG AA color contrast, keyboard focus rings, and screen-reader labels across views.",
    ],
  },
  {
    key: "brayden",
    name: "Brayden Naral",
    role: "Data Gatherer",
    badge: "CORE TEAM",
    initials: "BN",
    photo: "./team-brayden.jpg",
    summary:
      "Compiled and structured public land-acquisition ordinances, parcel measurements, and benchmark rates.",
    contributions: [
      "Gathered municipal ordinance records, lot areas, and declared contract amounts for Pasig City and Quezon City.",
      "Researched neighborhood zonal/market rates per square meter and verified barangay GPS coordinates.",
      "Curated site reference photos and official government full-disclosure portal links.",
    ],
  },
  {
    key: "gian",
    name: "Gian Parilla",
    role: "Member",
    badge: "CORE TEAM",
    initials: "GP",
    photo: "./team-gian.jpg",
    summary:
      "Assisted with municipal procurement research, barangay location verification, and prototype review.",
    contributions: [
      "Supported data cross-checking for barangay names, parcel descriptions, and reference sources.",
      "Participated in end-to-end prototype walkthroughs to verify map pin accuracy and card details.",
      "Assisted with presentation preparation and final deployment readiness checks.",
    ],
  },
];

let activeTeamIndex = 0;

function openTeamModal(memberKey) {
  const idx = TEAM_MEMBERS.findIndex((m) => m.key === memberKey);
  if (idx === -1) return;
  activeTeamIndex = idx;
  renderTeamModal();
  const modal = document.getElementById("team-modal");
  if (modal) modal.classList.remove("hidden");
}

function closeTeamModal() {
  const modal = document.getElementById("team-modal");
  if (modal) modal.classList.add("hidden");
}

function stepTeamModal(delta) {
  activeTeamIndex = (activeTeamIndex + delta + TEAM_MEMBERS.length) % TEAM_MEMBERS.length;
  renderTeamModal();
}

function renderTeamModal() {
  const member = TEAM_MEMBERS[activeTeamIndex];
  if (!member) return;

  const imgEl = document.getElementById("team-modal-img");
  const fallbackEl = document.getElementById("team-modal-fallback");
  const tagEl = document.getElementById("team-modal-tag");
  const counterEl = document.getElementById("team-modal-counter");
  const nameEl = document.getElementById("team-modal-name");
  const roleEl = document.getElementById("team-modal-role");
  const summaryEl = document.getElementById("team-modal-summary");
  const listEl = document.getElementById("team-modal-contributions");

  if (fallbackEl) fallbackEl.textContent = member.initials;
  if (imgEl) {
    imgEl.style.display = "block";
    imgEl.onerror = () => {
      imgEl.style.display = "none";
    };
    imgEl.src = member.photo;
    imgEl.alt = `${member.name} full portrait`;
  }

  if (tagEl) {
    tagEl.textContent = member.badge;
    tagEl.className = `tag ${member.badge === "TEAM LEAD" ? "tag-green" : "tag-blue"}`;
  }
  if (counterEl) counterEl.textContent = `${activeTeamIndex + 1} / ${TEAM_MEMBERS.length}`;
  if (nameEl) nameEl.textContent = member.name;
  if (roleEl) roleEl.textContent = member.role;
  if (summaryEl) summaryEl.textContent = member.summary;
  if (listEl) {
    listEl.innerHTML = member.contributions.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  }
}

document.querySelectorAll('.member-card[role="button"]').forEach((card) => {
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openTeamModal(card.dataset.member);
    }
  });
});

document.addEventListener("keydown", (e) => {
  const teamModal = document.getElementById("team-modal");
  const isTeamOpen = teamModal && !teamModal.classList.contains("hidden");

  if (isTeamOpen) {
    if (e.key === "Escape") return closeTeamModal();
    if (e.key === "ArrowLeft") return stepTeamModal(-1);
    if (e.key === "ArrowRight") return stepTeamModal(1);
    return;
  }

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
