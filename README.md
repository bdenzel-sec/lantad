# Lantad

A public map of government land purchases in Quezon City and Pasig City. It compares each project's declared price per sq m with the market price in its barangay and flags unusual prices for review.

---

## Submission Links

| Item | Link |
| :--- | :--- |
| **Live site (Vercel)** | https://lantad.vercel.app |
| **GitHub repo** | https://github.com/bdenzel-sec/lantad |
| **Video demo** | https://drive.google.com/drive/folders/19cojv6J_sGrMfCBzyZtt1_MraCZ3WVfR |
| **Presentation deck** | https://drive.google.com/file/d/1IUTSV6hfamBSNs4wWj6QHoKdym5mIGUB/view?usp=drivesdk |
| **Written documentation** | https://docs.google.com/document/d/1cVl8uYoXif0yK4D1_wWGCMT7jjbUUEb_W_XbbNf8iGs/edit?usp=drivesdk |
| **Shared Drive folder** | https://drive.google.com/drive/folders/1XFcXt7Jhd-8AGt0UmCrur5lr0MAUNf0m |

---

## Project Overview and Scope

* **Problem:** Information on how local governments buy land is public, but it is scattered across ordinances, procurement notices, and news reports. It is hard for ordinary people to tell whether a price looks reasonable.
* **Intended users:** Citizens, journalists, and auditors.
* **Dataset:** The records combine enacted Pasig City ordinances (2025) with simulated Commission on Audit (COA) outlier cases for Quezon City. The Quezon City records are test scenarios, not real findings.

### In Scope
* Land purchases and lot acquisitions by Quezon City and Pasig City governments, covering six baseline barangays.
* A price check on each record, using the declared price, the lot area, and the barangay's market rate.
* An interactive map, filters, an inspection drawer with source links, a What-If Price Simulator, and a staff Admin page.

### Out of Scope
* Construction progress and project implementation.
* Building or construction contracts that are not land purchases.
* Deciding whether a purchase was legal or proper.

### Benchmark Rule
* $\text{Price per sq m} = \text{Declared Price} \div \text{Lot Area}$
* $\text{Ratio} = \text{Declared Price} \div (\text{Lot Area} \times \text{Market Rate per sq m})$

| Ratio | Status |
| :--- | :--- |
| $0.5\times$ to $2.0\times$ | Within Market Range |
| Below $0.5\times$ or above $2.0\times$ | Flagged for Review |

> **Transparency Note:** A flag means the price is unusually far from the market rate and deserves a closer look. It is not proof of wrongdoing.

---

## System Architecture and Data Flow

Lantad has four tiers:

1. **Frontend:** `index.html`, `css/styles.css`, `css/ux.css`, and `js/app.js` (state, benchmark engine, simulator, map markers, and admin UI).
2. **Integration:** `js/supabase-client.js` exposes `window.LantadDB`. It wraps the Supabase SDK and maps camelCase JS fields to snake_case database columns.
3. **Backend:** Supabase provides PostgreSQL 15, a PostgREST API, and Auth with row-level security (RLS). Everyone can read; only authenticated staff can write.
4. **Hosting and Map:** Leaflet.js with OpenStreetMap tiles, deployed on Vercel from the `main` branch.

### Request Flow

```text
Browser UI (app.js) <-> LantadDB (supabase-client.js) <-> Supabase (PostgREST + Auth) <-> PostgreSQL
       |
       +--> localStorage cache
```

### Data Loading Order
1. On startup, the app fetches records from Supabase and caches them in `localStorage`.
2. If Supabase is unreachable, it loads the cached records from `localStorage`.
3. If storage is empty, it loads `data/land_projects.json`, then the built-in `DEFAULT_PROJECTS` seed in `js/app.js`.
4. Each record is cleaned and checked against the $0.5\times\text{–}2.0\times$ rule.

---

## Feature Walkthrough and Error Handling

