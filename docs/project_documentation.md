# Project Documentation

## Intelligent Agricultural Land Suitability and Resource Assessment Platform

**A bilingual AI decision-support system for agricultural land, soil, climate, water and crop assessment**

| Field | Details |
| --- | --- |
| Project type | Final-year Artificial Intelligence and Machine Learning project |
| Application area | Smart agriculture / decision support |
| Languages | Tamil (default) and English |
| Frontend | React 18, Vite 5, Tailwind CSS 3, React Router 6, Recharts, react-leaflet |
| Backend | FastAPI, SQLAlchemy 2, Pydantic 2, PyJWT, bcrypt |
| Database | PostgreSQL 16 with 9 tables and Alembic migration |
| Machine learning | scikit-learn RandomForestClassifier (300 trees, 22 crops) |
| Weather | Open-Meteo live forecast API |
| Reports | Playwright (Chromium) + Noto Sans Tamil |
| Deployment | Railway (frontend + backend + PostgreSQL) |

---

## 1. Abstract

Farmers make high-impact decisions — which crop to sow, how to interpret a soil test, whether water is sufficient, and which land is suitable for a chosen crop — with information scattered across soil cards, weather apps, extension leaflets and personal experience. Existing single-purpose apps rarely combine these data sources, explain their reasoning, or support Tamil properly.

This project builds an **Intelligent Agricultural Land Suitability and Resource Assessment Platform** that unifies land records, soil assessment, live weather, water assessment, a trained Random Forest crop recommender, an explainable rule-based suitability index, GIS visualisation and bilingual PDF reports. The platform is a complete full-stack system: a React single-page application, a FastAPI REST backend with JWT authentication, a PostgreSQL database with nine related tables, a trained and persisted scikit-learn model, and automated tests.

The crop model is trained on a public 2,200-row, 22-crop dataset and achieved a held-out test accuracy of 0.9932 (macro F1 0.9932, 5-fold CV 0.9950 ± 0.0033). These figures are reported with the important caveat that the dataset is clean and balanced, so accuracy is not a guarantee of field success. Land suitability is deliberately **not** produced by the ML model; it is a separate, transparent weighted rule-based score (soil 35%, climate 30%, water 25%, geography 10%) with categories S1/S2/S3/N. This separation makes the system explainable and academically defensible.

The application supports Tamil and English across the interface, validation messages, advice and PDFs. It retrieves real weather from Open-Meteo with source and timestamp, uses OpenStreetMap for GIS, and produces farmer-friendly PDF assessment reports. The result is a deployable, testable and documented platform that demonstrates the complete AIML project lifecycle: data preparation, model training and evaluation, API design, database modelling, bilingual UI engineering, testing and cloud deployment.

---

## 2. Problem statement

Agricultural decisions are often made with incomplete, fragmented or poorly understood information.

1. **Soil test cards are hard to interpret.** Farmers receive N, P, K, pH and organic carbon values but may not know whether those values are low, optimal or high for a planned crop.
2. **Weather and climate are conflated.** A seven-day forecast is useful for irrigation timing, but it is not a long-term climate suitability assessment. Many tools blur this distinction.
3. **Water advice is generic.** Recommendations rarely combine water availability, irrigation source, irrigation method and rainfall into a clear risk level.
4. **Crop recommendations are often opaque.** A list of crops without probabilities, model context or limitations encourages over-trust.
5. **Land suitability is confused with crop prediction.** ML classification answers “which crop is statistically likely for these values”; it does not answer “how suitable is this land for a chosen crop, and why?”
6. **Language is a barrier.** Many farmers in Tamil Nadu are more comfortable with Tamil, yet technical tools are often English-only, and Tamil text can break in PDFs.
7. **Data is scattered.** Land details, soil records, weather, water notes and reports live in separate places or on paper.
8. **Student projects often stop at a notebook.** A real platform needs authentication, a database, validation, a connected frontend, tests and deployment — not just a model with a hard-coded demo.

---

## 3. Proposed solution

The platform provides one account-based workspace where a farmer can:

1. Register and add one or more land parcels with location, area, soil type and irrigation details.
2. Record soil-test values and receive a fertility score, nutrient findings and practical suggestions.
3. Fetch live weather for the land coordinates (or enter values manually) and save a climate assessment.
4. Record water availability, source, irrigation method and rainfall to obtain a water score and shortage-risk level.
5. Request a top-3 crop recommendation from a real trained Random Forest model.
6. Score a chosen crop with an explainable rule-based suitability index, including limitations and improvements.
7. View all land parcels on a GIS map with suitability colours.
8. Review complete assessment history.
9. Generate a bilingual PDF report for a land parcel.
10. Switch between Tamil and English at any time.

