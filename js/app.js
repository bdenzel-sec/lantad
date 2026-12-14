// =========================================================
// LANTAD — Main Application Logic (Supabase + Local Fallback)
// =========================================================

(function () {
  const LOCAL_PROJECTS_KEY = "lantad_projects_v2";
  const LOCAL_TEAM_KEY = "lantad_team_v2";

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
      image: "https://commons.wikimedia.org/wiki/Special:FilePath/San_Nicolas_Barangay_Hall,_Pasig_City,_Oct_2026.jpg?width=800",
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
      image: "https://commons.wikimedia.org/wiki/Special:FilePath/0234jfBarangay_Kapitolyo_San_Antonio_Pasig_City_Roads_Buildings_Landmarksfvf_06.jpg?width=800",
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
      image: "https://commons.wikimedia.org/wiki/Special:FilePath/0078jfKalawaan_Bambang_Bridge_River_Streets_Pasig_City_Riverfvf_26.jpg?width=800",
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
      image: "https://commons.wikimedia.org/wiki/Special:FilePath/1131Roads_Payatas_Bagong_Silangan_Quezon_City_Landmarks_11.jpg?width=800",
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
      image: "https://commons.wikimedia.org/wiki/Special:FilePath/Commonwealth,_Quezon_City,_1121_Metro_Manila,_Philippines_-_panoramio_(1).jpg?width=800",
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
      image: "https://commons.wikimedia.org/wiki/Special:FilePath/Pasig-manggahan-floodway-2013-01.JPG?width=800",
      sources: ["https://www.coa.gov.ph/reports/annual-audit-reports/"],
    },
  ];

  const DEFAULT_TEAM = [
    {
      key: "denzel",
      name: "Denzel Balbin",
      role: "Project Manager | UI/UX",
      badge: "TEAM LEAD",
      initials: "DB",
      photo: "./team-denzel.jpg",
      summary: "Leads product direction, interface architecture, and end-to-end visual design for the Lantad Land Purchase Price Checker.",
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
      summary: "Engineered the interactive geospatial map canvas and pin synchronization for Quezon City and Pasig City land records.",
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
      summary: "Supported frontend component styling, cross-device layout verification, and prototype usability checks.",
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
      role: "Member",
      badge: "CORE TEAM",
      initials: "DC",
      photo: "./team-dimart.jpg",
      summary: "Contributed to project prototyping and team reviews.",
      contributions: [
        "Participated in early prototype discussions and general testing.",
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
      summary: "Led project documentation, transparency disclosures, and end-to-end quality assurance across all prototype screens.",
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
      summary: "Compiled and structured public land-acquisition ordinances, parcel measurements, and benchmark rates.",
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
      summary: "Assisted with municipal procurement research, barangay location verification, and prototype review.",
      contributions: [
        "Supported data cross-checking for barangay names, parcel descriptions, and reference sources.",
        "Participated in end-to-end prototype walkthroughs to verify map pin accuracy and card details.",
        "Assisted with presentation preparation and final deployment readiness checks.",
      ],
      sortOrder: 6,
    },
  ];

  // Application State
  const state = {
    projects: [],
    team: [],
    selectedProjectId: null,
    isLiveSupabase: false,
    session: null,
    map: null,
    markersById: {},
  };

  // Formatting & Benchmark Helpers
  const pesoFmt = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  });

  const numFmt = new Intl.NumberFormat("en-PH", {
    maximumFractionDigits: 1,
  });

  function evaluateParcel(area, marketRate, declared) {
    const safeArea = Math.max(1, Number(area) || 1);
    const safeRate = Math.max(1, Number(marketRate) || 1);
    const safeDeclared = Math.max(0, Number(declared) || 0);

    const expected = safeArea * safeRate;
    const declaredRate = safeDeclared / safeArea;
    const diff = safeDeclared - expected;
    const variancePct = ((safeDeclared - expected) / expected) * 100;

    if (variancePct > 50) {
      return {
        expected,
        declaredRate,
        diff,
        variancePct,
        flagged: true,
        label: "High Overvaluation Flag",
        badgeClass: "badge-flag",
        pinColor: "#dc2626",
      };
    }
    if (variancePct < -40) {
      return {
        expected,
        declaredRate,
        diff,
        variancePct,
        flagged: true,
        label: "Low-Valuation Flag",
        badgeClass: "badge-low",
        pinColor: "#4f46e5",
      };
    }
    if (variancePct > 25 || variancePct < -25) {
      return {
        expected,
        declaredRate,
        diff,
        variancePct,
        flagged: false,
        label: "Moderate Variance Watch",
        badgeClass: "badge-warn",
        pinColor: "#d97706",
      };
    }
    return {
      expected,
      declaredRate,
      diff,
      variancePct,
      flagged: false,
      label: "Within Market Benchmark",
      badgeClass: "badge-fair",
      pinColor: "#16a34a",
    };
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Local Storage Helpers
  function loadLocalProjects() {
    try {
      const raw = localStorage.getItem(LOCAL_PROJECTS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(DEFAULT_PROJECTS));
    return [...DEFAULT_PROJECTS];
  }

  function saveLocalProjects(list) {
    try {
      localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function loadLocalTeam() {
    try {
      const raw = localStorage.getItem(LOCAL_TEAM_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    localStorage.setItem(LOCAL_TEAM_KEY, JSON.stringify(DEFAULT_TEAM));
    return [...DEFAULT_TEAM];
  }

  // Data Loading (Supabase Primary -> Local Fallback)
  async function loadAllData() {
    const db = window.LantadDB;
    if (db && db.isConfigured()) {
      try {
        const [projects, team] = await Promise.all([
          db.fetchProjects(),
          db.fetchTeamMembers(),
        ]);
        state.projects = projects.length ? projects : loadLocalProjects();
        state.team = team.length ? team : loadLocalTeam();
        state.isLiveSupabase = true;
        saveLocalProjects(state.projects);
        updateConnectionBadge();
        renderAll();
        return;
      } catch (err) {
        console.warn("Supabase fetch failed, falling back to localStorage:", err);
      }
    }

    state.projects = loadLocalProjects();
    state.team = loadLocalTeam();
    state.isLiveSupabase = false;
    updateConnectionBadge();
    renderAll();
  }

  function updateConnectionBadge() {
    const badge = document.getElementById("db-status-badge");
    const text = document.getElementById("db-status-text");
    if (!badge || !text) return;

    if (state.isLiveSupabase) {
      badge.className = "db-status-pill connected";
      text.textContent = "Supabase PostgreSQL Connected";
    } else {
      badge.className = "db-status-pill fallback";
      text.textContent = "Local Storage Fallback";
    }
  }

  // Auth State Management
  async function syncAuthSession() {
    const db = window.LantadDB;
    if (!db || !db.isConfigured()) return;

    try {
      const session = await db.getSession();
      applySessionUI(session);
      db.onAuthStateChange((_event, newSession) => {
        applySessionUI(newSession);
      });
    } catch (err) {
      console.warn("Auth session check error:", err);
    }
  }

  function applySessionUI(session) {
    state.session = session || null;
    const btnLogin = document.getElementById("btn-open-login");
    const btnAdmin = document.getElementById("btn-open-admin");
    const btnLogout = document.getElementById("btn-logout");
    const emailLabel = document.getElementById("admin-user-email");

    if (state.session && state.session.user) {
      btnLogin.classList.add("hidden");
      btnAdmin.classList.remove("hidden");
      btnLogout.classList.remove("hidden");
      if (emailLabel) emailLabel.textContent = state.session.user.email || "";
    } else {
      btnLogin.classList.remove("hidden");
      btnAdmin.classList.add("hidden");
      btnLogout.classList.add("hidden");
      if (emailLabel) emailLabel.textContent = "";
    }
  }

  // Navigation Tabs
  function switchView(viewName) {
    document.querySelectorAll(".view-section").forEach((el) => el.classList.add("hidden"));
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.nav === viewName);
    });

    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.remove("hidden");

    if (viewName === "explorer") {
      initMapIfNeeded();
      setTimeout(() => {
        if (state.map) {
          state.map.invalidateSize();
          fitAllMarkers();
        }
      }, 120);
    }
  }

  // KPIs
  function renderKPIs() {
    const totalCount = state.projects.length;
    let flaggedCount = 0;
    let totalDeclared = 0;
    let totalArea = 0;

    state.projects.forEach((p) => {
      const ev = evaluateParcel(p.area, p.marketRate, p.declared);
      if (ev.flagged) flaggedCount += 1;
      totalDeclared += Number(p.declared) || 0;
      totalArea += Number(p.area) || 0;
    });

    document.getElementById("kpi-total-count").textContent = totalCount;
    document.getElementById("kpi-flagged-count").textContent = flaggedCount;
    document.getElementById("kpi-total-declared").textContent = pesoFmt.format(totalDeclared);
    document.getElementById("kpi-total-area").textContent = `${numFmt.format(totalArea)} sq.m.`;
  }

  // Public Benchmark Simulator
  function updateSimulator() {
    const area = Number(document.getElementById("sim-area").value) || 0;
    const rate = Number(document.getElementById("sim-rate").value) || 0;
    const declared = Number(document.getElementById("sim-declared").value) || 0;

    const ev = evaluateParcel(area, rate, declared);
    const sign = ev.diff >= 0 ? "+" : "-";
    const pctSign = ev.variancePct >= 0 ? "+" : "";

    const badge = document.getElementById("sim-verdict-badge");
    badge.className = `badge ${ev.badgeClass}`;
    badge.textContent = ev.label;

    document.getElementById("sim-expected").textContent = pesoFmt.format(ev.expected);
    document.getElementById("sim-declared-rate").textContent = `${pesoFmt.format(ev.declaredRate)} / sq.m.`;
    document.getElementById("sim-diff").textContent = `${sign}${pesoFmt.format(Math.abs(ev.diff))}`;
    document.getElementById("sim-variance").textContent = `${pctSign}${ev.variancePct.toFixed(1)}%`;

    const ratio = rate > 0 ? (ev.declaredRate / rate).toFixed(2) : "0.00";
    document.getElementById("sim-explanation").textContent =
      `Declared unit cost is ${ratio}x the neighborhood benchmark rate (${pctSign}${ev.variancePct.toFixed(1)}% variance).`;
  }

  // Leaflet Map & Parcel Cards
  function initMapIfNeeded() {
    if (state.map || typeof L === "undefined") return;

    state.map = L.map("lantad-map").setView([14.62, 121.08], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(state.map);

    renderMapMarkers();
  }

  function getFilteredProjects() {
    const query = (document.getElementById("filter-search").value || "").trim().toLowerCase();
    const city = document.getElementById("filter-city").value;
    const status = document.getElementById("filter-status").value;

    return state.projects.filter((p) => {
      if (city !== "ALL" && p.city !== city) return false;
      const ev = evaluateParcel(p.area, p.marketRate, p.declared);
      if (status === "FLAGGED" && !ev.flagged) return false;
      if (status === "FAIR" && ev.flagged) return false;

      if (query) {
        const hay = `${p.id} ${p.title} ${p.barangay} ${p.city}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }

  function renderParcelList() {
    const container = document.getElementById("parcel-list");
    const filtered = getFilteredProjects();

    if (!filtered.length) {
      container.innerHTML = `<p style="font-size:0.86rem;color:var(--ink-muted);padding:1rem 0;">No land records match your active filters.</p>`;
      renderMapMarkers(filtered);
      return;
    }

    container.innerHTML = filtered
      .map((p) => {
        const ev = evaluateParcel(p.area, p.marketRate, p.declared);
        const pctSign = ev.variancePct >= 0 ? "+" : "";
        const selectedClass = p.id === state.selectedProjectId ? "selected" : "";
        return `
          <article class="parcel-card ${selectedClass}" data-project-id="${escapeHtml(p.id)}" tabindex="0">
            <div class="parcel-card-top">
              <span class="parcel-id mono">${escapeHtml(p.id)}</span>
              <span class="badge ${ev.badgeClass}">${escapeHtml(ev.label)}</span>
            </div>
            <div class="parcel-title">${escapeHtml(p.title)}</div>
            <div class="parcel-meta">
              <span>Brgy. ${escapeHtml(p.barangay)}, ${escapeHtml(p.city)}</span>
              <strong class="mono">${pesoFmt.format(p.declared)} (${pctSign}${ev.variancePct.toFixed(0)}%)</strong>
            </div>
          </article>
        `;
      })
      .join("");

    container.querySelectorAll(".parcel-card").forEach((card) => {
      card.addEventListener("click", () => selectParcel(card.dataset.projectId, true));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectParcel(card.dataset.projectId, true);
        }
      });
    });

    renderMapMarkers(filtered);
  }

  function renderMapMarkers(listOverride) {
    if (!state.map) return;

    Object.values(state.markersById).forEach((m) => state.map.removeLayer(m));
    state.markersById = {};

    const items = listOverride || getFilteredProjects();
    items.forEach((p) => {
      const ev = evaluateParcel(p.area, p.marketRate, p.declared);
      const marker = L.circleMarker([p.lat, p.lng], {
        radius: 10,
        fillColor: ev.pinColor,
        color: "#ffffff",
        weight: 2.5,
        opacity: 1,
        fillOpacity: 0.92,
      }).addTo(state.map);

      marker.bindTooltip(
        `<strong>${escapeHtml(p.id)}</strong><br/>Brgy. ${escapeHtml(p.barangay)}, ${escapeHtml(p.city)}<br/>Declared: ${pesoFmt.format(p.declared)}`,
        { direction: "top" }
      );

      marker.on("click", () => selectParcel(p.id, false));
      state.markersById[p.id] = marker;
    });
  }

  function fitAllMarkers() {
    if (!state.map) return;
    const markers = Object.values(state.markersById);
    if (!markers.length) return;
    const group = L.featureGroup(markers);
    state.map.fitBounds(group.getBounds().pad(0.22));
  }

  function selectParcel(projectId, panMap) {
    const project = state.projects.find((p) => p.id === projectId);
    if (!project) return;

    state.selectedProjectId = projectId;
    document.querySelectorAll(".parcel-card").forEach((el) => {
      el.classList.toggle("selected", el.dataset.projectId === projectId);
    });

    if (panMap && state.map) {
      state.map.flyTo([project.lat, project.lng], 15, { duration: 0.7 });
    }

    openParcelDrawer(project);
  }

  function openParcelDrawer(p) {
    const ev = evaluateParcel(p.area, p.marketRate, p.declared);
    const pctSign = ev.variancePct >= 0 ? "+" : "";

    document.getElementById("drawer-id").textContent = p.id;
    const imgEl = document.getElementById("drawer-img");
    imgEl.src = p.image || "./Pasig City Photo.jpg";
    imgEl.onerror = () => {
      imgEl.src = "./Pasig City Photo.jpg";
    };

    const badge = document.getElementById("drawer-badge");
    badge.className = `badge ${ev.badgeClass}`;
    badge.textContent = ev.label;

    document.getElementById("drawer-title").textContent = p.title;
    document.getElementById("drawer-location").textContent = `Barangay ${p.barangay}, ${p.city}`;
    document.getElementById("drawer-area").textContent = `${numFmt.format(p.area)} sq.m.`;
    document.getElementById("drawer-rate").textContent = `${pesoFmt.format(p.marketRate)} / sq.m.`;
    document.getElementById("drawer-expected").textContent = pesoFmt.format(ev.expected);
    document.getElementById("drawer-declared").textContent = pesoFmt.format(p.declared);
    document.getElementById("drawer-declared-rate").textContent = `${pesoFmt.format(ev.declaredRate)} / sq.m.`;
    document.getElementById("drawer-variance").textContent = `${pctSign}${ev.variancePct.toFixed(1)}%`;
    document.getElementById("drawer-coords").textContent = `${Number(p.lat).toFixed(4)}, ${Number(p.lng).toFixed(4)}`;

    const sourcesList = document.getElementById("drawer-sources");
    const sources = Array.isArray(p.sources) && p.sources.length ? p.sources : ["https://pasigcity.gov.ph/full-disclosure-portal"];
    sourcesList.innerHTML = sources
      .map(
        (url) =>
          `<li><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(url)}</a></li>`
      )
      .join("");

    document.getElementById("parcel-drawer").classList.remove("hidden");
  }

  // Team Grid
  function renderTeam() {
    const grid = document.getElementById("team-grid");
    grid.innerHTML = state.team
      .map((m) => {
        const isLead = m.badge === "TEAM LEAD";
        const contribs = (m.contributions || [])
          .map((c) => `<li>${escapeHtml(c)}</li>`)
          .join("");
        return `
          <article class="team-card">
            <div class="team-header">
              <div class="avatar-wrap">
                ${
                  m.photo
                    ? `<img src="${escapeHtml(m.photo)}" alt="${escapeHtml(m.name)}" onerror="this.remove();" />`
                    : ""
                }
                <span>${escapeHtml(m.initials)}</span>
              </div>
              <div>
                <h3 style="font-size:1rem;font-weight:800;">${escapeHtml(m.name)}</h3>
                <div class="team-role">${escapeHtml(m.role)}</div>
                <span class="team-badge ${isLead ? "lead" : ""}">${escapeHtml(m.badge)}</span>
              </div>
            </div>
            <p style="font-size:0.85rem;color:var(--ink-secondary);">${escapeHtml(m.summary)}</p>
            <ul class="contrib-list">${contribs}</ul>
          </article>
        `;
      })
      .join("");
  }

  // Admin Table & CRUD Operations
  function renderAdminTable() {
    const tbody = document.getElementById("admin-parcel-tbody");
    tbody.innerHTML = state.projects
      .map((p) => {
        const ev = evaluateParcel(p.area, p.marketRate, p.declared);
        return `
          <tr>
            <td class="mono">${escapeHtml(p.id)}</td>
            <td>${escapeHtml(p.title)}</td>
            <td>${escapeHtml(p.city)} (${escapeHtml(p.barangay)})</td>
            <td class="mono">${numFmt.format(p.area)} sq.m.</td>
            <td class="mono">${pesoFmt.format(p.declared)}</td>
            <td><span class="badge ${ev.badgeClass}">${escapeHtml(ev.label)}</span></td>
            <td style="white-space:nowrap;">
              <button type="button" class="btn btn-secondary btn-sm" data-edit-id="${escapeHtml(p.id)}">Edit</button>
              <button type="button" class="btn btn-danger btn-sm" data-del-id="${escapeHtml(p.id)}">Delete</button>
            </td>
          </tr>
        `;
      })
      .join("");

    tbody.querySelectorAll("[data-edit-id]").forEach((btn) => {
      btn.addEventListener("click", () => populateParcelForm(btn.dataset.editId));
    });
    tbody.querySelectorAll("[data-del-id]").forEach((btn) => {
      btn.addEventListener("click", () => handleDeleteParcel(btn.dataset.delId));
    });
  }

  function populateParcelForm(id) {
    const p = state.projects.find((item) => item.id === id);
    if (!p) return;

    document.getElementById("parcel-form-title").textContent = `Editing Record: ${p.id}`;
    document.getElementById("p-id").value = p.id;
    document.getElementById("p-city").value = p.city;
    document.getElementById("p-title").value = p.title;
    document.getElementById("p-barangay").value = p.barangay;
    document.getElementById("p-area").value = p.area;
    document.getElementById("p-lat").value = p.lat;
    document.getElementById("p-lng").value = p.lng;
    document.getElementById("p-rate").value = p.marketRate;
    document.getElementById("p-declared").value = p.declared;
    document.getElementById("p-image").value = p.image || "";
    document.getElementById("p-sources").value = (p.sources && p.sources[0]) || "";
  }

  function resetParcelForm() {
    document.getElementById("parcel-form-title").textContent = "Add New Land Acquisition Record";
    document.getElementById("admin-parcel-form").reset();
  }

  function showAdminFeedback(msg, isError = false) {
    const box = document.getElementById("admin-feedback");
    box.textContent = msg;
    box.className = `alert-box ${isError ? "alert-error" : "alert-success"}`;
    box.classList.remove("hidden");
    setTimeout(() => box.classList.add("hidden"), 4000);
  }

  async function handleSaveParcel(e) {
    e.preventDefault();
    const sourceVal = document.getElementById("p-sources").value.trim();
    const record = {
      id: document.getElementById("p-id").value.trim(),
      city: document.getElementById("p-city").value,
      title: document.getElementById("p-title").value.trim(),
      barangay: document.getElementById("p-barangay").value.trim(),
      area: Number(document.getElementById("p-area").value),
      lat: Number(document.getElementById("p-lat").value),
      lng: Number(document.getElementById("p-lng").value),
      marketRate: Number(document.getElementById("p-rate").value),
      declared: Number(document.getElementById("p-declared").value),
      image: document.getElementById("p-image").value.trim(),
      sources: sourceVal ? [sourceVal] : [],
    };

    const db = window.LantadDB;
    if (db && db.isConfigured() && state.session) {
      try {
        const saved = await db.upsertProject(record);
        const idx = state.projects.findIndex((x) => x.id === saved.id);
        if (idx >= 0) state.projects[idx] = saved;
        else state.projects.push(saved);

        state.isLiveSupabase = true;
        updateConnectionBadge();
        saveLocalProjects(state.projects);
        renderAll();
        resetParcelForm();
        showAdminFeedback(`Saved "${saved.id}" to Supabase PostgreSQL.`);
        return;
      } catch (err) {
        showAdminFeedback(`Supabase save error: ${err.message}`, true);
        return;
      }
    }

    const idx = state.projects.findIndex((x) => x.id === record.id);
    if (idx >= 0) state.projects[idx] = record;
    else state.projects.push(record);
    saveLocalProjects(state.projects);
    renderAll();
    resetParcelForm();
    showAdminFeedback(`Saved "${record.id}" to local browser storage.`);
  }

  async function handleDeleteParcel(id) {
    if (!confirm(`Delete land record "${id}"?`)) return;

    const db = window.LantadDB;
    if (db && db.isConfigured() && state.session) {
      try {
        await db.deleteProject(id);
        state.projects = state.projects.filter((p) => p.id !== id);
        saveLocalProjects(state.projects);
        renderAll();
        showAdminFeedback(`Deleted "${id}" from Supabase PostgreSQL.`);
        return;
      } catch (err) {
        showAdminFeedback(`Delete failed: ${err.message}`, true);
        return;
      }
    }

    state.projects = state.projects.filter((p) => p.id !== id);
    saveLocalProjects(state.projects);
    renderAll();
    showAdminFeedback(`Deleted "${id}" from local storage.`);
  }

  function renderAll() {
    renderKPIs();
    renderParcelList();
    renderTeam();
    renderAdminTable();
  }

  // Event Wiring
  function bindEvents() {
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.addEventListener("click", () => switchView(el.dataset.nav));
    });

    ["sim-city", "sim-area", "sim-rate", "sim-declared"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateSimulator);
    });

    document.getElementById("btn-sim-reset").addEventListener("click", () => {
      document.getElementById("sim-city").value = "Pasig City";
      document.getElementById("sim-area").value = 900;
      document.getElementById("sim-rate").value = 18000;
      document.getElementById("sim-declared").value = 40500000;
      updateSimulator();
    });

    ["filter-search", "filter-city", "filter-status"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderParcelList);
    });

    document.getElementById("btn-cam-all").addEventListener("click", fitAllMarkers);
    document.getElementById("btn-cam-pasig").addEventListener("click", () => {
      if (state.map) state.map.flyTo([14.562, 121.082], 14, { duration: 0.7 });
    });
    document.getElementById("btn-cam-qc").addEventListener("click", () => {
      if (state.map) state.map.flyTo([14.699, 121.098], 13, { duration: 0.7 });
    });

    document.getElementById("btn-close-drawer").addEventListener("click", () => {
      document.getElementById("parcel-drawer").classList.add("hidden");
    });

    // Staff Login Modal
    const loginModal = document.getElementById("login-modal");
    const adminModal = document.getElementById("admin-modal");

    document.getElementById("btn-open-login").addEventListener("click", () => {
      document.getElementById("login-error").classList.add("hidden");
      loginModal.classList.remove("hidden");
    });

    document.getElementById("btn-close-login").addEventListener("click", () => {
      loginModal.classList.add("hidden");
    });

    document.getElementById("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("login-email").value.trim();
      const password = document.getElementById("login-password").value;
      const errBox = document.getElementById("login-error");
      const submitBtn = document.getElementById("btn-login-submit");

      errBox.classList.add("hidden");
      submitBtn.disabled = true;
      submitBtn.textContent = "Signing in...";

      try {
        const db = window.LantadDB;
        if (!db || !db.isConfigured()) {
          throw new Error("Supabase URL or Publishable Key is not configured in js/supabase-client.js.");
        }
        const data = await db.signIn(email, password);
        applySessionUI(data.session);
        loginModal.classList.add("hidden");
        document.getElementById("login-form").reset();
        updateConnectionBadge();
        renderAdminTable();
        adminModal.classList.remove("hidden");
      } catch (err) {
        errBox.textContent = err.message || "Invalid staff credentials.";
        errBox.classList.remove("hidden");
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Sign In to Admin";
      }
    });

    document.getElementById("btn-open-admin").addEventListener("click", () => {
      updateConnectionBadge();
      renderAdminTable();
      adminModal.classList.remove("hidden");
    });

    document.getElementById("btn-close-admin").addEventListener("click", () => {
      adminModal.classList.add("hidden");
    });

    document.getElementById("btn-logout").addEventListener("click", async () => {
      const db = window.LantadDB;
      if (db && db.isConfigured()) {
        await db.signOut();
      }
      applySessionUI(null);
      adminModal.classList.add("hidden");
    });

    document.getElementById("admin-parcel-form").addEventListener("submit", handleSaveParcel);
    document.getElementById("btn-reset-parcel-form").addEventListener("click", resetParcelForm);
  }

  // Initialize
  document.addEventListener("DOMContentLoaded", async () => {
    bindEvents();
    updateSimulator();
    await syncAuthSession();
    await loadAllData();
  });
})();