| View | What it does |
| :--- | :--- |
| **Landing / KPIs** | Shows total projects, within-range count, flagged count, and total declared value. Clicking a KPI opens the Map Explorer pre-filtered. Quick links open Quezon City, Pasig, or both. |
| **What-If Price Simulator** | Sliders and inputs for lot area, market rate, and declared price show the ratio live. Presets: *Pasig Normal ($1.00\times$)*, *QC Flagged High ($3.20\times$)*, and *Pasig Flagged Low ($0.30\times$)*. |
| **Map Explorer** | Green pins for within-range records and red pins for flagged ones. Hovering a list card highlights its pin. Includes city and status filters, search, sorting, and CSV export. |
| **Inspection Drawer** | Shows area, market rate, price per sq m, acceptable price band, ratio, status, coordinates, site photo, and source links. *"Copy link"* creates a `?project=` deep link. |
| **About / Team** | Explains the project and showcases the seven team members with portraits, roles, and key contributions. |
| **Staff Login** | Staff sign in with Supabase Auth. Wrong credentials show an error alert. |
| **Admin** | Add, edit, and delete records with a live flag preview and barangay quick-fill presets. Includes batch price checks, JSON import/export/reset, and a Team Profiles manager. A header badge shows whether edits go to Supabase or local fallback storage. |

**Error Handling:** Wrong login details show an error alert. Empty search results display a *"No matching projects"* message. Toast notifications confirm actions such as sign-in and saved changes. If Supabase is blocked or offline, the app falls back to `localStorage` and the Admin header shows *"Local Storage Fallback Mode"*.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | HTML5, CSS3, and vanilla JavaScript (ES6+), with no build step |
| **Map** | Leaflet.js on OpenStreetMap tiles, using circle markers |
| **Backend & Database** | Supabase: PostgreSQL 15, PostgREST, row-level security (RLS) |
| **Authentication** | Supabase Auth (JWT staff sessions) |
| **Client Integration** | Supabase JS SDK v2 |
| **Offline Fallback** | `localStorage`, `data/land_projects.json`, and built-in seed data |
| **Source Control** | Git and GitHub |
| **Hosting** | Vercel (auto-deployed from `main`) |

---

## Folder Structure

```text
lantad/
├── index.html
├── README.md
├── css/
│   ├── styles.css
│   └── ux.css
├── js/
│   ├── app.js
│   └── supabase-client.js
├── data/
│   └── land_projects.json
├── supabase/
│   └── migrations/
│       └── second_pass_schema.sql
├── docs/
│   └── notes.md
└── *.jpg (team member & site location photos)
```


---

## Database

The schema and RLS policies are defined in `supabase/migrations/second_pass_schema.sql`.

* **`public.land_projects`:** `id`, `title`, `city`, `barangay`, `lat`, `lng`, `area`, `market_rate`, `declared`, `image`, `sources`, `created_at`, `updated_at`.
* **`public.team_members`:** `key`, `name`, `role`, `badge`, `initials`, `photo`, `summary`, `contributions`, `sort_order`, `updated_at`.
* **Policies:** Public read (`SELECT`) for everyone. `INSERT`, `UPDATE`, and `DELETE` only for authenticated staff.

### Demo Credentials (Prototype Only)
* **Email:** `admin@lantad.ph`
* **Password:** `lantad2026`

> If Supabase is blocked on your network, these credentials work through the offline `localStorage` fallback. Use a real Supabase staff account for live cloud sync.

---

## Local Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/bdenzel-sec/lantad.git
   cd lantad
   ```
2. *(Optional)* To connect your own Supabase instance, execute `supabase/migrations/second_pass_schema.sql` in the Supabase SQL Editor and set your project URL and anon key in `js/supabase-client.js`. If skipped, the app runs automatically using `data/land_projects.json` and `localStorage`.
3. Open the folder with a local static server (such as VS Code **Live Server** or `npx serve .`) and open the local URL in your browser.

---

## Deployment

The site is deployed on Vercel (`https://lantad.vercel.app`) and updates automatically when changes are merged into the `main` branch. Production URLs are added to the Supabase Authentication URL configuration so staff login works. Work is developed on feature branches and merged through pull requests.

