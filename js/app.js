// =========================================================
// LANTAD — Main Application Logic (Original UI + Supabase Sync)
// =========================================================

const STORAGE_KEY = "lantad_projects_v1";
const TEAM_STORAGE_KEY = "lantad_team_v1";
const AUTH_KEY = "lantad_auth_v1";

const DEFAULT_PROJECTS = [
  {
    id: "PSG-ORD-2025-26",
    title: "Parcel Acquisition Covered by TCT (Pasig Ordinance No. 26, s. 2025)",
    city: "Pasig City",
    barangay: "San Nicolas",
    lat: 14.5592,
    lng: 121.0806,
    area: 822,
    marketRate: 14000,
    declared: 11508000,
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/San_Nicolas_Barangay_Hall,_Pasig_City,_Oct_2026.jpg?width=800",
    sources: ["https://pasigcity.gov.ph/full-disclosure-portal"],
  },
  {
    id: "PSG-ORD-2025-3712",
    title: "Just Compensation for 900 sq. m. Parcel (Pasig Ordinance No. 37-12, s. 2025)",
    city: "Pasig City",
    barangay: "Kapitolyo",
    lat: 14.5724,
    lng: 121.0598,
    area: 900,
    marketRate: 18000,
    declared: 40500000,
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/0234jfBarangay_Kapitolyo_San_Antonio_Pasig_City_Roads_Buildings_Landmarksfvf_06.jpg?width=800",
    sources: ["https://pasigcity.gov.ph/full-disclosure-portal"],
  },
  {
    id: "PSG-RES-2025-ATMT",
    title: "Multi-Purpose & Health Facility Lot Acquisition (Brgy. Kalawaan)",
    city: "Pasig City",
    barangay: "Kalawaan",
    lat: 14.5518,
    lng: 121.0884,
    area: 13787,
    marketRate: 12000,
    declared: 165444000,
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/0078jfKalawaan_Bambang_Bridge_River_Streets_Pasig_City_Riverfvf_26.jpg?width=800",
    sources: ["https://pasigcity.gov.ph/full-disclosure-portal"],
  },
  {
    id: "TEST-QC-001",
    title: "[Simulated Audit Case] Drainage Right-of-Way Lot Purchase",
    city: "Quezon City",
    barangay: "Bagong Silangan",
    lat: 14.7042,
    lng: 121.1125,
    area: 1200,
    marketRate: 15000,
    declared: 57600000,
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/1131Roads_Payatas_Bagong_Silangan_Quezon_City_Landmarks_11.jpg?width=800",
    sources: ["https://www.coa.gov.ph/reports/annual-audit-reports/"],
  },
  {
    id: "TEST-QC-002",
    title: "[Simulated Audit Case] Community Multi-Purpose Hall Site",
    city: "Quezon City",
    barangay: "Commonwealth",
    lat: 14.6968,
    lng: 121.0844,
    area: 850,
    marketRate: 22000,
    declared: 63580000,
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Commonwealth,_Quezon_City,_1121_Metro_Manila,_Philippines_-_panoramio_(1).jpg?width=800",
    sources: ["https://www.coa.gov.ph/reports/annual-audit-reports/"],
  },
  {
    id: "TEST-PSG-003",
    title: "[Simulated Audit Case] Low-Valuation Floodway Buffer Lot Transfer",
    city: "Pasig City",
    barangay: "Pinagbuhatan",
    lat: 14.5546,
    lng: 121.0972,
    area: 2400,
    marketRate: 16000,
    declared: 11520000,
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Pasig-manggahan-floodway-2013-01.JPG?width=800",
    sources: ["https://www.coa.gov.ph/reports/annual-audit-reports/"],
  },
];

const DEFAULT_TEAM_MEMBERS = [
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
    sortOrder: 0,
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
    sortOrder: 1,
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
    sortOrder: 2,
  },
  {
    key: "dimart",
    name: "Dimart Cebuano",
    role: "Backend Developer",
    badge: "CORE TEAM",
    initials: "DC",
    photo: "./team-dimart.jpg",
    summary:
      "Developed the data normalization pipeline, automated benchmark calculation engine, and Supabase PostgreSQL repository.",
    contributions: [
      "Implemented the automated 0.5× – 2.0× market-value threshold check and per-square-meter variance math.",
      "Built full CRUD management, Supabase PostgreSQL persistence, and JSON/CSV import-export utilities for staff.",
      "Engineered multi-criteria search, status filtering, sorting, and direct shareable project deep links.",
    ],
    sortOrder: 3,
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
    sortOrder: 4,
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
    sortOrder: 5,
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
    sortOrder: 6,
  },
];

const BARANGAY_PRESETS = {
  "psg-san-nicolas": {
    city: "Pasig City",
    barangay: "San Nicolas",
    lat: 14.5592,
    lng: 121.0806,
    rate: 14000,
  },
  "psg-kapitolyo": {
    city: "Pasig City",
    barangay: "Kapitolyo",
    lat: 14.5724,
    lng: 121.0598,
    rate: 18000,
  },
  "psg-kalawaan": {
    city: "Pasig City",
    barangay: "Kalawaan",
    lat: 14.5518,
    lng: 121.0884,
    rate: 12000,
  },
  "psg-pinagbuhatan": {
    city: "Pasig City",
    barangay: "Pinagbuhatan",
    lat: 14.5546,
    lng: 121.0972,
    rate: 16000,
  },
  "qc-bagong-silangan": {
    city: "Quezon City",
    barangay: "Bagong Silangan",
    lat: 14.7042,
    lng: 121.1125,
    rate: 15000,
  },
  "qc-commonwealth": {
    city: "Quezon City",
    barangay: "Commonwealth",
    lat: 14.6968,
    lng: 121.0844,
    rate: 22000,
  },
};

