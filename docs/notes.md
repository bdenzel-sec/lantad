# Lantad — Project & Development Notes

## 1. Architecture & Design Decisions
- **Zero-Build Static Frontend:** Built with vanilla HTML, CSS, and JavaScript (`index.html`, `css/`, `js/app.js`) so the app runs fast on low-bandwidth connections and deploys cleanly on Vercel without bundler overhead.
- **Mapping Stack:** Uses **Leaflet.js** with **OpenStreetMap** tiles to render interactive parcel pins color-coded by benchmark status (Green = Within Market Range, Red = Flagged for Review, Gray = Not Yet Checked).
- **Backend & Security:** Powered by **Supabase** (PostgreSQL 15, PostgREST, Auth) via `js/supabase-client.js` (`window.LantadDB`). Row-Level Security (RLS) allows public `SELECT` access on `land_projects` and `team_members` while restricting `INSERT`, `UPDATE`, and `DELETE` operations to authenticated staff accounts.

## 2. Benchmark Formula & Thresholds
- **Effective Price per sq m:** `Declared Purchase Price ÷ Lot Area (sq m)`
- **Benchmark Ratio:** `Effective Price per sq m ÷ Barangay Market Rate (₱/sq m)`
- **Automated Classification:**
  - **Within Market Range (`0.5x – 2.0x`):** Price aligns with expected neighborhood variance.
  - **Flagged for Review (`< 0.5x` or `> 2.0x`):** Signals a significant price outlier that warrants public or audit verification (not legal proof of wrongdoing).

## 3. Dataset Provenance & Transparency Notes
- **Pasig City Records:** Sourced from actual 2025 Pasig City ordinances and public land acquisition notices (`PSG-ORD-2025-*`, `PSG-RES-2025-*`).
- **Quezon City Records:** Marked with `[Simulated Audit Case]` (`TEST-QC-*`) and created strictly as demonstration test cases to illustrate outlier detection.
- **Market Rates:** Hand-curated baseline zonal/market rates (`₱/sq m`) across 6 sample barangays in Quezon City and Pasig City for prototype benchmarking.

## 4. Resilience & Offline Fallback Flow
Because some local ISPs intermittently block `.supabase.co` domains via DNS, Lantad implements a 3-step resilient data loader:
1. **Live Database:** Attempts to fetch records from Supabase and caches the response in `localStorage`.
2. **Static JSON Fallback:** If Supabase is unreachable or unconfigured, loads `data/land_projects.json` and displays a **Local Storage Fallback Mode** badge.
3. **In-Memory Fallback:** Falls back to `DEFAULT_PROJECTS` inside `js/app.js` if both network and JSON fetches fail.

## 5. Local Development & Testing Notes
- Always run the project through a local HTTP server (e.g., VS Code Live Server, `npx serve .`, or `python -m http.server 8000`) rather than opening `index.html` via `file://` so `fetch('data/land_projects.json')` is not blocked by browser CORS policies.
- Production secrets (`SUPABASE_URL` and `SUPABASE_ANON_KEY`) are stored in Vercel Environment Variables and excluded from version control.

## 6. Development Milestones
- **Phase 1 — Database & Auth:** Created `land_projects` and `team_members` tables (`supabase/migrations/second_pass_schema.sql`), configured RLS policies, and set up staff authentication.
- **Phase 2 — Map Explorer & Drawer:** Implemented city/status filtering, search, CSV export, and the slide-over inspection drawer with ordinance source links.
- **Phase 3 — What-If Price Simulator:** Built interactive sliders and presets (`Pasig Normal 1.00x`, `QC Flagged High 3.20x`, `Pasig Flagged Low 0.30x`) for real-time ratio testing.
- **Phase 4 — Admin Repository & Deployment:** Added staff CRUD controls, batch price verification, JSON import/export, offline cache sync, and Vercel production deployment (`https://lantad.vercel.app/`).