The design deliberately separates four kinds of output:

| Output | Method | What it answers |
| --- | --- | --- |
| Soil fertility | Rule-based nutrient and pH scoring | How healthy is the soil sample? |
| Climate assessment | Rule-based scoring of temperature, humidity, rainfall | How favourable are the current conditions? |
| Crop recommendation | Supervised ML (Random Forest) | Which crops are statistically probable for these values? |
| Land suitability | Weighted rule-based index using crop profiles | How suitable is this land for a chosen crop, and why? |

---

## 4. Objectives

### Primary objectives
1. Train, evaluate and persist a crop recommendation model using a public dataset.
2. Build a complete full-stack platform with authentication, database persistence and a connected bilingual UI.
3. Implement an explainable rule-based land suitability assessment distinct from ML prediction.
4. Integrate real weather data with clear source and timestamp.
5. Provide GIS visualisation of land parcels and suitability.
6. Generate Tamil and English PDF reports with correct Unicode rendering.
7. Test backend, API, frontend and language switching.
8. Provide deployment configuration and documentation.

### Secondary objectives
- Show honest limitations and empty states rather than fabricated statistics.
- Protect user data with hashed passwords, JWT and per-user filtering.
- Make the application usable on Windows with PowerShell-friendly instructions.

---

## 5. Scope

### In scope
- 18 application pages.
- 9 database tables with foreign keys and timestamps.
- 22-crop Random Forest model.
- Rule-based soil, climate, water and suitability services.
- Live Open-Meteo weather.
- OpenStreetMap GIS.
- Bilingual Tamil/English UI and PDFs.
- REST API with Swagger documentation.
- Automated backend and frontend tests.
- Railway deployment configuration.

### Out of scope
- Real-time IoT sensor integration.
- Satellite imagery analysis or NDVI.
- Direct government database integration.
- Online payments or market-price forecasting.
- Agronomic laboratory certification.
- Native Android/iOS applications.
- Automatic irrigation control.

---

## 6. Literature and technical background

The project draws on four established areas:

1. **Machine learning for crop recommendation.** Random Forests are an ensemble of decision trees that reduce overfitting by averaging many trees. They handle nonlinear feature interactions, require little preprocessing and provide class probabilities, which are useful for showing top-3 recommendations. The public crop recommendation dataset is widely used in educational ML work and contains N, P, K, temperature, humidity, pH and rainfall.
2. **Land suitability assessment.** The FAO land suitability framework classifies land as highly suitable (S1), moderately suitable (S2), marginally suitable (S3) or not suitable (N). This project implements a simplified, transparent weighted index inspired by that idea rather than a full FAO field survey.
3. **Explainable AI.** A crop probability alone is insufficient. The platform adds model metadata, feature profiles, limitations and disclaimers, and keeps the rule-based suitability score separate from the ML output.
4. **Bilingual human-computer interaction.** Tamil Unicode requires a font that supports the script. For web pages, Noto Sans Tamil is loaded; for PDFs, the font is embedded in the report HTML and rendered by Chromium.

---

## 7. System architecture

```mermaid
flowchart TB
    subgraph Client["Client — React SPA (Railway)"]
        UI[18 pages<br/>Tamil + English]
        I18N[i18next<br/>localStorage + profile]
        MAP[react-leaflet<br/>OpenStreetMap]
        API_CLIENT[Axios API client<br/>JWT interceptor]
        UI --> I18N
        UI --> MAP
        UI --> API_CLIENT
    end

    subgraph Server["Server — FastAPI (Railway)"]
        AUTH[Auth router<br/>JWT + bcrypt]
        LAND[Land router]
        ASSESS[Soil / Climate / Water<br/>routers]
        CROP[Crop recommendation router]
        SUIT[Suitability router]
        REPORT[Report router]
        DASH[Dashboard / History<br/>Guidance / Meta]
        SERVICES[Service layer]
        ML[ML service<br/>RandomForest]
        PDF[PDF service<br/>Playwright]
        AUTH --> SERVICES
        LAND --> SERVICES
        ASSESS --> SERVICES
        CROP --> SERVICES
        SUIT --> SERVICES
        REPORT --> PDF
        REPORT --> SERVICES
        DASH --> SERVICES
        SERVICES --> ML
    end

    DB[(PostgreSQL 16<br/>9 tables)]
    WX[Open-Meteo API]
    CHROME[Chromium / Edge]
    OSM[OpenStreetMap tiles]

    API_CLIENT -->|HTTPS JSON + Bearer token| AUTH
    SERVICES --> DB
    SERVICES --> WX
    PDF --> CHROME
    MAP --> OSM
```