const STATE = {
  projects: [],
  team: [],
  isChecked: true,
  sort: "ratio-desc",
  cityFilter: "All",
  statusFilter: "All",
  selectedId: null,
  activeTeamIndex: 0,
  isLoggedIn: localStorage.getItem(AUTH_KEY) === "true",
  isLiveSupabase: false,
  supabaseSession: null,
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
  showToast._timer = setTimeout(() => toast.classList.add("hidden"), 2800);
}

// Normalize records from Supabase, data/land_projects.json, or Admin edits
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
    Number(
      raw.declared ?? raw.declared_price ?? raw.price ?? raw.amount ?? area * marketRate
    ) || 0;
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
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE.projects));
  } catch {}
}

// =========================================================
// TEAM DATA PERSISTENCE & NORMALIZATION
// =========================================================
function computeInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "TM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function normalizeTeamMember(raw, index) {
  const name = String(raw.name ?? `Team Member ${index + 1}`).trim();
  const badge = raw.badge === "TEAM LEAD" ? "TEAM LEAD" : "CORE TEAM";
  const contributions = Array.isArray(raw.contributions)
    ? raw.contributions.map((c) => String(c).trim()).filter(Boolean)
    : typeof raw.contributions === "string"
    ? raw.contributions
        .split("\n")
        .map((c) => c.trim())
        .filter(Boolean)
    : ["Contributed to the Lantad civic transparency prototype."];

  return {
    key: String(raw.key ?? `member-${index + 1}`),
    name,
    role: String(raw.role ?? "Member").trim(),
    badge,
    initials:
      String(raw.initials ?? computeInitials(name))
        .trim()
        .toUpperCase()
        .slice(0, 3) || "TM",
    photo: typeof raw.photo === "string" ? raw.photo.trim() : "",
    summary: String(raw.summary ?? "").trim(),
    contributions: contributions.length
      ? contributions
      : ["Contributed to the Lantad civic transparency prototype."],
    sortOrder: Number.isFinite(Number(raw.sortOrder ?? raw.sort_order))
      ? Number(raw.sortOrder ?? raw.sort_order)
      : index,
  };
}

function cloneDefaultTeam() {
  return DEFAULT_TEAM_MEMBERS.map((m, idx) => normalizeTeamMember(m, idx));
}

function loadLocalTeamData() {
  const saved = localStorage.getItem(TEAM_STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length) {
        return parsed.map(normalizeTeamMember);
      }
    } catch {
      localStorage.removeItem(TEAM_STORAGE_KEY);
    }
  }
  return cloneDefaultTeam();
}

function saveTeamToStorage() {
  try {
    localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(STATE.team));
    return true;
  } catch {
    showToast("Storage limit reached — try a smaller photo or image URL");
    return false;
  }
}

// =========================================================
// SUPABASE + JSON + LOCAL STORAGE INITIALIZATION
// =========================================================
async function loadInitialProjects() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length) {
        return parsed.map(normalizeProject);
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  try {
    const res = await fetch("./data/land_projects.json");
    if (res.ok) {
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.projects || [];
      if (list.length) return list.map(normalizeProject);
    }
  } catch {}

  return DEFAULT_PROJECTS.map(normalizeProject);
}

async function initDataAndAuth() {
  const db = window.LantadDB;

  if (db && db.isConfigured()) {
    try {
      const session = await db.getSession();
      if (session) {
        STATE.supabaseSession = session;
        STATE.isLoggedIn = true;
        localStorage.setItem(AUTH_KEY, "true");
      }

      db.onAuthStateChange((_event, newSession) => {
        STATE.supabaseSession = newSession || null;
        if (newSession) {
          STATE.isLoggedIn = true;
          localStorage.setItem(AUTH_KEY, "true");
        }
        updateAuthButtons();
        updateAdminDbStatus();
      });
    } catch (err) {
      console.warn("Supabase auth session check:", err);
    }

    try {
      const [dbProjects, dbTeam] = await Promise.all([
        db.fetchProjects(),
        db.fetchTeamMembers(),
      ]);

      STATE.projects = dbProjects.length
        ? dbProjects.map(normalizeProject)
        : await loadInitialProjects();
      STATE.team = dbTeam.length
        ? dbTeam.map(normalizeTeamMember)
        : loadLocalTeamData();
      STATE.isLiveSupabase = true;

      saveToStorage();
      saveTeamToStorage();
      updateAuthButtons();
      updateAdminDbStatus();
      updateWelcomeKPIs(true);
      renderTeamShowcase();
      return;
    } catch (err) {
      console.warn("Supabase fetch failed, using local fallback:", err);
    }
  }

  STATE.projects = await loadInitialProjects();
  STATE.team = loadLocalTeamData();
  STATE.isLiveSupabase = false;
  saveToStorage();
  saveTeamToStorage();
  updateAuthButtons();
  updateAdminDbStatus();
  updateWelcomeKPIs(true);
  renderTeamShowcase();
}

function updateAdminDbStatus() {
  const adminSub = document.querySelector("#admin-panel-projects .admin-sub");
  if (!adminSub) return;

  if (STATE.isLiveSupabase && STATE.supabaseSession) {
    adminSub.innerHTML =
      `<strong style="color:#059669;">&#9679; Supabase PostgreSQL Connected</strong> (${escapeHtml(
        STATE.supabaseSession.user?.email || "Staff"
      )}) &mdash; Edits sync live to your cloud database and Map Explorer.`;
  } else if (STATE.isLiveSupabase) {
    adminSub.innerHTML =
      `<strong style="color:#059669;">&#9679; Supabase PostgreSQL Connected (Read-Only)</strong> &mdash; Sign in with Supabase Auth to write directly to cloud tables.`;
  } else {
    adminSub.innerHTML =
      `<strong style="color:#D97706;">&#9679; Local Storage Fallback Mode</strong> &mdash; Edits are saved in browser storage and sync immediately with the Map Explorer.`;
  }
}

