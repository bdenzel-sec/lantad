const map = L.map("map", {
  zoomControl: false,
  center: [14.6255, 121.1245],
  zoom: 12,
});

L.control.zoom({ position: "bottomright" }).addTo(map);

// Free map tile layers (no API key needed)
const streetLayer = L.tileLayer(
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
  {
    maxZoom: 20,
    attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
  }
);

const satelliteLayer = L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  {
    maxZoom: 19,
    attribution: "Tiles &copy; Esri",
  }
);

streetLayer.addTo(map);

// Street / Satellite switcher
const btnStreet = document.getElementById("btn-street");
const btnSatellite = document.getElementById("btn-satellite");

btnStreet.addEventListener("click", () => {
  if (map.hasLayer(satelliteLayer)) map.removeLayer(satelliteLayer);
  if (!map.hasLayer(streetLayer)) streetLayer.addTo(map);
  btnStreet.classList.add("active");
  btnSatellite.classList.remove("active");
});

btnSatellite.addEventListener("click", () => {
  if (map.hasLayer(streetLayer)) map.removeLayer(streetLayer);
  if (!map.hasLayer(satelliteLayer)) satelliteLayer.addTo(map);
  btnSatellite.classList.add("active");
  btnStreet.classList.remove("active");
});

// Fallback sample parcels if data/land_projects.json cannot be reached
const FALLBACK_PROJECTS = [
  {
    id: "antipolo-ridge",
    name: "Antipolo Ridge Parcel",
    location: "Cupang, Antipolo, Rizal",
    area: "1,250 sqm",
    price: "₱18,750,000",
    status: "Available",
    lat: 14.6255,
    lng: 121.1245,
    description: "Elevated corner lot with overlooking city views and concrete road access.",
  },
  {
    id: "marikina-valley-hub",
    name: "Valley Commercial Lot",
    location: "Marikina Heights, Metro Manila",
    area: "840 sqm",
    price: "₱29,400,000",
    status: "Reserved",
    lat: 14.6507,
    lng: 121.1165,
    description: "High-visibility frontage suited for mixed-use retail or boutique office development.",
  },
  {
    id: "quezon-city-lot",
    name: "Commonwealth Prime Parcel",
    location: "Quezon City, Metro Manila",
    area: "1,500 sqm",
    price: "₱45,000,000",
    status: "Available",
    lat: 14.676,
    lng: 121.0437,
    description: "Accessible commercial-residential lot near major transit corridors.",
  },
];

// App state
let allProjects = [];
let activeId = null;
const markersById = new Map();
const markerGroup = L.layerGroup().addTo(map);

const listEl = document.getElementById("project-list");
const countEl = document.getElementById("project-count");
const searchInput = document.getElementById("search-input");
const detailPanel = document.getElementById("detail-panel");
const detailContent = document.getElementById("detail-content");
const closeDetailBtn = document.getElementById("close-detail");

closeDetailBtn.addEventListener("click", () => {
  activeId = null;
  detailPanel.classList.add("hidden");
  updateActiveStyles();
});

searchInput.addEventListener("input", () => {
  const term = searchInput.value.trim().toLowerCase();
  const filtered = allProjects.filter((p) => {
    const haystack = `${p.name} ${p.location} ${p.status} ${p.description}`.toLowerCase();
    return haystack.includes(term);
  });
  render(filtered, false);
});

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Normalizes arrays, { projects: [...] }, or GeoJSON FeatureCollections
function normalizeProjects(raw) {
  let items = [];
  if (Array.isArray(raw)) {
    items = raw;
  } else if (raw && Array.isArray(raw.features)) {
    items = raw.features.map((f) => ({
      ...(f.properties || {}),
      lng: f.geometry?.coordinates?.[0],
      lat: f.geometry?.coordinates?.[1],
    }));
  } else if (raw && Array.isArray(raw.projects)) {
    items = raw.projects;
  } else if (raw && Array.isArray(raw.items)) {
    items = raw.items;
  } else if (raw && Array.isArray(raw.data)) {
    items = raw.data;
  }

  return items
    .map((item, index) => {
      const lat = Number(item.lat ?? item.latitude ?? item.coordinates?.lat);
      const lng = Number(item.lng ?? item.lon ?? item.longitude ?? item.coordinates?.lng);
      return {
        id: String(item.id ?? index),
        name: item.name ?? item.title ?? item.project_name ?? `Project ${index + 1}`,
        location: item.location ?? item.municipality ?? item.city ?? item.address ?? "",
        price: item.price ?? item.price_per_sqm ?? item.budget ?? "",
        area: item.area ?? item.size ?? item.lot_area ?? item.hectares ?? "",
        status: item.status ?? item.type ?? item.category ?? "",
        description: item.description ?? item.details ?? item.notes ?? "",
        lat,
        lng,
      };
    })
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
}