---

## Known Limitations and Future Work

### Limitations
* Market rates are curated manually for each barangay. They are not synced in real time with official BIR zonal tables and may become outdated.
* Quezon City records are simulated audit cases, and map pins represent approximate barangay/site coordinates.
* Edits made offline stay in `localStorage` and do not automatically sync back to Supabase when the connection returns.
* Some Philippine ISPs block `.supabase.co` unless encrypted DNS (such as `1.1.1.1` or `8.8.8.8`) is enabled.
* All staff accounts currently share the same full add, edit, and delete permissions.
* The price check compares declared price per square meter only; it does not account for lot shape, condition, improvements, or post-acquisition land use.

### Proposed Improvements
* Automated ingestion from BIR zonal valuation tables and PhilGEPS award notices.
* A two-way offline sync queue for `localStorage` edits.
* A custom-domain reverse proxy for Supabase traffic to avoid ISP DNS blocks.
* Role-based access control (Encoder, Reviewer, Admin) with an audit log.
* Lot boundary polygons from NAMRIA or LGU cadastral data instead of circle markers.

---

## Team

| Member | Role |
| :--- | :--- |
| **Denzel Balbin** | Project Manager \| UI/UX \| Frontend \| Backend |
| **Jomari Academia** | Map Integration \| Presentation Lead |
| **Tristan Aragon** | Video Editor |
| **Dimart Cebuano** | Backend Developer \| Lead Video Editor |
| **Zhereline Manalo** | Documentation & Quality Assurance \| Demo Production Assistant |
| **Brayden Naral** | Public Records Researcher \| Presentation Support |
| **Gian Parilla** | Presentation Support |

---

## Appendix: Repository, API & Supporting Documents

### Source Code Repository & Supporting System Documents
- **GitHub Source Code Repository:** [bdenzel-sec/lantad](https://github.com/bdenzel-sec/lantad)
- **Live Production Deployment (Vercel):** [lantad.vercel.app](https://lantad.vercel.app/)
- **Database Schema & RLS Migration SQL:** [`supabase/migrations/second_pass_schema.sql`](https://github.com/bdenzel-sec/lantad/blob/main/supabase/migrations/second_pass_schema.sql)
- **Supabase Client & API Wrapper (`window.LantadDB`):** [`js/supabase-client.js`](https://github.com/bdenzel-sec/lantad/blob/main/js/supabase-client.js)
- **Baseline & Fallback Land Dataset (JSON):** [`data/land_projects.json`](https://github.com/bdenzel-sec/lantad/blob/main/data/land_projects.json)
- **Project README & Setup Guide:** [`README.md`](https://github.com/bdenzel-sec/lantad/blob/main/README.md)
- **Developer & Architecture Notes:** [`notes/notes.md`](https://github.com/bdenzel-sec/lantad/blob/main/notes/notes.md)
- **Shared Google Drive Folder (Deck, Video, Docs):** [Google Drive Folder](https://drive.google.com/drive/folders/1XFcXt7Jhd-8AGt0UmCrur5lr0MAUNf0m)

### API Documentation & External References
- **Supabase REST API (PostgREST) & Database Documentation:** [Supabase API Docs](https://supabase.com/docs/guides/api)
- **Supabase Auth & Row-Level Security (RLS) Documentation:** [Supabase RLS Docs](https://supabase.com/docs/guides/database/postgres/row-level-security)
- **Leaflet.js Interactive Map API Documentation:** [Leaflet Reference](https://leafletjs.com/reference.html)
- **OpenStreetMap Tile Usage & Attribution Guidelines:** [OpenStreetMap Copyright](https://www.openstreetmap.org/copyright)
- **Vercel Deployment & Environment Variables Documentation:** [Vercel Docs](https://vercel.com/docs)
- **Public Data Sources:** Pasig City 2025 Land Acquisition Ordinances (Ordinance No. 26, s. 2025; Ordinance No. 37-12, s. 2025) & Simulated Quezon City COA Audit Test Cases