// =========================================================
// NAVIGATION & AUTH
// =========================================================
function showView(viewName) {
  if (typeof closeMobileNav === "function") closeMobileNav();

  if (viewName === "admin" && !STATE.isLoggedIn) {
    viewName = "login";
  }

  document.querySelectorAll(".view").forEach((el) => el.classList.remove("active"));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add("active");

  updateAuthButtons();

  if (viewName === "welcome") {
    updateWelcomeKPIs(false);
  } else if (viewName === "about") {
    renderTeamShowcase();
  } else if (viewName === "explorer") {
    initMap();
    setTimeout(() => {
      if (STATE.map) STATE.map.invalidateSize();
      renderExplorer(true);
    }, 60);
  } else if (viewName === "admin") {
    updateAdminDbStatus();
    renderAdminTable();
    renderAdminTeamTable();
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
  const welcomeLoginBtn = document.querySelector("#public-nav-menu .staff-login-link");
  if (welcomeLoginBtn) {
    welcomeLoginBtn.textContent = STATE.isLoggedIn ? "Admin Repository" : "Staff Login";
    welcomeLoginBtn.onclick = () => showView(STATE.isLoggedIn ? "admin" : "login");
  }
}

function handleAuthNav() {
  showView(STATE.isLoggedIn ? "admin" : "login");
}

async function handleLogin(event) {
  event.preventDefault();
  const email = document.getElementById("login-email").value.trim().toLowerCase();
  const password = document.getElementById("login-password").value;
  const errBox = document.getElementById("login-error");
  const submitBtn = document.querySelector("#login-form button[type='submit']");

  errBox.classList.add("hidden");
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Signing In...";
  }

  try {
    const db = window.LantadDB;
    if (db && db.isConfigured()) {
      try {
        const data = await db.signIn(email, password);
        STATE.supabaseSession = data.session;
        STATE.isLoggedIn = true;
        STATE.isLiveSupabase = true;
        localStorage.setItem(AUTH_KEY, "true");

        // Refresh live records from PostgreSQL upon login
        const [dbProjects, dbTeam] = await Promise.all([
          db.fetchProjects(),
          db.fetchTeamMembers(),
        ]);
        if (dbProjects.length) {
          STATE.projects = dbProjects.map(normalizeProject);
          saveToStorage();
        }
        if (dbTeam.length) {
          STATE.team = dbTeam.map(normalizeTeamMember);
          saveTeamToStorage();
        }

        showToast("Signed in via Supabase Auth");
        showView("admin");
        return;
      } catch (err) {
        const msg = String(err?.message || "");
        const isNetworkBlock =
          msg.includes("Failed to fetch") ||
          msg.includes("NetworkError") ||
          err?.name === "TypeError";

        if (!isNetworkBlock) {
          errBox.innerHTML = `<strong>Invalid Credentials:</strong> ${escapeHtml(
            msg || "The email or password you entered is incorrect."
          )}`;
          errBox.classList.remove("hidden");
          return;
        }
        // Network blocked .supabase.co -> allow local prototype fallback credentials
        if (email === "admin@lantad.ph" && password === "lantad2026") {
          STATE.isLoggedIn = true;
          STATE.isLiveSupabase = false;
          localStorage.setItem(AUTH_KEY, "true");
          showToast("Signed in (Local Fallback — Supabase unreachable on this Wi-Fi)");
          showView("admin");
          return;
        }
        errBox.innerHTML =
          "<strong>Connection Error:</strong> Unable to reach Supabase. Enable Secure DNS (1.1.1.1) or use demo credentials.";
        errBox.classList.remove("hidden");
        return;
      }
    }

    // Fallback when Supabase is not configured
    if (email === "admin@lantad.ph" && password === "lantad2026") {
      STATE.isLoggedIn = true;
      localStorage.setItem(AUTH_KEY, "true");
      showToast("Signed in as Lantad Staff");
      showView("admin");
    } else {
      errBox.innerHTML =
        "<strong>Invalid Credentials:</strong> The email or password you entered is incorrect. Please try again.";
      errBox.classList.remove("hidden");
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Sign In";
    }
  }
}

async function logout() {
  const db = window.LantadDB;
  if (db && db.isConfigured()) {
    try {
      await db.signOut();
    } catch {}
  }
  STATE.supabaseSession = null;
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
    document
      .querySelectorAll(".sim-preset-btn")
      .forEach((b) => b.classList.remove("active"));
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
  document.getElementById("sim-range-val").textContent = `${formatCompactPHP(
    minOk
  )} – ${formatCompactPHP(maxOk)}`;
  document.getElementById("sim-derived-rate").textContent = `${formatPHP(
    derivedRate
  )} / sq m`;
  document.getElementById("sim-variance-pct").textContent = `${
    variancePct >= 0 ? "+" : ""
  }${variancePct.toFixed(0)}%`;
}