### Request flow for a full assessment

```mermaid
sequenceDiagram
    actor Farmer
    participant UI as React UI
    participant API as FastAPI
    participant DB as PostgreSQL
    participant ML as Random Forest
    participant WX as Open-Meteo
    participant PDF as Chromium

    Farmer->>UI: Register / login
    UI->>API: POST /auth/register or /auth/login
    API->>DB: Create/read user
    API-->>UI: JWT
    Farmer->>UI: Add land
    UI->>API: POST /lands
    API->>DB: Insert land
    Farmer->>UI: Enter soil test
    UI->>API: POST /lands/{id}/soil-assessments
    API->>DB: Save soil assessment
    Farmer->>UI: Fetch weather
    UI->>API: GET /weather?lat&lon
    API->>WX: Current + 7-day forecast
    WX-->>API: Weather JSON
    API-->>UI: Weather + source + timestamp
    Farmer->>UI: Save climate assessment
    UI->>API: POST /lands/{id}/climate-assessments
    API->>DB: Save climate assessment
    Farmer->>UI: Assess water
    UI->>API: POST /lands/{id}/water-assessments
    API->>DB: Save water assessment
    Farmer->>UI: Get crop recommendation
    UI->>API: POST /lands/{id}/crop-recommendations
    API->>ML: predict_proba(features)
    ML-->>API: Top-3 probabilities
    API->>DB: Save recommendation
    Farmer->>UI: Score land suitability
    UI->>API: POST /lands/{id}/suitability-assessments
    API->>DB: Save weighted score
    Farmer->>UI: Create report
    UI->>API: POST /lands/{id}/reports
    API->>DB: Save report record
    Farmer->>UI: Download PDF
    UI->>API: GET /reports/{id}/download
    API->>PDF: HTML → PDF
    PDF-->>API: PDF bytes
    API-->>UI: application/pdf
```

---

## 8. Modules

### 8.1 Authentication and profile
- Registration with full name, email, mobile, state, district, village and password.
- bcrypt password hashing.
- JWT access token with configurable expiry.
- `GET /auth/me`, `PUT /auth/profile`, `PUT /auth/preferences`, `PUT /auth/password`.
- Protected frontend routes redirect unauthenticated users to login.
- Language preference persisted both locally and in the database.

### 8.2 Land management
- Multiple land parcels per user.
- Location (latitude/longitude), district, taluk, village.
- Area with unit (acres, hectares, cents).
- Soil type, irrigation source, previous crop, slope, elevation.
- Optional GeoJSON boundary drawn on the map.
- Edit, delete and per-land quick links to assessment pages.
- Active land stored in `localStorage` for convenience.

### 8.3 Soil assessment
- Inputs: N, P, K, pH, moisture, soil type, optional organic carbon.
- Outputs: fertility score (0–100), fertility class, nutrient levels, pH interpretation, moisture and organic-carbon findings, deficiencies, bilingual suggestions, method note and disclaimer.
- Stored with its full `result_json` for later history and reports.

### 8.4 Climate assessment
- Live weather from Open-Meteo or manual entry.
- Inputs: temperature, humidity, rainfall, optional season.
- Outputs: climate score, status, component scores, warnings, suggestions, season, data source, fetch time, `is_estimated`, method and disclaimer.
- The UI explicitly states that current weather is not a long-term climate norm.

### 8.5 Water assessment
- Inputs: reported availability, irrigation source, irrigation method, rainfall, soil moisture, optional measured quantity.
- Outputs: water score, risk level and label, availability label, source-reliability and irrigation-efficiency components, findings, suggestions, quantity note, method and disclaimer.
- Quantity is recorded for reference but is **not** converted into an irrigation schedule.

### 8.6 Crop recommendation (ML)
- Features are taken from the latest soil and climate assessments.
- Model outputs class probabilities; the top three crops are shown with bilingual names and notes.
- Response includes model name, accuracy, trained date, dataset note and the statement that probabilities are not guarantees.
- Supported and unsupported crops are shown separately.

