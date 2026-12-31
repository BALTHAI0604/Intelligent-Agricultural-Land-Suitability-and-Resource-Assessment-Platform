# Intelligent Agricultural Land Suitability and Resource Assessment Platform

A bilingual (Tamil / English), full-stack decision-support platform for farmers, agricultural students and extension officers. It combines a trained Random Forest crop model, explainable rule-based land suitability scoring, live weather data, GIS land records and downloadable PDF assessment reports.

> **Academic project note:** This is a final-year AIML project. The crop model is trained on a public dataset, and the suitability score is a transparent rule-based index. Neither output is a guarantee of field success. Always confirm important decisions with a soil test and a qualified agricultural officer.

### Tech stack

| Layer | Technologies |
| --- | --- |
| 🖥️ Frontend | React 18, Vite 5, Tailwind CSS 3, React Router 6, Recharts, react-leaflet, i18next/react-i18next |
| ⚙️ Backend | FastAPI, SQLAlchemy 2, Pydantic 2, PyJWT, bcrypt, scikit-learn |
| 🗄️ Database | PostgreSQL 14+, SQLAlchemy ORM, Alembic migrations |
| 🤖 ML | scikit-learn `RandomForestClassifier` (joblib) |
| 🌦️ Weather | Open-Meteo live forecast API |
| 📄 PDF | Playwright + Chromium, embedded Noto Sans Tamil |
| 🌐 i18n | Tamil (default) and English with instant switching |

### Live deployment (Railway, verified)

| Item | URL / Status |
| --- | --- |
| GitHub repository | https://github.com/BALTHAI0604/Intelligent-Agricultural-Land-Suitability-and-Resource-Assessment-Platform |
| **Live frontend (React, primary URL)** | **https://intelligent-agricultural-land-suitability.up.railway.app** |
| Live frontend (legacy URL, kept active) | https://frontend-production-9d0cf853.up.railway.app |
| Live backend API (FastAPI) | https://intelligent-agricultural-land-suitability-and-re-production.up.railway.app/api |
| Swagger docs | https://intelligent-agricultural-land-suitability-and-re-production.up.railway.app/docs |
| Health check | https://intelligent-agricultural-land-suitability-and-re-production.up.railway.app/api/health |
| PostgreSQL | Connected (Railway Postgres service `c71f2134-...`, status Online, volume attached; backend health reports `"database":"ok"`) |

### Screenshots

| Home | Farmer Dashboard (English) | Land Management (English) | Farmer Dashboard (Tamil) |
| --- | --- | --- | --- |
| ![Home](docs/screenshots/home.png) | ![Dashboard (English)](docs/screenshots/dashboard_en.png) | ![Land Management (English)](docs/screenshots/lands_en.png) | ![Dashboard (Tamil)](docs/screenshots/dashboard_ta.png) |

### Tech stack badges