// =========================================================
// ABOUT US: TEAM SHOWCASE & LIGHTBOX MODAL
// =========================================================
function renderTeamShowcase() {
  const layoutEl = document.getElementById("team-bento-layout");
  const subEl = document.getElementById("team-header-sub");
  if (!layoutEl || !STATE.team.length) return;

  if (subEl) {
    subEl.textContent = `${STATE.team.length} builders collaborating across product design, geospatial development, and public land data verification.`;
  }

  const leadMember =
    STATE.team.find((m) => m.badge === "TEAM LEAD") || STATE.team[0];
  const otherMembers = STATE.team.filter((m) => m.key !== leadMember.key);

  const leadPhotoHtml = leadMember.photo
    ? `<img src="${escapeHtml(leadMember.photo)}" alt="${escapeHtml(
        leadMember.name
      )}" onerror="this.style.display='none'" />`
    : "";

  const leadCardHtml = `
    <article class="member-card member-card-lead" role="button" tabindex="0" data-member="${escapeHtml(
      leadMember.key
    )}" onclick="openTeamModal('${escapeHtml(
    leadMember.key
  )}')" aria-label="View full photo and contributions of ${escapeHtml(
    leadMember.name
  )}">
      ${leadPhotoHtml}
      <div class="member-fallback" aria-hidden="true">${escapeHtml(
        leadMember.initials
      )}</div>
      <span class="lead-corner-badge">${escapeHtml(leadMember.badge)}</span>
      <span class="member-inspect-pill" aria-hidden="true">View profile</span>
      <div class="member-overlay">
        <h3>${escapeHtml(leadMember.name)}</h3>
        <span class="member-role">${escapeHtml(leadMember.role)}</span>
        <p class="lead-bio">${escapeHtml(leadMember.summary)}</p>
      </div>
    </article>
  `;

  const gridCardsHtml = otherMembers
    .map((m) => {
      const photoHtml = m.photo
        ? `<img src="${escapeHtml(m.photo)}" alt="${escapeHtml(
            m.name
          )}" onerror="this.style.display='none'" />`
        : "";
      return `
        <article class="member-card" role="button" tabindex="0" data-member="${escapeHtml(
          m.key
        )}" onclick="openTeamModal('${escapeHtml(
        m.key
      )}')" aria-label="View full photo and contributions of ${escapeHtml(m.name)}">
          ${photoHtml}
          <div class="member-fallback" aria-hidden="true">${escapeHtml(
            m.initials
          )}</div>
          <span class="member-inspect-pill" aria-hidden="true">View profile</span>
          <div class="member-overlay">
            <h3>${escapeHtml(m.name)}</h3>
            <span class="member-role">${escapeHtml(m.role)}</span>
          </div>
        </article>
      `;
    })
    .join("");

  layoutEl.innerHTML = `
    ${leadCardHtml}
    <div class="team-members-grid">${gridCardsHtml}</div>
  `;

  layoutEl.querySelectorAll(".member-card").forEach((card) => {
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openTeamModal(card.dataset.member);
      }
    });
  });
}

function openTeamModal(memberKeyOrIndex) {
  if (!STATE.team.length) return;
  let idx =
    typeof memberKeyOrIndex === "number"
      ? memberKeyOrIndex
      : STATE.team.findIndex((m) => m.key === memberKeyOrIndex);
  if (idx < 0 || idx >= STATE.team.length) idx = 0;

  STATE.activeTeamIndex = idx;
  const member = STATE.team[idx];

  const imgEl = document.getElementById("team-modal-img");
  const fallbackEl = document.getElementById("team-modal-fallback");
  fallbackEl.textContent = member.initials;

  if (member.photo) {
    imgEl.style.display = "block";
    imgEl.onerror = () => {
      imgEl.style.display = "none";
    };
    imgEl.src = member.photo;
    imgEl.alt = member.name;
  } else {
    imgEl.style.display = "none";
  }

  const tagEl = document.getElementById("team-modal-tag");
  tagEl.textContent = member.badge;
  tagEl.className = `tag ${
    member.badge === "TEAM LEAD" ? "tag-blue" : "tag-neutral"
  }`;

  document.getElementById("team-modal-counter").textContent = `${idx + 1} / ${
    STATE.team.length
  }`;
  document.getElementById("team-modal-name").textContent = member.name;
  document.getElementById("team-modal-role").textContent = member.role;
  document.getElementById("team-modal-summary").textContent = member.summary;

  document.getElementById("team-modal-contributions").innerHTML =
    member.contributions.map((item) => `<li>${escapeHtml(item)}</li>`).join("");

  document.getElementById("team-modal").classList.remove("hidden");
}

function closeTeamModal() {
  const modal = document.getElementById("team-modal");
  if (modal) modal.classList.add("hidden");
}

function stepTeamModal(delta) {
  if (!STATE.team.length) return;
  const nextIdx =
    (STATE.activeTeamIndex + delta + STATE.team.length) % STATE.team.length;
  openTeamModal(nextIdx);
}