### 8.7 Land suitability (rule-based)
- User selects a crop; the service compares soil, climate, water and geography values with the crop's learned feature profile.
- Weights: soil 35%, climate 30%, water 25%, geography 10%.
- Categories: S1 ≥ 80, S2 ≥ 65, S3 ≥ 50, N < 50.
- Output includes score breakdown, weights, component details, profile used, profile explanation, limitations, improvements, method, data sources and disclaimer.
- This score is intentionally independent of the ML classifier.

### 8.8 Dashboard and history
- Dashboard uses only the signed-in user's data.
- Empty states appear for new accounts; no fabricated statistics.
- Completed assessments count the five assessment types per full chain.
- History combines soil, climate, water, crop and suitability records, filterable by land.

### 8.9 GIS map
- OpenStreetMap base layer with attribution.
- Markers for each land parcel.
- Click-to-pick coordinates.
- Boundary drawing.
- Suitability colours where an assessment exists.
- Falls back gracefully when no land or no assessment exists.

### 8.10 Reports
- Create a report for a land parcel in Tamil or English.
- Backend ensures the assessment chain exists; if soil or climate is missing, it returns a clear `MISSING_ASSESSMENT` error.
- PDF contains farmer and land details, soil, climate, water, crop recommendations, suitability, charts, suggestions, sources and limitations.
- Tamil Unicode is rendered with an embedded Noto Sans Tamil font.
- Download is a real `application/pdf` response and the frontend saves it as a blob.

### 8.11 Guidance and contact
- Bilingual guidance library with practical advice on soil, water, climate, crop choice and reporting.
- Contact page uses a `mailto:` compose flow; it does not pretend to send a message through the backend. The success message tells the user that their email app has opened.

### 8.12 Meta and health
- `GET /meta` provides districts, soil types, irrigation sources and methods, seasons, supported/unsupported crops and model information.
- `GET /api/health` reports database and model availability.

---

## 9. Dataset

### 9.1 Source and structure
- File: `dataset/crop_recommendation.csv`
- Upstream: public Harvestify/Kaggle community distribution (see `dataset/README.md`).
- 2,200 rows; 100 samples per crop; 22 crops.
- No missing or invalid rows were dropped during training.
- Features: nitrogen (N), phosphorus (P), potassium (K), temperature, humidity, pH, rainfall.
- Target: crop label.

### 9.2 Crops
apple, banana, blackgram, chickpea, coconut, coffee, cotton, grapes, jute, kidneybeans, lentil, maize, mango, mothbeans, mungbean, muskmelon, orange, papaya, pigeonpeas, pomegranate, rice, watermelon.

### 9.3 Crops not present
sugarcane, groundnut and finger millet are **not** in the training data. The platform does not predict them and explains why.

### 9.4 Limitations of the dataset
- Clean and balanced, so accuracy is unusually high.
- Small compared with real multi-region agricultural data.
- Does not include soil texture, organic carbon, irrigation method, pest history or yield.
- Geographic origin is broad; it is not a Tamil Nadu-specific dataset.

---

## 10. Machine learning methodology

### 10.1 Preprocessing
- Load CSV with pandas.
- Validate required columns and numeric ranges.
- No missing values in this dataset.
- Features and labels separated; label distribution checked.

### 10.2 Train/test split
- 80/20 stratified split.
- 1,760 training rows, 440 test rows.
- Stratification preserves the 22-class balance.

### 10.3 Model
- `RandomForestClassifier(n_estimators=300, random_state=42)`.
- Chosen for nonlinearity, robustness, probability output and low preprocessing needs.

### 10.4 Evaluation
- Accuracy, macro precision/recall/F1, weighted precision/recall/F1.
- Confusion matrix for all 22 classes.
- 5-fold stratified cross-validation.

### 10.5 Verified results

| Metric | Value |
| --- | --- |
| Test accuracy | 0.9932 |
| Macro precision | 0.9935 |
| Macro recall | 0.9932 |
| Macro F1 | 0.9932 |
| Weighted precision | 0.9935 |
| Weighted recall | 0.9932 |
| Weighted F1 | 0.9932 |
| 5-fold CV mean accuracy | 0.9950 |
| 5-fold CV standard deviation | 0.0033 |

**Interpretation:** the model separates the 22 crops well on this dataset. Because the data is clean and balanced, the result should be presented as evidence of a correct ML pipeline, not as evidence of field-level reliability.