[![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38BDF8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-336791?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?logo=scikit-learn&logoColor=white)](https://scikit-learn.org)
[![Leaflet](https://img.shields.io/badge/Leaflet-8AD151?logo=leaflet&logoColor=white)](https://leafletjs.com)
[![i18next](https://img.shields.io/badge/i18next-FF4D00?logo=i18next&logoColor=white)](https://www.i18next.com)
[![Playwright](https://img.shields.io/badge/Playwright-6C63FF?logo=playwright&logoColor=white)](https://playwright.dev)
[![Railway](https://img.shields.io/badge/Railway-FF5A5F?logo=railway&logoColor=white)](https://railway.app)
[![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)](https://www.python.org)
[![Node.js](https://img.shields.io/badge/Node.js-68A063?logo=node.js&logoColor=white)](https://nodejs.org)

## 0. Abstract, main idea, objectives and domain

**Abstract:** A bilingual (Tamil/English), full-stack decision-support platform that combines a real Random Forest crop model, explainable rule-based land suitability scoring, live weather data, GIS land records and downloadable PDF reports.

**Main idea:** Farmers and agricultural officers can register, record land and field data, run soil/climate/water/plant/suitability analyses, and act on real, user-specific results in their preferred language.

**Domain:** Agriculture, crop recommendation, soil fertility, climate and water resource assessment, GIS mapping and farmer decision support.

**Problem statement:** Farmers in Tamil Nadu and across India record scattered land, soil, climate, water and crop data in paper registers or scattered apps. Common problems are: (1) no single place to keep land records with coordinates, area and soil/irrigation details; (2) no trustworthy crop advice — suitability rules and a real Random Forest model exist but are not combined into one explainable result per land; (3) no live weather linkage, so climate and water assessments are manual guesses; (4) no farmer-facing reports or guidance in their own language; (5) no way to compare assessments or keep an auditable history.

**Proposed solution:** A bilingual (Tamil/English) web platform with JWT-secured accounts, per-user land records, rule-based soil/climate/water/suitability scoring, a real scikit-learn Random Forest crop model combined with documented crop-specific agronomic rules in a 95-plant catalog, live Open-Meteo weather, Leaflet/OpenStreetMap GIS, a farmer dashboard, assessment history, bilingual PDF reports and a guidance library — all driven by real computed values, never fabricated ones.

**Objectives:**
- Provide real ML crop predictions and clearly separate ML-supported from rule-based-only plants (no fabricated results).
- Keep suitability scoring explainable and separate from classification confidence.
- Support Tamil and English for static, dynamic and backend-generated content.
- Preserve user data isolation and secure JWT authentication.
- Generate bilingual PDFs with correct Tamil text shaping.

---

## 1. Project identity

| Item | Value |
| --- | --- |
| Official title | **Intelligent Agricultural Land Suitability and Resource Assessment Platform** |
| Short brand shown in the UI | AgriLand Intelligence |
| Languages | Tamil (default) and English |
| Frontend | React 18 + Vite 5 + Tailwind CSS 3 + React Router 6 + Recharts + react-leaflet |
| Backend | FastAPI + SQLAlchemy 2 + Pydantic 2 + PyJWT + bcrypt |
| Database | PostgreSQL (10 tables, Alembic migrations included) |
| Machine learning | scikit-learn RandomForestClassifier (22 trained crops, 7 features) + agronomic rules for 95 catalog plants |
| Weather | Open-Meteo live forecast API (with explicit source and timestamp) |
| Reports | Server-rendered HTML → PDF with Playwright and embedded Noto Sans Tamil |
| Tests | pytest (backend/API/PDF) and Vitest (frontend/i18n) |

Tamil Nadu is used as a **regional convenience** for district lists and Tamil-language guidance. It is **not** part of the project title.

---

## 2. Features

### User-facing
- **18 pages:** Home, About, Login, Register, Dashboard, Land Management, Soil Analysis, Climate Analysis, Water Assessment, Crop Recommendation, Land Suitability, GIS Map, Guidance, History, Reports, Profile, Settings, Contact.
- **Tamil-first UI** with instant language switching. Language is saved in `localStorage` and in the user profile.
- **JWT authentication** with registration, login, protected routes and password change.
- **Land records** with district, taluk, village, coordinates, area, soil type, irrigation source, slope, elevation and optional drawn boundary.
- **Soil assessment** from farmer-entered soil-test values (N, P, K, pH, moisture, organic carbon, soil type) with fertility score, nutrient findings and bilingual suggestions.
- **Climate assessment** with live Open-Meteo weather or manual values. Source, fetch time and the fact that weather is not a long-term climate record are shown.
- **Water assessment** combining reported availability, irrigation source, irrigation method, rainfall and soil moisture into a score and shortage-risk level.
- **AI Plant & Crop Recommendation (hybrid):** up to 10 genuinely suitable plants from an expandable 95-plant bilingual catalog across 14 categories (cereals, millets, pulses, vegetables, fruits, oilseeds, commercial, plantation, spices, medicinal, flowering, trees, fodder, other). **22 plants are ML-supported** (Random Forest probability influences ranking only when the land's soil/climate is in the model's training distribution); **73 plants are rule-based only** and are explicitly labelled as such, never shown as ML predictions. Each result shows suitability score, bilingual reason, season, water/soil requirements, growing instructions and limiting factors. Includes a searchable “View All Plants” catalog and a per-plant suitability check against a registered land. Language switching never changes ranking (all payloads carry both English and Tamil text).
- **Land suitability** as a separate, explainable rule-based score with category, weighted breakdown, limitations, improvements and per-crop feature profile.
- **GIS map** with OpenStreetMap tiles, markers, click-to-pick coordinates and suitability categories.
- **History** of every assessment, filterable by land.
- **PDF reports** in Tamil or English with farmer/land details, assessments, crop recommendations, suitability, charts, suggestions, data sources and limitations.
- **Guidance library** with practical bilingual advice.
- **Dashboard** built from the signed-in user's real records, with respectful empty states for new accounts.

### Engineering
- REST API with Swagger UI at `/docs`.
- Per-user data isolation on every land and assessment endpoint.
- Request validation with readable field errors.
- Central error handling and CORS configuration.
- Alembic migrations for all 10 tables (including the additive `plants` catalog migration) with idempotent seeding.
- Backend and frontend automated tests.
- Windows-friendly setup instructions and deployment configs for Railway.

### The 13 modules

1. User Authentication — registration, login/logout, JWT, profile, password change.
2. Land Management — create/edit/delete lands with district, taluk, village, coordinates, area, soil type, irrigation source and optional boundary.
3. Soil Analysis — N/P/K, pH, moisture, organic carbon, fertility score, nutrient findings and bilingual suggestions.
4. Climate Analysis — Open-Meteo live data or manual entry, source and timestamp, suitability.
5. Water Resource Assessment — availability, irrigation source/method, rainfall, soil moisture, score and shortage-risk level.
6. AI Plant & Crop Recommendation — hybrid Random Forest + agronomic rules over an expandable 95-plant catalog (22 ML-supported, 73 rule-based-only), up to 10 suitable plants, catalog search/filter, specific-plant suitability check and bilingual guidance.
7. Land Suitability — separate rule-based score, categories, breakdown, limitations and improvements.
8. GIS Mapping — Leaflet/OpenStreetMap, markers, click-to-pick coordinates, optional boundary and suitability colors.
9. Farmer Dashboard — user-specific stats, charts and real records.
10. Agricultural Guidance — bilingual practical advice.
11. Assessment History — view, search, filter, compare, download and delete records.
12. PDF Report Generation — bilingual PDF with farmer/land details, assessments, crops, suitability, charts and suggestions.
13. Bilingual Language Support — Tamil default, instant switching and dynamic translation of backend results.

---

## 3. Screens and routes

| Route | Page | Access |
| --- | --- | --- |
| `/` | Home | Public |
| `/about` | About | Public |
| `/login` | Login | Public |
| `/register` | Register | Public |
| `/guidance` | Guidance | Public |
| `/contact` | Contact | Public |
| `/dashboard` | Dashboard | Signed in |
| `/lands` | Land Management | Signed in |
| `/soil` | Soil Analysis | Signed in |
| `/climate` | Climate Analysis | Signed in |
| `/water` | Water Assessment | Signed in |
| `/crops` | Crop Recommendation | Signed in |
| `/suitability` | Land Suitability | Signed in |
| `/map` | GIS Map | Signed in |
| `/history` | History | Signed in |
| `/reports` | Reports | Signed in |
| `/profile` | Profile | Signed in |
| `/settings` | Settings | Signed in |

---

## 4. Architecture

```mermaid
flowchart LR
    U[Farmer / Student / Officer] -->|Tamil or English| FE[React SPA on Railway]
    FE -->|HTTPS + JWT| API[FastAPI on Railway]
    API --> DB[(PostgreSQL)]
    API --> ML[Random Forest model<br/>crop_model.joblib]
    API --> WX[Open-Meteo API]
    API --> PDF[Playwright + Chromium<br/>Noto Sans Tamil]
    FE --> OSM[OpenStreetMap tiles]
    PDF --> F[PDF report download]
```

Detailed architecture, ER diagram, algorithms and test evidence are in [`docs/project_documentation.md`](docs/project_documentation.md).

---

## 5. Folder structure

```text
Agriculture_Platform/
├── backend/
│   ├── alembic/                  # migration environment + schema versions
│   ├── app/
│   │   ├── assets/fonts/         # Noto Sans Tamil for PDF reports
│   │   ├── data/                 # plants_seed.json (95 bilingual plants)
│   │   ├── ml_model/             # trained model + metadata (committed)
│   │   ├── models/               # 10 SQLAlchemy ORM models
│   │   ├── routers/              # auth, lands, soil, climate, water, crops,
│   │   │                         # plants, suitability, dashboard, history,
│   │   │                         # reports, guidance, meta
│   │   ├── schemas/              # Pydantic request/response models
│   │   ├── services/             # ML, soil, climate, water, suitability,
│   │   │                         # plant_catalog, plant_context,
│   │   │                         # plant_recommendation, guidance, summary, PDF
│   │   ├── config.py             # environment settings
│   │   ├── database.py
│   │   ├── errors.py
│   │   ├── main.py
│   │   └── security.py
│   ├── tests/                    # pytest suite
│   ├── .env.example
│   ├── alembic.ini
│   ├── requirements.txt
│   ├── Dockerfile                 # container image for Railway
│   └── train_model.py
├── dataset/
│   ├── crop_recommendation.csv   # 2200 rows, 22 crops
│   └── README.md                 # source, usage and limitations
├── docs/
│   ├── deployment_guide.md
│   ├── project_documentation.md
│   └── screenshots/              # README screenshots (home, dashboard, land management)
├── frontend/
│   ├── public/
│   │   └── plants/               # 14 local category SVG illustrations
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── locales/              # en.json, ta.json
│   │   ├── pages/                # all 18 pages
│   │   ├── services/api.js
│   │   ├── test/                 # Vitest tests
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── i18n.js
│   │   └── main.jsx
│   ├── .env.example
│   ├── .dockerignore
│   ├── package.json
│   ├── Dockerfile                 # container image for Railway
│   └── vite.config.js
├── .gitignore
├── README.md
```

---

## 6. Machine learning

### Dataset
- File: `dataset/crop_recommendation.csv`
- Source: public crop recommendation dataset (Harvestify / Kaggle distribution); see `dataset/README.md`.
- Rows: 2,200 (100 per crop), 22 crops, no missing values.
- Features: `N`, `P`, `K`, `temperature`, `humidity`, `ph`, `rainfall`.
- Target: `label` (crop).

### Training
- Script: `backend/train_model.py`
- Model: `RandomForestClassifier` with 300 trees.
- Split: 80/20 stratified — 1,760 train / 440 test rows.
- Artifacts: `crop_model.joblib` and `metadata.json` (metrics, confusion matrix, crop feature profiles, dataset notes).

### Verified metrics (from `metadata.json`)

| Metric | Value |
| --- | --- |
| Test accuracy | 0.9932 |
| Macro precision | 0.9935 |
| Macro recall | 0.9932 |
| Macro F1 | 0.9932 |
| 5-fold CV accuracy | 0.9950 ± 0.0033 |

**Important:** this is a clean, balanced, low-noise educational dataset. High test accuracy does **not** mean 99% success in real fields. The UI states this beside every prediction.

### Crops supported by the model
apple, banana, blackgram, chickpea, coconut, coffee, cotton, grapes, jute, kidneybeans, lentil, maize, mango, mothbeans, mungbean, muskmelon, orange, papaya, pigeonpeas, pomegranate, rice, watermelon.

**Training-distribution caveat:** the dataset uses seasonal rainfall totals (roughly 50–180 mm), while live Open-Meteo rainfall is a 7-day value. A 7-day rainfall reading is therefore **never** treated as a seasonal total; irrigation and water records drive water adequacy. ML probabilities are used only for crops whose soil/climate features fall within the learned per-crop training range (`_ml_in_distribution`), and only as a capped additive ranking boost. This prevents off-distribution real land inputs from collapsing onto nearest training clusters (the root cause of repetitive Coffee/Apple output).

### Hybrid AI Plant & Crop Recommendation system

| Count | Meaning |
| --- | --- |
| **95** | Total bilingual plants in the expandable PostgreSQL `plants` catalog (14 categories) |
| **22** | **ML-supported plants** — present in the Random Forest training dataset; RF probability may influence ranking only when the land is in-distribution |
| **73** | **Rule-based-only plants** — assessed with documented, crop-specific agronomic ranges (TNAU/ICAR/FAO-style general guidelines) and irrigation/season/elevation/slope checks; explicitly labelled "rule-based", never presented as ML predictions |

Category breakdown: cereals 5, millets 7, pulses 9, vegetables 14, fruits 14, oilseeds 6, commercial 4, plantation 6, spices 7, medicinal 5, flowering 5, trees 5, fodder 4, other 4.

The catalog is stored in `plants` and seeded idempotently from `backend/app/data/plants_seed.json`; adding a new plant is a data addition, not a model retrain. Rule-based suitability uses weighted component scores for pH, temperature, humidity, rainfall, N/P/K, soil type, water supply, slope, elevation and season, with a minimum suitable score of 74 and critical-factor thresholds. Suitability scores are **agronomic rule scores**, not ML probabilities, and no accuracy figure is claimed for the rule-based portion.

### Explainable standalone land suitability (separate from ML)
- Weights: **soil 35%**, **climate 30%**, **water 25%**, **geography 10%**.
- Categories: **S1 ≥ 80**, **S2 ≥ 65**, **S3 ≥ 50**, **N < 50**.
- Comparison uses real per-crop quantiles (p10–p90) learned from the training data.
- Output includes score breakdown, limitations, improvements, profile used, method note and disclaimer.

---

## 7. Weather and GIS data

- **Weather:** Open-Meteo forecast API with current temperature, relative humidity, rainfall and a 7-day rainfall series. The UI shows `Open-Meteo (open-meteo.com)`, fetch time and a note that weather is not a long-term climate norm. If the API is unavailable, manual entry is available.
- **GIS:** OpenStreetMap tiles with proper attribution. Coordinates can be typed or picked on the map; an optional boundary can be drawn and stored as GeoJSON.

---

## 8. Database schema

Ten tables with foreign keys and timestamps:

1. `users`
2. `lands`
3. `soil_assessments`
4. `climate_assessments`
5. `water_assessments`
6. `crop_recommendations` (retains legacy `recommended_crops.crops` for dashboard/history/PDF compatibility)
7. `suitability_assessments`
8. `reports`
9. `user_preferences`
10. `plants` (expandable bilingual catalog with agronomic ranges and `ml_supported` flag)

All land child tables reference `lands.id` with `ON DELETE CASCADE`. Every query filters by the authenticated user.

```mermaid
erDiagram
    USERS ||--o{ LANDS : owns
    USERS ||--|| USER_PREFERENCES : has
    LANDS ||--o{ SOIL_ASSESSMENTS : has
    LANDS ||--o{ CLIMATE_ASSESSMENTS : has
    LANDS ||--o{ WATER_ASSESSMENTS : has
    LANDS ||--o{ CROP_RECOMMENDATIONS : has
    LANDS ||--o{ SUITABILITY_ASSESSMENTS : has
    LANDS ||--o{ REPORTS : has

    USERS {
        int id PK
        string full_name
        string email UK
        string mobile_number
        string state
        string district
        string village
        string hashed_password
        string preferred_language
        bool is_active
        datetime created_at
        datetime updated_at
    }

    USER_PREFERENCES {
        int id PK
        int user_id FK
        string language
        json extra
        datetime created_at
    }

    LANDS {
        int id PK
        int user_id FK
        string land_name
        string state
        string district
        string taluk
        string village
        float latitude
        float longitude
        float land_area
        string area_unit
        string soil_type
        string irrigation_source
        string previous_crop
        float land_slope
        float elevation
        json boundary_geojson
        datetime created_at
        datetime updated_at
    }

    SOIL_ASSESSMENTS {
        int id PK
        int land_id FK
        float nitrogen
        float phosphorus
        float potassium
        float ph
        float moisture
        string soil_type
        float organic_carbon
        float fertility_score
        string fertility_class
        text notes
        json result_json
        datetime created_at
    }

    CLIMATE_ASSESSMENTS {
        int id PK
        int land_id FK
        float temperature
        float humidity
        float rainfall
        string season
        string weather_source
        bool is_manual
        datetime fetched_at
        json result_json
        datetime created_at
    }

    WATER_ASSESSMENTS {
        int id PK
        int land_id FK
        string water_availability
        string irrigation_source
        float rainfall
        float soil_moisture
        string irrigation_method
        float water_quantity_liters
        float score
        string risk_level
        text notes
        json result_json
        datetime created_at
    }

    CROP_RECOMMENDATIONS {
        int id PK
        int land_id FK
        float nitrogen
        float phosphorus
        float potassium
        float temperature
        float humidity
        float ph
        float rainfall
        json recommended_crops
        string model_name
        float model_accuracy
        text note
        datetime created_at
    }

    SUITABILITY_ASSESSMENTS {
        int id PK
        int land_id FK
        string crop_name
        float overall_score
        string category
        float soil_score
        float climate_score
        float water_score
        json limitations
        json improvements
        json result_json
        datetime created_at
    }

    REPORTS {
        int id PK
        int land_id FK
        string report_type
        string language
        string file_path
        json payload_json
        datetime created_at
    }
```


---

## 9. API overview

Base URL: `/api` — interactive docs: `http://127.0.0.1:8000/docs` (production: `https://intelligent-agricultural-land-suitability-and-re-production.up.railway.app/docs`)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Get JWT |
| GET | `/auth/me` | Current profile |
| PUT | `/auth/profile` | Update profile |
| PUT | `/auth/preferences` | Save language/preferences |
| PUT | `/auth/password` | Change password |
| GET/POST | `/lands` | List/create land |
| GET/PUT/DELETE | `/lands/{id}` | Read/update/delete land |
| GET/POST | `/lands/{id}/soil-assessments` | Soil history/create |
| GET | `/weather` | Live Open-Meteo data |
| GET/POST | `/lands/{id}/climate-assessments` | Climate history/create |
| GET/POST | `/lands/{id}/water-assessments` | Water history/create |
| GET | `/crops/catalog` | Supported crops |
| GET | `/model-info` | Metrics and metadata |
| GET | `/plants` | Search/filter the 95-plant catalog (`search`, `category`, `ml_supported`, `limit`, `offset`) |
| GET | `/plants/categories` | Bilingual categories with counts and ML/rule totals |
| GET | `/plants/{plant_key}` | Single plant details (EN/TA) |
| GET | `/plant-system-info` | ML availability and real ML-vs-rule-based counts |
| GET/POST | `/lands/{id}/crop-recommendations` | Legacy crop history/predict |
| POST | `/lands/{id}/plant-recommendations` | Hybrid recommendation (up to 10 suitable plants, EN/TA payload) |
| POST | `/lands/{id}/plants/{plant_key}/suitability` | Check one specific plant against a registered land |
| GET/POST | `/lands/{id}/suitability-assessments` | Suitability history/score |
| GET | `/dashboard` | User dashboard data |
| GET | `/history` | Combined assessment history |
| GET | `/reports` | List reports |
| POST | `/lands/{id}/reports` | Create report |
| GET | `/reports/{id}/download` | Download PDF |
| GET | `/guidance` | Bilingual guidance |
| GET | `/meta` | Districts, soil types, seasons, crops |
| GET | `/health` | DB + model status |

---

## 10. Local setup on Windows (PowerShell)

### Prerequisites
- Python 3.11+ (tested with the project virtual environment)
- Node.js 20+ (tested with Node 24)
- PostgreSQL 14+ (tested with PostgreSQL 16)

### 10.1 Database
Create a database named `agriculture`, then set `DATABASE_URL` in `backend/.env`.

```powershell
# Example with a local PostgreSQL on port 5432
cd C:\Users\Balthai\chatbots\Agriculture_Platform\backend
Copy-Item .env.example .env
notepad .env
```

Set at minimum:

```ini
ENVIRONMENT=development
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/agriculture
SECRET_KEY=replace-with-a-long-random-secret
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Generate a secret:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

### 10.2 Backend

```powershell
cd C:\Users\Balthai\chatbots\Agriculture_Platform\backend
.\venv\Scripts\python.exe -m alembic upgrade head
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

If `venv` is missing, create and activate it first:

```powershell
cd C:\Users\Balthai\chatbots\Agriculture_Platform\backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Verify: <http://127.0.0.1:8000/api/health> and <http://127.0.0.1:8000/docs>

### 10.3 Frontend

```powershell
cd C:\Users\Balthai\chatbots\Agriculture_Platform\frontend
Copy-Item .env.example .env
& "C:\Program Files\nodejs\npm.cmd" install
& "C:\Program Files\nodejs\npm.cmd" run dev
```

Open <http://127.0.0.1:5173>.

> On Windows, invoke npm as `& "C:\Program Files\nodejs\npm.cmd"` if PowerShell blocks `npm.ps1`.

### 10.4 Optional: retrain the model

```powershell
cd C:\Users\Balthai\chatbots\Agriculture_Platform\backend
.\venv\Scripts\python.exe train_model.py
```

---

## 11. Tests

### Backend

```powershell
cd C:\Users\Balthai\chatbots\Agriculture_Platform\backend
.\venv\Scripts\python.exe -m pytest -q
```

PDF generation test (requires Edge/Chrome or Playwright Chromium):

```powershell
$env:RUN_PDF_TEST='1'
.\venv\Scripts\python.exe -m pytest -q
Remove-Item Env:RUN_PDF_TEST
```

### Frontend

```powershell
cd C:\Users\Balthai\chatbots\Agriculture_Platform\frontend
& "C:\Program Files\nodejs\npm.cmd" test
& "C:\Program Files\nodejs\npm.cmd" run build
```

### Verified results in this build
- Backend: **20 passed, 1 skipped** (PDF test skipped unless enabled); PDF test passes with `RUN_PDF_TEST=1`.
- Frontend: **5 passed** across 2 test files (translation key parity, no empty strings, instant language switching, title translation).
- Production build: **succeeded** (Vite, 2,337 modules).
- Browser end-to-end: register → add land → soil → climate → water → crop recommendation → suitability → report creation → PDF download; `/history` showed all 5 records in Tamil and English. Tamil PDF verified as `%PDF-1.4`, 3 pages, 642,151 bytes with Tamil text present. English PDF verified as `%PDF-1.4`, 2 pages, 376,158 bytes with the project title and limitations present.

---

## 12. Deployment

A complete step-by-step guide is in [`docs/deployment_guide.md`](docs/deployment_guide.md). Summary:

1. Push the project to GitHub as `BALTHAI0604/Intelligent-Agricultural-Land-Suitability-and-Resource-Assessment-Platform`.
2. On **Railway**, create three services from the same repository: **PostgreSQL** (add the `DATABASE_URL` from the service settings), **backend** (set Root Directory to `backend`) and **frontend** (set Root Directory to `frontend`).
3. Backend environment variables: `DATABASE_URL`, `SECRET_KEY` (generate one, e.g. with `python -c "import secrets; print(secrets.token_urlsafe(48))"`), `CORS_ORIGINS` (the frontend Railway URL, e.g. `https://your-frontend.up.railway.app`).
4. Frontend environment variable: `VITE_API_URL` (the backend Railway URL, e.g. `https://your-backend.up.railway.app/api`).
5. Redeploy both services, then run the smoke test: open the frontend URL, sign in, and confirm the Dashboard, `/history` and a PDF report all load.

> Railway instances spin down when idle, so the first request may take a few seconds. PDF generation needs a Chromium browser; install Playwright Chromium in the backend service image or set `BROWSER_EXECUTABLE` to an installed browser.

### Live production (verified)

- **GitHub:** https://github.com/BALTHAI0604/Intelligent-Agricultural-Land-Suitability-and-Resource-Assessment-Platform
- **Frontend (primary, project-based):** https://intelligent-agricultural-land-suitability.up.railway.app — HTTPS/TLS 1.3, Let's Encrypt `*.up.railway.app` certificate, no browser security warnings.
- **Frontend (legacy, retained):** https://frontend-production-9d0cf853.up.railway.app
- **Backend API:** https://intelligent-agricultural-land-suitability-and-re-production.up.railway.app/api
- **CORS allowed origins:** both frontend URLs above (set via backend `CORS_ORIGINS`).
- **Swagger:** https://intelligent-agricultural-land-suitability-and-re-production.up.railway.app/docs
- **Health:** `GET /api/health` returns `status=ok`, `database=ok`, model available (22 classes, accuracy 0.993182).
- **PostgreSQL:** Railway Postgres service connected; backend uses `DATABASE_URL` (internal Railway URL). Status Online.

**Build-fix note (Railway "Railpack failed to prepare the build"):** The original failure was caused by the default Railpack builder being used against the monorepo root. Fixed by configuring each service to use its existing Dockerfile with the correct root directory (`frontend` / `backend`) via `serviceInstanceUpdate` (rootDirectory + dockerfilePath). Backend Dockerfile also updated to install Playwright Chromium system dependencies explicitly (the Debian-slim `--with-deps` fallback broke on stale Ubuntu package names). Frontend Dockerfile bakes `VITE_API_URL` as an `ARG`+`ENV` so Vite inlines the production API URL at build time. No `railway.toml` files were added.

---

## 13. Security

- Passwords hashed with bcrypt; never stored or logged in plain text.
- JWT bearer tokens with expiry.
- `SECRET_KEY` from environment only; production refuses to start without it.
- Protected frontend routes and backend per-user filtering.
- Pydantic validation for all inputs, including coordinate, pH, moisture and password rules.
- `.env` ignored by Git; only `.env.example` is committed.
- CORS limited to configured origins, plus the backend's origin regex allows `https://*.railway.app`.

---

## 14. Limitations

- Only **22 of the 95 catalog plants** have labelled Random Forest training data; the other **73 are rule-based-only** and are explicitly marked as such. They are assessed using general published agronomic ranges (TNAU/ICAR/FAO-style guidelines), not local field trials or a trained classifier, and no ML accuracy is claimed for them.
- The model was trained on a clean, balanced educational dataset (100 rows per crop), with seasonal rainfall totals; live 7-day rainfall is not treated as seasonal, and off-distribution inputs do not receive an ML ranking boost. High test accuracy (0.9932) is not a field-performance guarantee.
- Plants outside the 95-entry catalog, local landraces, and region-specific pest/disease or market factors are not covered; missing data is reported rather than invented.
- Soil analysis depends on farmer-entered soil-test values; without a test, values are estimates.
- Weather is live forecast data, not a long-term climate norm, and Open-Meteo availability depends on network access.
- Suitability is a rule-based decision-support index, not a laboratory land-capability classification.
- Water quantity is recorded but not converted into an irrigation schedule.
- Tamil PDF rendering depends on the bundled font and an installed Chromium/Edge browser.
- Railway instances may spin down when idle; the first request may take a few seconds. PDF generation needs a Chromium browser (Playwright Chromium or `BROWSER_EXECUTABLE`).
- The verification environment had no PostgreSQL server; end-to-end API checks used a temporary SQLite database. The project configuration still targets PostgreSQL.

---

## 15. Future work

- Expand the `plants` catalog with additional verified regional crops and locally validated agronomic ranges; retrain the ML model only when reliable labelled field data exists for new classes.
- Train and compare additional models (XGBoost, gradient boosting) with field-collected data.
- Add soil-test OCR and offline-first mobile support.
- Integrate groundwater and canal release data.
- Add farmer-to-officer messaging and multi-user organisations.
- Add satellite NDVI and yield-history layers to the GIS.
- Add automated accessibility and load testing.

---

## 16. Credits

- Crop dataset: Harvestify / Kaggle community distribution (see `dataset/README.md`).
- Rule-based plant ranges: general published agronomic guidance (TNAU/ICAR/FAO-style), documented per plant in `backend/app/data/plants_seed.json`.
- Weather: [Open-Meteo](https://open-meteo.com/).
- Maps: [OpenStreetMap](https://www.openstreetmap.org/) contributors.
- Tamil font: Noto Sans Tamil (SIL Open Font License, see `backend/app/assets/fonts/OFL.txt`).
- Built with React, FastAPI, PostgreSQL, scikit-learn, Playwright, Tailwind CSS and Recharts.
