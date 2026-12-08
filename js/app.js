const map = L.map("map", {
  zoomControl: false,
  center: [14.5764, 121.0851], // Pasig City / Metro Manila
  zoom: 13,
});

L.control.zoom({ position: "bottomright" }).addTo(map);

// 100% Free map tile layers (no API key required)
const streetLayer = L.tileLayer(
  "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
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

// Extracts coordinates from objects, [lat, lng] arrays, or "lat, lng" strings
function extractCoords(item) {
  let lat = item.lat ?? item.latitude ?? item.Latitude ?? item.LAT;
  let lng = item.lng ?? item.lon ?? item.longitude ?? item.Longitude ?? item.LNG ?? item.LON;

  const nested = item.coordinates ?? item.coords ?? item.position ?? item.geo ?? item.point;
  if ((lat == null || lng == null) && nested) {
    if (Array.isArray(nested) && nested.length >= 2) {
      // Handle [lat, lng] vs GeoJSON [lng, lat]
      const a = Number(nested[0]);
      const b = Number(nested[1]);
      if (Math.abs(a) <= 90 && Math.abs(b) > 90) {
        lat = a;
        lng = b;
      } else if (Math.abs(b) <= 90 && Math.abs(a) > 90) {
        lat = b;
        lng = a;
      } else {
        lat = a;
        lng = b;
      }
    } else if (typeof nested === "string" && nested.includes(",")) {
      const parts = nested.split(",").map((s) => Number(s.trim()));
      lat = parts[0];
      lng = parts[1];
    } else if (typeof nested === "object") {
      lat = nested.lat ?? nested.latitude;
      lng = nested.lng ?? nested.lon ?? nested.longitude;
    }
  }

  const parsedLat = lat === "" || lat === null ? NaN : Number(lat);
  const parsedLng = lng === "" || lng === null ? NaN : Number(lng);

  // Reject [0, 0] so missing coordinates don't pile up in the ocean
  if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng) || (parsedLat === 0 && parsedLng === 0)) {
    return null;
  }
  return { lat: parsedLat, lng: parsedLng };
}

function normalizeProjects(raw) {
  let items = [];
  if (Array.isArray(raw)) {
    items = raw;
  } else if (raw && Array.isArray(raw.features)) {
    items = raw.features.map((f) => ({
      ...(f.properties || {}),
      coordinates: f.geometry?.coordinates,
    }));
  } else if (raw && Array.isArray(raw.projects)) {
    items = raw.projects;
  } else if (raw && Array.isArray(raw.items)) {
    items = raw.items;
  } else if (raw && Array.isArray(raw.data)) {
    items = raw.data;
  }

  return items.map((item, index) => {
    const coords = extractCoords(item);
    return {
      id: String(item.id ?? index),
      name: item.name ?? item.title ?? item.project_name ?? `Project ${index + 1}`,
      location: item.location ?? item.municipality ?? item.city ?? item.address ?? "",
      price: item.price ?? item.price_per_sqm ?? item.amount ?? "",
      area: item.area ?? item.size ?? item.lot_area ?? item.hectares ?? "",
      status: item.status ?? item.type ?? item.category ?? "",
      description: item.description ?? item.details ?? item.notes ?? "",
      lat: coords ? coords.lat : null,
      lng: coords ? coords.lng : null,
    };
  });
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

  const hasCoords = Number.isFinite(project.lat) && Number.isFinite(project.lng);
  if (hasCoords) {
    map.flyTo([project.lat, project.lng], Math.max(map.getZoom(), 15), {
      duration: 0.7,
    });
  }

  const directionsUrl = hasCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${project.lat},${project.lng}`
    : "";

  detailContent.innerHTML = `
    <div class="detail-title">${escapeHtml(project.name)}</div>
    ${project.location ? `<div class="detail-sub">${escapeHtml(project.location)}</div>` : ""}
    ${project.description ? `<p class="detail-desc">${escapeHtml(project.description)}</p>` : ""}
    <div class="detail-grid">
      ${project.price ? `<div class="detail-stat"><span>Price</span>${escapeHtml(project.price)}</div>` : ""}
      ${project.area ? `<div class="detail-stat"><span>Area</span>${escapeHtml(project.area)}</div>` : ""}
      ${project.status ? `<div class="detail-stat"><span>Status</span>${escapeHtml(project.status)}</div>` : ""}
      <div class="detail-stat"><span>Coordinates</span>${hasCoords ? `${project.lat.toFixed(4)}, ${project.lng.toFixed(4)}` : "Not in JSON"}</div>
    </div>
    ${directionsUrl ? `<div style="margin-top: 12px;"><a href="${directionsUrl}" target="_blank" rel="noopener" style="display:block;text-align:center;padding:9px 12px;border-radius:10px;background:#0071e3;color:#fff;font-size:13px;font-weight:600;text-decoration:none;">Open Directions</a></div>` : ""}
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
    if (Number.isFinite(project.lat) && Number.isFinite(project.lng)) {
      const marker = L.marker([project.lat, project.lng], {
        icon: createPillIcon(project, project.id === activeId),
      }).addTo(markerGroup);

      marker.on("click", () => selectProject(project));
      markersById.set(project.id, marker);
      bounds.push([project.lat, project.lng]);
    }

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
    allProjects = normalizeProjects(raw);
    render(allProjects, true);
  } catch (err) {
    console.error("Failed to load data/land_projects.json:", err);
    listEl.innerHTML = `<div class="project-meta" style="padding: 12px;">Could not load data/land_projects.json.</div>`;
  }
}

initApp();