### 10.6 Model persistence
- `joblib` saves the fitted pipeline/model to `backend/app/ml_model/crop_model.joblib`.
- `metadata.json` stores metrics, confusion matrix, dataset information, feature list, classes, crop profiles and notes.
- The trained artifacts are committed intentionally so deployment does not require retraining.

### 10.7 Per-crop profiles for explainability
For each crop and feature, the training script stores p10, p25, p50, p75 and p90 quantiles. The suitability service uses these real quantiles to explain how the user's land compares with the crop's training distribution. Values inside p25–p75 score best; values outside p10–p90 score lowest. This avoids invented “ideal ranges”.

---

## 11. Rule-based suitability methodology

### 11.1 Weights

| Component | Weight |
| --- | --- |
| Soil | 35% |
| Climate | 30% |
| Water | 25% |
| Geography | 10% |

### 11.2 Categories

| Category | Score | Meaning |
| --- | --- | --- |
| S1 | ≥ 80 | Highly suitable |
| S2 | ≥ 65 | Moderately suitable |
| S3 | ≥ 50 | Marginally suitable |
| N | < 50 | Not suitable |

### 11.3 Components
- **Soil:** N, P, K, pH and related soil conditions compared with the crop profile.
- **Climate:** temperature, humidity and rainfall compared with the crop profile.
- **Water:** water score and irrigation context.
- **Geography:** location and land factors; complete location data scores well.

### 11.4 Output
- Overall score and category.
- Component scores and weights.
- Limitations and improvements in both languages.
- Crop profile table and explanation.
- Method, data sources and disclaimer.

---

## 12. Weather integration

- Provider: Open-Meteo (`https://api.open-meteo.com/v1/forecast`).
- Current temperature, relative humidity and rainfall.
- Seven-day rainfall forecast for irrigation planning.
- Response includes source name, fetch timestamp and a note that this is live weather, not a climate norm.
- A short in-memory cache reduces repeated calls.
- If the API fails, the UI allows manual entry instead of fabricating data.

---

## 13. GIS design

- Leaflet through `react-leaflet`.
- OpenStreetMap tiles with required attribution.
- Default view centred on Tamil Nadu for convenience.
- Land markers with popups.
- Click on the map to set latitude/longitude.
- Draw a boundary and store it as GeoJSON.
- Colour markers by suitability category.

---

## 14. Bilingual design

- `i18next` + `react-i18next`.
- Separate `en.json` and `ta.json` files with identical key sets.
- Tamil is the default language.
- Language choice stored in `agri_lang` in `localStorage` and saved to the user profile when signed in.
- LanguageToggle switches instantly without reload.
- Validation, errors, advice, crop names, seasons, soil types, water labels and PDFs are translated.
- Dynamic translation keys are mapped carefully (for example, water risk `moderate` → `riskMedium`).
- Noto Sans Tamil is loaded for the UI and embedded in PDF reports.
- A Vitest test asserts key parity and prevents empty strings.

---

## 15. Database design

### 15.1 ER diagram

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
        datetime updated_at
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
        datetime updated_at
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
        datetime updated_at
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
        datetime updated_at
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
        datetime updated_at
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
        datetime updated_at
    }

    REPORTS {
        int id PK
        int land_id FK
        string report_type
        string language
        string file_path
        json payload_json
        datetime created_at
        datetime updated_at
    }
```

### 15.2 Persistence rules
- `users.email` is unique.
- `user_preferences.user_id` is unique.
- All land-child foreign keys use `ON DELETE CASCADE`.
- Every table has `created_at` and `updated_at`.
- Assessment `result_json` preserves the full bilingual result for history and reports.
- Alembic migration: `backend/alembic/versions/982a86e6577d_initial_schema.py`.

---

## 16. API design

- Base path: `/api`.
- OpenAPI/Swagger: `/docs`.
- JWT in `Authorization: Bearer <token>`.
- Validation errors return HTTP 422 with `code`, `message` and field-level `errors`.
- Domain errors return a stable `code` (for example `MISSING_ASSESSMENT`).
- CORS allows configured origins, plus the backend origin regex for Railway domains.

### Endpoint summary

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PUT /auth/profile`, `PUT /auth/preferences`, `PUT /auth/password` |
| Lands | `GET /lands`, `POST /lands`, `GET/PUT/DELETE /lands/{id}` |
| Soil | `GET/POST /lands/{id}/soil-assessments` |
| Weather | `GET /weather?latitude=&longitude=` |
| Climate | `GET/POST /lands/{id}/climate-assessments` |
| Water | `GET/POST /lands/{id}/water-assessments` |
| Crops | `GET /crops/catalog`, `GET /model-info`, `GET/POST /lands/{id}/crop-recommendations` |
| Suitability | `GET/POST /lands/{id}/suitability-assessments` |
| Dashboard/history | `GET /dashboard`, `GET /history` |
| Reports | `GET /reports`, `POST /lands/{id}/reports`, `GET /reports/{id}/download` |
| Guidance/meta | `GET /guidance`, `GET /meta` |
| Health | `GET /health` |