// =========================================================
// MAP EXPLORER & DRAWER (OpenStreetMap — No API Key)
// =========================================================
function initMap() {
  if (STATE.map || typeof L === "undefined") return;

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
  const query = (document.getElementById("search-input")?.value || "")
    .trim()
    .toLowerCase();

  const list = STATE.projects.filter((p) => {
    if (STATE.cityFilter !== "All" && p.city !== STATE.cityFilter) return false;

    const evalRes = evaluateProject(p);
    if (STATE.statusFilter !== "All" && evalRes.status !== STATE.statusFilter)
      return false;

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
  document
    .querySelectorAll(".status-pills .pill")
    .forEach((b) => b.classList.toggle("active", b.dataset.status === "All"));
  document
    .querySelectorAll(".seg-btn")
    .forEach((b) => b.classList.toggle("active", b.dataset.city === "All"));
  renderExplorer(true);
}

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
  countEl.textContent = `SHOWING ${filtered.length} LAND PROJECT${
    filtered.length === 1 ? "" : "S"
  }`;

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
        <span class="mono" style="font-size:11px;opacity:0.7;">${escapeHtml(
          p.id
        )}</span>
        <span class="tag ${badgeClass}">${escapeHtml(evalRes.status)}</span>
      </div>
      <h3 style="font-size:14px;margin:4px 0;">${escapeHtml(p.title)}</h3>
      <div style="font-size:12px;opacity:0.8;">${escapeHtml(
        p.barangay
      )}, ${escapeHtml(p.city)}</div>
      <span class="ratio mono ${
        evalRes.isNormal ? "text-green" : "text-red"
      }">${evalRes.ratio.toFixed(2)}×</span>
      <div class="mono" style="font-size:13px;font-weight:600;margin-top:6px;">${formatPHP(
        p.declared
      )}</div>
    `;
    card.addEventListener("click", () => {
      if (STATE.map) {
        STATE.map.flyTo([p.lat, p.lng], 15, { duration: 0.6 });
      }
      openDrawer(p);
    });
    card.addEventListener("mouseenter", () => highlightProjectPair(p.id, true));
    card.addEventListener("mouseleave", () => highlightProjectPair(p.id, false));
    listEl.appendChild(card);
    STATE.cardById[p.id] = card;

    if (STATE.map && STATE.markersLayer) {
      const color = !STATE.isChecked
        ? "#6BAED6"
        : evalRes.isNormal
        ? "#059669"
        : "#DC2626";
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
  Object.entries(STATE.cardById).forEach(([id, card]) => {
    const active = id === project.id;
    card.classList.toggle("active", active);
    card.setAttribute("aria-pressed", String(active));
  });

  const evalRes = evaluateProject(project);

  document.getElementById("drawer-city").textContent = project.city;
  document.getElementById("drawer-title").textContent = project.title;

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
    alertEl.innerHTML = `<strong>Within Market Range:</strong> Declared price is ${evalRes.ratio.toFixed(
      2
    )}× of estimated market value (inside 0.5× – 2.0×).`;
  } else {
    alertEl.className = "alert-box alert-red";
    alertEl.innerHTML = `<strong>Flagged for Review:</strong> Declared price is ${evalRes.ratio.toFixed(
      2
    )}× of estimated market value (outside 0.5× – 2.0× range).`;
  }

  document.getElementById(
    "drawer-variance"
  ).textContent = `${evalRes.ratio.toFixed(2)}× benchmark`;
  document.getElementById("drawer-range-text").textContent = `${formatPHP(
    evalRes.minAcceptable
  )} – ${formatPHP(evalRes.maxAcceptable)}`;
  document.getElementById("drawer-declared-text").textContent = formatPHP(
    project.declared
  );

  const maxScale = Math.max(evalRes.maxAcceptable, project.declared, 1);
  document.getElementById("bar-market").style.width = `${Math.min(
    100,
    (evalRes.maxAcceptable / maxScale) * 100
  )}%`;

  const barDeclared = document.getElementById("bar-declared");
  barDeclared.style.width = `${Math.min(
    100,
    (project.declared / maxScale) * 100
  )}%`;
  barDeclared.className = `bar-fill ${
    evalRes.isNormal ? "bar-green" : "bar-red"
  }`;

  document.getElementById("detail-barangay").textContent = project.barangay;
  document.getElementById("detail-area").textContent = `${numFormatter.format(
    project.area
  )} sq m`;
  document.getElementById("detail-market-rate").textContent = `${formatPHP(
    project.marketRate
  )} / sq m`;
  document.getElementById("detail-market-val").textContent = formatPHP(
    evalRes.marketValue
  );
  document.getElementById("detail-range").textContent = `${formatPHP(
    evalRes.minAcceptable
  )} – ${formatPHP(evalRes.maxAcceptable)}`;
  document.getElementById("detail-declared").textContent = formatPHP(
    project.declared
  );
  document.getElementById("detail-derived-rate").textContent = `${formatPHP(
    evalRes.derivedRate
  )} / sq m`;
  document.getElementById("detail-coords").textContent = `${project.lat.toFixed(
    5
  )}, ${project.lng.toFixed(5)}`;

  const sourcesEl = document.getElementById("detail-sources");
  if (project.sources && project.sources.length) {
    sourcesEl.innerHTML = project.sources
      .filter((u) => /^https?:\/\//i.test(u))
      .map(
        (url) =>
          `<li><a href="${escapeHtml(
            url
          )}" target="_blank" rel="noopener noreferrer">${escapeHtml(
            url
          )}</a></li>`
      )
      .join("");
  } else {
    sourcesEl.innerHTML = `<li><span style="opacity:0.75;">Municipal full-disclosure ordinance record</span></li>`;
  }

  document.getElementById("inspection-drawer").classList.remove("hidden");
}

function closeDrawer() {
  const drawer = document.getElementById("inspection-drawer");
  if (drawer) drawer.classList.add("hidden");
  STATE.selectedId = null;
  Object.values(STATE.cardById).forEach((card) => {
    card.classList.remove("active");
    card.setAttribute("aria-pressed", "false");
  });
}

function copyProjectLink() {
  const url = new URL(window.location.href);
  if (STATE.selectedId) {
    url.searchParams.set("project", STATE.selectedId);
  }
  const shareUrl = url.toString();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(shareUrl)
      .then(() => showToast("Project link copied to clipboard"))
      .catch(() => showToast("Link ready in browser address bar"));
  } else {
    showToast("Link ready in browser address bar");
  }
}

function exportCSV() {
  const rows = getFilteredProjects();
  if (!rows.length) {
    showToast("No projects to export");
    return;
  }

  const headers = [
    "ID",
    "Title",
    "City",
    "Barangay",
    "Latitude",
    "Longitude",
    "Area_sqm",
    "Market_Rate_PHP",
    "Est_Market_Value_PHP",
    "Declared_Price_PHP",
    "Ratio",
    "Status",
    "Source",
  ];

  const csvLines = [
    headers.join(","),
    ...rows.map((p) => {
      const ev = evaluateProject(p);
      const vals = [
        p.id,
        p.title,
        p.city,
        p.barangay,
        p.lat,
        p.lng,
        p.area,
        p.marketRate,
        ev.marketValue,
        p.declared,
        ev.ratio.toFixed(2),
        ev.status,
        (p.sources && p.sources[0]) || "",
      ];
      return vals
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",");
    }),
  ];

  const blob = new Blob(["\uFEFF" + csvLines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `lantad_land_projects_${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
  showToast(`Exported ${rows.length} project(s) to CSV`);
}

