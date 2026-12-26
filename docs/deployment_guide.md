# Deployment Guide

This guide deploys the **Intelligent Agricultural Land Suitability and Resource Assessment Platform** with:

- **Frontend:** React/Vite service (Root Directory: `frontend`)
- **Backend:** FastAPI service (Root Directory: `backend`)
- **Database:** Railway PostgreSQL

There are no platform-specific config files; the services are created in the Railway dashboard.

---

## 0. Before you start

You need:

- A GitHub account.
- A [Railway](https://railway.app/) account.
- This project pushed to a Git repository.

Recommended repository name:

```text
BALTHAI0604/Intelligent-Agricultural-Land-Suitability-and-Resource-Assessment-Platform
```

### Push the project to GitHub (PowerShell)

From the project root:

```powershell
cd C:\Users\Balthai\chatbots\Agriculture_Platform
git init
git add .
git commit -m "Initial commit: Intelligent Agricultural Land Suitability and Resource Assessment Platform"
git branch -M main
git remote add origin https://github.com/BALTHAI0604/Intelligent-Agricultural-Land-Suitability-and-Resource-Assessment-Platform.git
git push -u origin main
```

> `.env` files, `node_modules`, `venv` and `dist` are ignored. The trained model and Tamil font **are** committed on purpose.

---

## Docker alternative

The repository also contains container images that Railway can build and deploy from:

- `backend/Dockerfile` — Python 3.11 slim, installs `requirements.txt`, installs Playwright Chromium, copies `app/` (ML model + Tamil font) and `alembic/`, then runs `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000`.
- `frontend/Dockerfile` — Node 20 slim, runs `npm ci`, builds with `npm run build` (using the `VITE_API_URL` build arg), and serves `dist` with `serve -s` (SPA fallback).

To deploy a service from a Dockerfile in Railway: create a service from the GitHub repo, set **Root Directory** to `backend` (or `frontend`), and choose **Docker** as the deployment type instead of the default build-from-source. The environment variables are the same as in the dashboard-based steps below.

---

## 1. Deploy on Railway

### 1.1 Create the PostgreSQL service

1. In the Railway dashboard, click **New +** → **PostgreSQL**.
2. Name it, for example `agriculture-platform-db`.
3. Create the service, then copy the **Internal Database URL** from the service settings.

### 1.2 Create the backend service

1. Click **New +** → **GitHub Repo** (or **Deploy from repo**) and select the same GitHub repository.
2. Configure the service:
   - **Name:** `agriculture-platform-api`
   - **Root Directory:** `backend`
   - **Runtime:** Python
   - **Build Command:**

     ```bash
     pip install -r requirements.txt && python -m playwright install chromium
     ```

   - **Start Command:**

     ```bash
     alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT
     ```

   - **Health Check Path:** `/api/health`
3. Add environment variables:

   | Variable | Value |
   | --- | --- |
   | `ENVIRONMENT` | `production` |
   | `DATABASE_URL` | Internal Database URL from the Railway PostgreSQL service |
   | `SECRET_KEY` | Click **Generate** or paste a long random string (`python -c "import secrets; print(secrets.token_urlsafe(48))"`) |
   | `ACCESS_TOKEN_EXPIRE_MINUTES` | `10080` (optional) |
   | `CORS_ORIGINS` | Your frontend Railway URL, e.g. `https://your-frontend.up.railway.app` |
   | `PYTHON_VERSION` | `3.12` (optional) |

4. Deploy. Wait for the health check to pass.

### 1.3 Create the frontend service

1. Click **New +** → **GitHub Repo** and select the same repository again.
2. Configure the service:
   - **Name:** `agriculture-platform-frontend`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add an environment variable:

   | Name | Value |
   | --- | --- |
   | `VITE_API_URL` | Your backend Railway URL including `/api`, e.g. `https://your-backend.up.railway.app/api` |

4. Deploy.

### 1.4 Set the backend CORS origin

The backend must allow the frontend origin:

1. Copy the frontend service URL (e.g. `https://your-frontend.up.railway.app`).
2. Set the backend `CORS_ORIGINS` to that URL (comma-separated if you also use a custom domain).
3. Redeploy the backend service.

### If the Playwright Chromium install fails

PDF reports need a browser. If the build command with `playwright install chromium` fails:

1. Try without `--with-deps`:

   ```bash
   pip install -r requirements.txt && python -m playwright install chromium
   ```

2. Or set `BROWSER_EXECUTABLE` to an installed browser path.

> Railway instances spin down when idle. The first request after a pause can take a few seconds. PDF generation may also be slower on a cold start.

---

## 2. Smoke test after deployment

### 2.1 Health

Open:

```text
https://YOUR-BACKEND.up.railway.app/api/health
```

Replace `YOUR-BACKEND` with the backend service URL. Expected shape:

```json
{
  "status": "ok",
  "database": "ok",
  "model": { "available": true, "classes": 22, "accuracy": 0.993182 },
  "environment": "production"
}
```

Open Swagger:

```text
https://YOUR-BACKEND.up.railway.app/docs
```

### 2.2 Register and add a land

1. Open the frontend URL (the `*.up.railway.app` URL of the frontend service).
2. Switch to English or keep Tamil.
3. Register a new account.
4. Add a land with a district and coordinates.

### 2.3 Run a full assessment

1. Soil: enter realistic soil-test values.
2. Climate: click **Fetch live weather** and save.
3. Water: choose availability, source and method, then assess.
4. Crops: get the top-3 recommendation.
5. Suitability: score the top crop.
6. Reports: create a Tamil report and download the PDF.

### 2.4 Check the PDF

Open the downloaded file and confirm:
- Tamil text is readable (not boxes).
- Multiple pages render.
- Charts and tables appear.
- Sources and limitations are present.

### 2.5 Check language persistence
- Switch to English and reload — English should remain.
- Sign in on another browser, switch language, and confirm the profile preference is saved.

---

## 3. Environment variable reference

### Backend

| Variable | Required | Purpose |
| --- | --- | --- |
| `ENVIRONMENT` | Recommended | `development` or `production` |
| `DATABASE_URL` | Yes | PostgreSQL URL; the `postgres://` form is accepted |
| `SECRET_KEY` | Yes in production | JWT signing secret |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Optional | Token lifetime; default 7 days |
| `CORS_ORIGINS` | Recommended | Comma-separated allowed frontend origins |
| `PYTHON_VERSION` | Optional | Python version for the Railway runtime |
| `BROWSER_EXECUTABLE` | Optional | Local Edge/Chrome path for PDF fallback |

### Frontend

| Variable | Required | Purpose |
| --- | --- |
| `VITE_API_URL` | Yes | Backend base URL including `/api` |

---

## 4. Database migrations

The start command runs:

```bash
alembic upgrade head
```

If you need to run it manually in the Railway shell:

```bash
cd backend
alembic upgrade head
```

To create a new migration locally:

```powershell
cd backend
.\venv\Scripts\python.exe -m alembic revision --autogenerate -m "describe change"
.\venv\Scripts\python.exe -m alembic upgrade head
```

---

## 5. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- |
| Frontend shows “Cannot reach the server” | Wrong `VITE_API_URL` or backend asleep | Check the health URL, wait for cold start, redeploy frontend |
| CORS error in browser | Backend `CORS_ORIGINS` missing the frontend Railway URL | Add the exact `https://…up.railway.app` origin and redeploy |
| 401 after login | Token expired or `SECRET_KEY` changed | Sign in again |
| Report returns 400 `MISSING_ASSESSMENT` | Soil or climate missing | Complete soil and climate assessments first |
| PDF download fails | Chromium not installed on Railway | Check build logs; install Playwright Chromium or set `BROWSER_EXECUTABLE` |
| Tamil PDF shows boxes | Font not bundled | Confirm `backend/app/assets/fonts/NotoSansTamil-Variable.ttf` exists |
| Build fails on Playwright install | Railway build image restriction | Retry without `--with-deps`, or set `BROWSER_EXECUTABLE` |
| Database connection error | Wrong `DATABASE_URL` | Use the Railway PostgreSQL internal URL |
| Model unavailable | Artifacts missing from repo | Confirm `crop_model.joblib` and `metadata.json` are committed |

---

## 6. Local run commands (recap)

```powershell
# Backend
cd C:\Users\Balthai\chatbots\Agriculture_Platform\backend
.\venv\Scripts\Activate.ps1
.\venv\Scripts\python.exe -m alembic upgrade head
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

```powershell
# Frontend (new terminal)
cd C:\Users\Balthai\chatbots\Agriculture_Platform\frontend
npm.cmd run dev
```

Open <http://127.0.0.1:5173>.

---

## 7. Post-deployment checklist

- [ ] `/api/health` returns `status: ok`.
- [ ] `/docs` loads.
- [ ] Registration and login work.
- [ ] Land creation works.
- [ ] Soil assessment saves and reloads.
- [ ] Live weather loads with source and timestamp.
- [ ] Water assessment saves.
- [ ] Crop recommendation returns three crops.
- [ ] Suitability returns a category and breakdown.
- [ ] Dashboard shows real data, not placeholders.
- [ ] History lists assessments.
- [ ] Tamil PDF downloads and renders correctly.
- [ ] English PDF downloads and renders correctly.
- [ ] Language switch persists after reload.
- [ ] No console errors.