---

## 17. Security

- **Password storage:** bcrypt hashes; plain passwords are never persisted.
- **Authentication:** signed JWT with expiry; invalid/expired tokens return 401.
- **Authorisation:** every land-scoped query joins to the current user; cross-user access is blocked.
- **Secrets:** `SECRET_KEY` and `DATABASE_URL` come from environment variables. Production raises an error if `SECRET_KEY` is missing.
- **Validation:** Pydantic validates ranges for coordinates, pH, moisture, nutrients, passwords and identifiers.
- **CORS:** restricted to configured origins, plus the backend origin regex for Railway domains.
- **Repository hygiene:** `.env` is ignored; only `.env.example` is committed.
- **Frontend:** protected routes, token interceptor, automatic logout on 401.
- **Reports:** generated per user and per land; no public file paths are exposed.
- **Contact form:** opens the user's email client; it does not falsely claim server-side delivery.

---

## 18. Testing and verification

### 18.1 Backend tests
Command:

```powershell
cd backend
.\venv\Scripts\python.exe -m pytest -q
```

Coverage includes authentication, protected routes, land CRUD, soil/climate/water/crop/suitability flows, dashboard/history, bilingual metadata and PDF generation. The PDF test is opt-in via `RUN_PDF_TEST=1` because it needs a browser.

**Result:** 16 passed, 1 skipped. With `RUN_PDF_TEST=1`: PDF test passes using the installed Edge fallback.

### 18.2 Frontend tests
Command:

```powershell
cd frontend
npm.cmd test
```

Tests:
- English and Tamil locale key parity.
- No empty translation strings.
- Instant language switching.
- Project title translation.

**Result:** 2 files, 5 tests passed.

### 18.3 Production build
```powershell
cd frontend
npm.cmd run build
```

**Result:** Vite build succeeded; 2,337 modules transformed; output written to `dist/`.

### 18.4 Browser end-to-end smoke test

A real browser session was used against the running frontend and backend:

1. Registered a new account.
2. Logged in and landed on the dashboard with a proper empty state.
3. Added a land parcel with Madurai coordinates.
4. Submitted a soil assessment — fertility score 67.5, moderate fertility.
5. Fetched live Open-Meteo weather and saved a climate assessment — score 88.2, source and timestamp shown.
6. Submitted a water assessment — score 57.5, moderate shortage risk.
7. Requested crop recommendation — top 3: muskmelon 68.0%, coffee 10.7%, banana 4.7%.
8. Scored land suitability — 57.3, category S3, with weighted breakdown and limitations.
9. Created a Tamil report and downloaded it from the UI.
10. Verified the Tamil download: `%PDF-1.4`, 3 pages, 642,151 bytes, Tamil text present.
11. Created and downloaded an English report: `%PDF-1.4`, 2 pages, 376,158 bytes, project title and limitations present.
12. Loaded all remaining pages and confirmed no browser console errors.

These values are from a specific test run; they are **not** hard-coded in the application.

### 18.5 Language verification
- Toggle Tamil → English changed page text and `localStorage.agri_lang` to `en`.
- Toggle back to Tamil restored Tamil.
- Tamil PDF text extraction confirmed the script is embedded and rendered.

---

## 19. Deployment

### 19.1 Topology

```mermaid
flowchart LR
    GH[GitHub repository] --> FE[Railway frontend service<br/>frontend/dist]
    GH --> BE[Railway backend service<br/>FastAPI]
    BE --> P[(Railway PostgreSQL)]
    FE -->|VITE_API_URL| BE
```