function createPillIcon(project, isActive) {
  const label = project.price ? `${project.name} · ${project.price}` : project.name;
  return L.divIcon({
    className: "pill-marker-wrapper",
    html: `<div class="map-pill ${isActive ? "active" : ""}">${escapeHtml(label)}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function updateActiveStyles() {
  document.querySelectorAll(".project-card").forEach((card) => {
    card.classList.toggle("active", card.dataset.id === activeId);
  });

  allProjects.forEach((p) => {
    const marker = markersById.get(p.id);
    if (marker) {
      marker.setIcon(createPillIcon(p, p.id === activeId));
      marker.setZIndexOffset(p.id === activeId ? 1000 : 0);
    }
  });
}

function selectProject(project) {
  activeId = project.id;
  updateActiveStyles();

  map.flyTo([project.lat, project.lng], Math.max(map.getZoom(), 15), {
    duration: 0.7,
  });

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${project.lat},${project.lng}`;

  detailContent.innerHTML = `
    <div class="detail-title">${escapeHtml(project.name)}</div>
    ${project.location ? `<div class="detail-sub">${escapeHtml(project.location)}</div>` : ""}
    ${project.description ? `<p class="detail-desc">${escapeHtml(project.description)}</p>` : ""}
    <div class="detail-grid">
      ${project.price ? `<div class="detail-stat"><span>Price</span>${escapeHtml(project.price)}</div>` : ""}
      ${project.area ? `<div class="detail-stat"><span>Area</span>${escapeHtml(project.area)}</div>` : ""}
      ${project.status ? `<div class="detail-stat"><span>Status</span>${escapeHtml(project.status)}</div>` : ""}
      <div class="detail-stat"><span>Coordinates</span>${project.lat.toFixed(4)}, ${project.lng.toFixed(4)}</div>
    </div>
    <div style="margin-top: 12px;">
      <a href="${directionsUrl}" target="_blank" rel="noopener" style="display:block;text-align:center;padding:9px 12px;border-radius:10px;background:#0071e3;color:#fff;font-size:13px;font-weight:600;text-decoration:none;">Open Directions</a>
    </div>
  `;
  detailPanel.classList.remove("hidden");
}

function render(projects, fitToBounds = false) {
  markerGroup.clearLayers();
  markersById.clear();
  listEl.innerHTML = "";
  countEl.textContent = `${projects.length} ${projects.length === 1 ? "project" : "projects"}`;

  if (!projects.length) {
    listEl.innerHTML = `<div class="project-meta" style="padding: 12px;">No matching projects found.</div>`;
    return;
  }

  const bounds = [];

  projects.forEach((project) => {
    const marker = L.marker([project.lat, project.lng], {
      icon: createPillIcon(project, project.id === activeId),
    }).addTo(markerGroup);

    marker.on("click", () => selectProject(project));
    markersById.set(project.id, marker);
    bounds.push([project.lat, project.lng]);

    const card = document.createElement("div");
    card.className = `project-card ${project.id === activeId ? "active" : ""}`;
    card.dataset.id = project.id;
    card.innerHTML = `
      <h2>${escapeHtml(project.name)}</h2>
      ${project.location ? `<div class="project-meta">${escapeHtml(project.location)}</div>` : ""}
      <div class="project-tags">
        ${project.price ? `<span class="tag">${escapeHtml(project.price)}</span>` : ""}
        ${project.area ? `<span class="tag">${escapeHtml(project.area)}</span>` : ""}
        ${project.status ? `<span class="tag">${escapeHtml(project.status)}</span>` : ""}
      </div>
    `;
    card.addEventListener("click", () => selectProject(project));
    listEl.appendChild(card);
  });

  if (fitToBounds && bounds.length) {
    map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
  }
}

async function initApp() {
  try {
    const res = await fetch("./data/land_projects.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const raw = await res.json();
    const parsed = normalizeProjects(raw);
    allProjects = parsed.length ? parsed : FALLBACK_PROJECTS;
    render(allProjects, true);
  } catch (err) {
    console.warn("Using fallback data because data/land_projects.json failed to load:", err);
    allProjects = FALLBACK_PROJECTS;
    render(allProjects, true);
  }
}

initApp();