// =========================================================
// ADMIN REPOSITORY: TABS & LAND PROJECTS CRUD (SUPABASE + LOCAL)
// =========================================================
function switchAdminTab(tab) {
  const isProjects = tab === "projects";
  const tabProj = document.getElementById("admin-tab-projects");
  const tabTeam = document.getElementById("admin-tab-team");
  const panelProj = document.getElementById("admin-panel-projects");
  const panelTeam = document.getElementById("admin-panel-team");

  if (tabProj) {
    tabProj.classList.toggle("active", isProjects);
    tabProj.setAttribute("aria-selected", String(isProjects));
  }
  if (tabTeam) {
    tabTeam.classList.toggle("active", !isProjects);
    tabTeam.setAttribute("aria-selected", String(!isProjects));
  }
  if (panelProj) panelProj.classList.toggle("hidden", !isProjects);
  if (panelTeam) panelTeam.classList.toggle("hidden", isProjects);
}

function renderAdminTable() {
  const tbody = document.getElementById("admin-table-body");
  if (!tbody) return;

  tbody.innerHTML = STATE.projects
    .map((p) => {
      const ev = evaluateProject(p);
      const badgeClass = !STATE.isChecked
        ? "tag-neutral"
        : ev.isNormal
        ? "tag-green"
        : "tag-red";
      return `
        <tr>
          <td class="mono">${escapeHtml(p.id)}</td>
          <td><strong>${escapeHtml(p.title)}</strong><br><small style="opacity:0.75;">Brgy. ${escapeHtml(
        p.barangay
      )}</small></td>
          <td>${escapeHtml(p.city)}</td>
          <td class="num mono">${numFormatter.format(p.area)}</td>
          <td class="num mono">${formatPHP(ev.marketValue)}</td>
          <td class="num mono">${formatPHP(p.declared)}</td>
          <td><span class="tag ${badgeClass}">${escapeHtml(ev.status)}</span></td>
          <td style="white-space:nowrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="openProjectModal('${escapeHtml(
              p.id
            )}')">Edit</button>
            <button type="button" class="btn btn-outline btn-sm" style="color:#DC2626;" onclick="deleteProject('${escapeHtml(
              p.id
            )}')">Delete</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function openProjectModal(projectId = null) {
  const modal = document.getElementById("project-modal");
  const titleEl = document.getElementById("modal-title");
  const presetEl = document.getElementById("form-preset");
  if (presetEl) presetEl.value = "";

  if (projectId) {
    const p = STATE.projects.find((item) => item.id === projectId);
    if (!p) return;
    titleEl.textContent = `Edit Land Project (${p.id})`;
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
    document.getElementById("form-source").value =
      (p.sources && p.sources[0]) || "";
  } else {
    titleEl.textContent = "Add Land Project";
    document.getElementById("project-form").reset();
    document.getElementById("form-id").value = "";
    document.getElementById("form-lat").value = "14.5600";
    document.getElementById("form-lng").value = "121.0800";
  }

  updateLiveFlagPreview();
  modal.classList.remove("hidden");
}

function closeProjectModal() {
  const modal = document.getElementById("project-modal");
  if (modal) modal.classList.add("hidden");
}

function applyAdminBarangayPreset(presetKey) {
  const preset = BARANGAY_PRESETS[presetKey];
  if (!preset) return;
  document.getElementById("form-city").value = preset.city;
  document.getElementById("form-barangay").value = preset.barangay;
  document.getElementById("form-lat").value = preset.lat;
  document.getElementById("form-lng").value = preset.lng;
  document.getElementById("form-market-rate").value = preset.rate;
  updateLiveFlagPreview();
}

function updateLiveFlagPreview() {
  const preview = document.getElementById("live-flag-preview");
  if (!preview) return;

  const area = Number(document.getElementById("form-area").value);
  const marketRate = Number(document.getElementById("form-market-rate").value);
  const declared = Number(document.getElementById("form-declared").value);

  if (!area || !marketRate || !declared) {
    preview.textContent =
      "Enter area, market rate, and declared price to preview the automated flag.";
    return;
  }

  const ev = evaluateProject({ area, marketRate, declared });
  preview.innerHTML = `Estimated Market Value: <strong class="mono">${formatPHP(
    ev.marketValue
  )}</strong> &bull; Ratio: <strong class="mono">${ev.ratio.toFixed(
    2
  )}×</strong> &rarr; <span class="tag ${
    ev.isNormal ? "tag-green" : "tag-red"
  }">${ev.status}</span>`;
}

async function saveProjectForm(event) {
  event.preventDefault();
  const existingId = document.getElementById("form-id").value.trim();
  const city = document.getElementById("form-city").value;
  const prefix = city === "Quezon City" ? "QC-ORD" : "PSG-ORD";
  const id =
    existingId || `${prefix}-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;

  const sourceVal = document.getElementById("form-source").value.trim();
  const record = normalizeProject(
    {
      id,
      title: document.getElementById("form-title").value.trim(),
      city,
      barangay: document.getElementById("form-barangay").value.trim(),
      lat: Number(document.getElementById("form-lat").value),
      lng: Number(document.getElementById("form-lng").value),
      area: Number(document.getElementById("form-area").value),
      marketRate: Number(document.getElementById("form-market-rate").value),
      declared: Number(document.getElementById("form-declared").value),
      image: document.getElementById("form-image").value.trim(),
      sources: sourceVal ? [sourceVal] : [],
    },
    STATE.projects.length
  );

  const db = window.LantadDB;
  let savedToCloud = false;

  if (db && db.isConfigured() && STATE.supabaseSession) {
    try {
      const saved = await db.upsertProject(record);
      Object.assign(record, normalizeProject(saved, STATE.projects.length));
      STATE.isLiveSupabase = true;
      savedToCloud = true;
    } catch (err) {
      showToast(`Cloud sync note: ${err.message} (saved locally)`);
    }
  }

  const idx = STATE.projects.findIndex((p) => p.id === record.id);
  if (idx >= 0) STATE.projects[idx] = record;
  else STATE.projects.push(record);

  saveToStorage();
  updateAdminDbStatus();
  renderAdminTable();
  renderExplorer(false);
  updateWelcomeKPIs(false);
  closeProjectModal();

  showToast(
    savedToCloud
      ? `Saved "${record.id}" to Supabase PostgreSQL`
      : `Saved "${record.id}" to local repository`
  );
}

async function deleteProject(id) {
  if (!confirm(`Delete land project "${id}"?`)) return;

  const db = window.LantadDB;
  let deletedInCloud = false;

  if (db && db.isConfigured() && STATE.supabaseSession) {
    try {
      await db.deleteProject(id);
      deletedInCloud = true;
    } catch (err) {
      showToast(`Cloud delete warning: ${err.message}`);
    }
  }

  STATE.projects = STATE.projects.filter((p) => p.id !== id);
  saveToStorage();
  renderAdminTable();
  renderExplorer(false);
  updateWelcomeKPIs(false);

  if (STATE.selectedId === id) closeDrawer();
  showToast(
    deletedInCloud
      ? `Deleted "${id}" from Supabase PostgreSQL`
      : `Deleted "${id}"`
  );
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(STATE.projects, null, 2)], {
    type: "application/json",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "land_projects.json";
  link.click();
  URL.revokeObjectURL(link.href);
  showToast("Exported land_projects.json");
}

function importJSON(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      const list = Array.isArray(parsed) ? parsed : parsed.projects;
      if (!Array.isArray(list) || !list.length) {
        throw new Error("Invalid JSON project array");
      }
      STATE.projects = list.map(normalizeProject);
      saveToStorage();

      const db = window.LantadDB;
      if (db && db.isConfigured() && STATE.supabaseSession) {
        for (const p of STATE.projects) {
          await db.upsertProject(p);
        }
      }

      renderAdminTable();
      renderExplorer(true);
      updateWelcomeKPIs(false);
      showToast(`Imported ${STATE.projects.length} project(s)`);
    } catch (err) {
      showToast(`Import failed: ${err.message}`);
    } finally {
      event.target.value = "";
    }
  };
  reader.readAsText(file);
}

async function resetToBaseData() {
  if (!confirm("Reset land projects back to the base dataset?")) return;

  localStorage.removeItem(STORAGE_KEY);
  let base = DEFAULT_PROJECTS.map(normalizeProject);
  try {
    const res = await fetch("./data/land_projects.json");
    if (res.ok) {
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.projects || [];
      if (list.length) base = list.map(normalizeProject);
    }
  } catch {}

  STATE.projects = base;
  saveToStorage();

  const db = window.LantadDB;
  if (db && db.isConfigured() && STATE.supabaseSession) {
    try {
      for (const p of STATE.projects) {
        await db.upsertProject(p);
      }
    } catch {}
  }

  renderAdminTable();
  renderExplorer(true);
  updateWelcomeKPIs(false);
  showToast("Reset to base dataset");
}

// =========================================================
// ADMIN TEAM PROFILES CRUD (SUPABASE + LOCAL STORAGE)
// =========================================================
function renderAdminTeamTable() {
  const tbody = document.getElementById("admin-team-table-body");
  if (!tbody) return;

  tbody.innerHTML = STATE.team
    .map(
      (m, idx) => `
      <tr>
        <td><strong>${escapeHtml(m.name)}</strong><br><small class="mono" style="opacity:0.7;">${escapeHtml(
        m.initials
      )}</small></td>
        <td>${escapeHtml(m.role)}</td>
        <td><span class="tag ${
          m.badge === "TEAM LEAD" ? "tag-blue" : "tag-neutral"
        }">${escapeHtml(m.badge)}</span></td>
        <td class="mono" style="font-size:12px;">${escapeHtml(
          m.photo ? m.photo.slice(0, 32) : "Monogram"
        )}</td>
        <td>${m.contributions.length} item(s)</td>
        <td class="mono">${idx + 1}</td>
        <td style="white-space:nowrap;">
          <button type="button" class="btn btn-outline btn-sm" onclick="openTeamEditModal('${escapeHtml(
            m.key
          )}')">Edit</button>
          <button type="button" class="btn btn-outline btn-sm" style="color:#DC2626;" onclick="deleteTeamMember('${escapeHtml(
            m.key
          )}')">Delete</button>
        </td>
      </tr>
    `
    )
    .join("");
}

function openTeamEditModal(memberKey = null) {
  const modal = document.getElementById("team-edit-modal");
  const titleEl = document.getElementById("team-edit-modal-title");

  if (memberKey) {
    const m = STATE.team.find((item) => item.key === memberKey);
    if (!m) return;
    titleEl.textContent = `Edit Team Member (${m.name})`;
    document.getElementById("team-form-key").value = m.key;
    document.getElementById("team-form-name").value = m.name;
    document.getElementById("team-form-role").value = m.role;
    document.getElementById("team-form-badge").value = m.badge;
    document.getElementById("team-form-initials").value = m.initials;
    document.getElementById("team-form-photo").value = m.photo || "";
    document.getElementById("team-form-summary").value = m.summary || "";
    document.getElementById("team-form-contributions").value =
      m.contributions.join("\n");
  } else {
    titleEl.textContent = "Add Team Member";
    document.getElementById("team-member-form").reset();
    document.getElementById("team-form-key").value = "";
  }

  updateTeamFormPreview();
  modal.classList.remove("hidden");
}

function closeTeamEditModal() {
  const modal = document.getElementById("team-edit-modal");
  if (modal) modal.classList.add("hidden");
}

function updateTeamFormPreview() {
  const name =
    document.getElementById("team-form-name")?.value.trim() || "Team Member";
  const role =
    document.getElementById("team-form-role")?.value.trim() || "Role";
  const initials =
    document.getElementById("team-form-initials")?.value.trim().toUpperCase() ||
    computeInitials(name);
  const photo = document.getElementById("team-form-photo")?.value.trim() || "";

  document.getElementById("team-form-preview-name").textContent = name;
  document.getElementById("team-form-preview-role").textContent = role;
  document.getElementById("team-form-preview-fallback").textContent = initials;

  const imgEl = document.getElementById("team-form-preview-img");
  if (photo) {
    imgEl.style.display = "block";
    imgEl.onerror = () => {
      imgEl.style.display = "none";
    };
    imgEl.src = photo;
  } else {
    imgEl.style.display = "none";
  }
}

function handleTeamPhotoUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    document.getElementById("team-form-photo").value = e.target.result;
    updateTeamFormPreview();
  };
  reader.readAsDataURL(file);
}

async function saveTeamMemberForm(event) {
  event.preventDefault();
  const existingKey = document.getElementById("team-form-key").value.trim();
  const name = document.getElementById("team-form-name").value.trim();
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || `member-${Date.now().toString().slice(-4)}`;
  const key = existingKey || slug;

  const idx = STATE.team.findIndex((m) => m.key === key);
  const sortOrder = idx >= 0 ? idx : STATE.team.length;

  const member = normalizeTeamMember(
    {
      key,
      name,
      role: document.getElementById("team-form-role").value.trim(),
      badge: document.getElementById("team-form-badge").value,
      initials:
        document.getElementById("team-form-initials").value.trim() ||
        computeInitials(name),
      photo: document.getElementById("team-form-photo").value.trim(),
      summary: document.getElementById("team-form-summary").value.trim(),
      contributions: document.getElementById("team-form-contributions").value,
      sortOrder,
    },
    sortOrder
  );

  const db = window.LantadDB;
  let savedToCloud = false;
  if (db && db.isConfigured() && STATE.supabaseSession) {
    try {
      await db.upsertTeamMember(member);
      savedToCloud = true;
    } catch (err) {
      showToast(`Team cloud sync note: ${err.message}`);
    }
  }

  if (idx >= 0) STATE.team[idx] = member;
  else STATE.team.push(member);

  saveTeamToStorage();
  renderAdminTeamTable();
  renderTeamShowcase();
  closeTeamEditModal();
  showToast(
    savedToCloud
      ? `Saved "${member.name}" to Supabase PostgreSQL`
      : `Saved "${member.name}"`
  );
}

async function deleteTeamMember(key) {
  if (STATE.team.length <= 1) {
    showToast("At least one team member must remain");
    return;
  }
  if (!confirm("Remove this team member profile?")) return;

  const db = window.LantadDB;
  if (db && db.isConfigured() && STATE.supabaseSession) {
    try {
      const client = db.getClient();
      if (client) {
        await client.from("team_members").delete().eq("key", key);
      }
    } catch {}
  }

  STATE.team = STATE.team.filter((m) => m.key !== key);
  saveTeamToStorage();
  renderAdminTeamTable();
  renderTeamShowcase();
  showToast("Removed team member");
}

function exportTeamJSON() {
  const blob = new Blob([JSON.stringify(STATE.team, null, 2)], {
    type: "application/json",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "lantad_team.json";
  link.click();
  URL.revokeObjectURL(link.href);
  showToast("Exported lantad_team.json");
}

function importTeamJSON(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!Array.isArray(parsed) || !parsed.length) {
        throw new Error("Invalid team JSON array");
      }
      STATE.team = parsed.map(normalizeTeamMember);
      saveTeamToStorage();

      const db = window.LantadDB;
      if (db && db.isConfigured() && STATE.supabaseSession) {
        for (const m of STATE.team) {
          await db.upsertTeamMember(m);
        }
      }

      renderAdminTeamTable();
      renderTeamShowcase();
      showToast(`Imported ${STATE.team.length} team profile(s)`);
    } catch (err) {
      showToast(`Import failed: ${err.message}`);
    } finally {
      event.target.value = "";
    }
  };
  reader.readAsText(file);
}

async function resetTeamToDefaults() {
  if (!confirm("Reset team profiles back to the default 7 members?")) return;
  localStorage.removeItem(TEAM_STORAGE_KEY);
  STATE.team = cloneDefaultTeam();
  saveTeamToStorage();

  const db = window.LantadDB;
  if (db && db.isConfigured() && STATE.supabaseSession) {
    try {
      for (const m of STATE.team) {
        await db.upsertTeamMember(m);
      }
    } catch {}
  }

  renderAdminTeamTable();
  renderTeamShowcase();
  showToast("Reset team profiles to defaults");
}

// =========================================================
// KEYBOARD SHORTCUTS & BOOTSTRAP
// =========================================================
document.addEventListener("keydown", (e) => {
  const teamModal = document.getElementById("team-modal");
  if (teamModal && !teamModal.classList.contains("hidden")) {
    if (e.key === "Escape") closeTeamModal();
    if (e.key === "ArrowLeft") stepTeamModal(-1);
    if (e.key === "ArrowRight") stepTeamModal(1);
    return;
  }

  if (e.key === "Escape") {
    closeProjectModal();
    closeTeamEditModal();
    closeDrawer();
  }
});

document.addEventListener("DOMContentLoaded", async () => {
  updatePriceSimulator("preset");
  await initDataAndAuth();

  // Deep-link support (?project=PSG-ORD-2025-3712)
  const params = new URLSearchParams(window.location.search);
  const sharedProjectId = params.get("project");
  if (sharedProjectId) {
    const target = STATE.projects.find((p) => p.id === sharedProjectId);
    if (target) {
      showView("explorer");
      setTimeout(() => {
        if (STATE.map) STATE.map.flyTo([target.lat, target.lng], 15, { duration: 0.6 });
        openDrawer(target);
      }, 200);
    }
  }
});
