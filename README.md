# wp-autoflow ⚡   
 
> Production-ready full-stack WordPress AI SEO publisher and scheduler built with **React (Vite + Tailwind CSS)** and **Node.js (Express + Mongoose + AES-256 Crypto)**.

---

## 🚀 Key Features

1. **Dashboard & Publishing Queue**
   - Live status overview: *Queued*, *Generating*, *Ready to Schedule*, *Scheduled*, *Published*, *Failed*.
   - Filter by status and WordPress site, search by keyword or title.
   - Real-time polling when posts are in the `generating` stage.

2. **Bulk Keyword Importer**
   - Multi-line textarea for bulk SEO keyword input (e.g. from Ahrefs, SEMrush, or Google Sheets).
   - Dynamic site and category selector based on synced WordPress taxonomy.
   - Dual action: **"Add to Queue"** or **"Add to Queue & Generate All Now"**.
   - Word count and content volume estimation calculator.

3. **Blog Structure Templates**
   - Configure custom AI prompt architectures, target word counts (e.g. 1200–2500 words), and FAQ rules.
   - Pre-loaded with high-ranking pillar template; supports presets for Technical Tutorials, Review/Buyer Guides, and Pillar Content.

4. **WordPress Sites & Cryptographic Security**
   - Connect multiple WordPress installations via standard Application Passwords (`/wp-json/wp/v2`).
   - Built-in **"Test & Sync Categories"** validator to fetch categories before saving.
   - Sensitive credentials (WordPress passwords, Gemini API key, Pexels API key) are **AES-256-CBC encrypted at rest**.

5. **Split-Screen Post Preview & Scheduler Drawer**
   - **Left Pane:** Editable Title, URL slug, 160-character SEO meta description, category selector, featured image preview & custom URL input.
   - **Visual HTML vs Raw HTML Toggle:** Switch between a rendered responsive typography layout and a monospace code editor.
   - **Right Pane (Scheduler Panel):**
     - Local datetime picker with quick presets (`+1 Hour`, `Tomorrow 9:00 AM`, `Tomorrow 6:00 PM`).
     - **Live UTC Preview:** Shows exact `date_gmt` timestamp sent to the WordPress REST API for error-free timezone handling.
     - Actions: **"Schedule on WordPress"** (`future`), **"Publish to WordPress Now"** (`publish`), **"Save Draft Locally"**, **"Unschedule to Draft"**.

6. **Auto-Drip Bulk Scheduler Helper**
   - Stagger and schedule multiple ready articles onto WordPress in one click.
   - Configurable drip intervals: every 4h, 6h, 12h, 24h, or 48h.
   - Visual timeline breakdown showing exact local and UTC slots for each article.

---

## 🛠️ Tech Stack & Directory Structure

```
wp-autoflow/
├── server/                      # Node.js + Express Backend
│   ├── index.js                 # Server entry & Mongo connection fallback
│   ├── models/                  # Mongoose models (Site, BlogTemplate, PostJob, Settings)
│   ├── services/
│   │   ├── cryptoService.js     # AES-256-CBC encryption/decryption
│   │   ├── wordpressService.js  # WP REST API (test, media upload, post schedule)
│   │   └── aiService.js         # Gemini 2.5 Flash + fallback generator
│   └── routes/                  # REST API routes (sites, templates, jobs, settings)
│
└── client/                      # React + Vite + Tailwind CSS Frontend
    ├── src/
    │   ├── components/          # Sidebar, DashboardQueue, Importer, Templates, Preview, Scheduler
    │   ├── services/api.js      # Axios client
    │   ├── App.jsx              # Application state coordinator
    │   └── index.css            # Tailwind directives & article typography styling
    ├── vite.config.js           # Vite dev server with proxy to backend :5000
    └── tailwind.config.js       # Modern SaaS palette (#008080 teal, #0f172a slate, #f8fafc bg)
```

---

## ⚙️ Environment Variables

Create `server/.env`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/wp-autoflow
ENCRYPTION_SECRET=d8a4f91e3b6241a798c11e74f5a892b1
GEMINI_API_KEY=
PEXELS_API_KEY=
```

> **Zero Setup Requirement:** If an external MongoDB service is not detected on `MONGO_URI`, the server automatically spins up an in-memory MongoDB instance for instant out-of-the-box development and testing.

---

## 🏃 Running the Application

### 1. Start the Backend Server
```bash
cd server
npm install
npm start
# Server listens at http://localhost:5000
```

### 2. Start the Frontend Client
```bash
cd client
npm install
npm run dev
# Frontend accessible at http://localhost:5173
```