### 19.2 Railway backend
- Root directory: `backend`.
- Runtime: Python.
- Environment variables: `DATABASE_URL` (Railway PostgreSQL internal URL), `SECRET_KEY`, `CORS_ORIGINS` (frontend URL), `ENVIRONMENT=production`.
- Health check at `/api/health`.
- Build command installing Python dependencies and Playwright Chromium.
- Start command running Alembic then Uvicorn.

### 19.3 Railway frontend
- Root directory: `frontend`.
- Framework: Vite.
- Build: `npm run build`.
- Output: `dist`.
- Environment variable: `VITE_API_URL=https://YOUR-BACKEND.up.railway.app/api`.

Step-by-step instructions are in [`docs/deployment_guide.md`](docs/deployment_guide.md).

---

## 20. Results and discussion

### What works
- Complete registration/login flow with JWT.
- Nine-table PostgreSQL schema created through Alembic.
- Real model inference with top-3 probabilities and metadata.
- Real weather retrieval with source and timestamp.
- Separate explainable suitability score.
- Bilingual UI and PDFs.
- GIS markers and coordinate selection.
- Dashboard and history based on real user records.
- Automated backend and frontend tests.
- Successful production build.
- Successful browser end-to-end run and PDF download.

### What the results mean
The project demonstrates the full pipeline from dataset to deployed application. The ML result is strong on its dataset, but the documentation and UI correctly frame it as a statistical model rather than an agronomic guarantee. The rule-based suitability layer provides transparency that a raw classifier cannot. The bilingual implementation and PDF font embedding address a practical barrier that many technical projects ignore.

### What was deliberately not claimed
- No invented accuracy, crop yield or profit figures.
- No predictions for crops absent from the dataset.
- No claim that live weather equals long-term climate.
- No claim that the contact form sends server-side email.
- No placeholder dashboard statistics.

---

## 21. Limitations

1. The model supports only 22 crops.
2. The dataset is clean, balanced and not region-specific; accuracy is not field accuracy.
3. Soil assessment relies on farmer-entered values.
4. Weather depends on Open-Meteo and network access.
5. Suitability is a simplified weighted index, not a full FAO survey.
6. Water quantity is not converted into an irrigation schedule.
7. PDF generation requires Chromium/Edge; Playwright Chromium may need a separate install on some networks.
8. Railway instances may spin down when idle; the first request can take a few seconds. PDF generation requires Chromium/Edge; Playwright Chromium may need a separate install on some networks.
9. No offline mode or mobile app.
10. No satellite, IoT or yield-history data.

---

## 22. Future work

1. Add more crops and Tamil Nadu-specific field data.
2. Compare Random Forest with gradient boosting and other models.
3. Add soil-test OCR and offline-first PWA support.
4. Integrate groundwater and canal release data.
5. Add satellite NDVI and historical yield layers.
6. Add farmer–officer messaging and multi-farm organisations.
7. Add automated accessibility, load and security testing.
8. Add role-based dashboards for extension officers.
9. Add export to CSV/Excel in addition to PDF.
10. Add a mobile app with the same API.

---

## 23. Conclusion

The Intelligent Agricultural Land Suitability and Resource Assessment Platform meets its objective of combining machine learning, explainable rules, real weather, GIS and bilingual reporting in one complete application. It goes beyond a notebook demonstration by providing authentication, a relational database, validated APIs, a connected React UI, automated tests, PDF reports and deployment configuration. Its most important design choice is honesty: ML probabilities are labelled as probabilities, suitability is explained separately, crops outside the dataset are not invented, and weather is shown with its source and timestamp. This makes the platform both technically complete and academically defensible.

---

## 24. References

1. Breiman, L. (2001). Random Forests. *Machine Learning*, 45, 5–32.
2. FAO. (1976). *A Framework for Land Evaluation*. FAO Soils Bulletin 32.
3. Pedregosa, F. et al. (2011). Scikit-learn: Machine Learning in Python. *JMLR*, 12, 2825–2830.
4. FastAPI documentation — <https://fastapi.tiangolo.com/>
5. SQLAlchemy documentation — <https://docs.sqlalchemy.org/>
6. React documentation — <https://react.dev/>
7. Open-Meteo API — <https://open-meteo.com/>
8. OpenStreetMap — <https://www.openstreetmap.org/>
9. Playwright — <https://playwright.dev/>
10. Harvestify crop recommendation dataset — <https://github.com/Gladiator07/Harvestify>
11. Noto Sans Tamil — <https://fonts.google.com/noto/specimen/Noto+Sans+Tamil>
