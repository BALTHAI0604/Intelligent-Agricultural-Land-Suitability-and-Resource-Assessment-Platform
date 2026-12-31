# FastAPI backend image for Railway (or any container host).
FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

WORKDIR /app

# Install Python dependencies first (better layer caching).
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Install Playwright Chromium (required for PDF report generation).
# python:3.11-slim is Debian-based; `playwright install --with-deps` falls back
# to a stale Ubuntu package list on this base (ttf-unifont, etc. no longer
# exist), so install the system dependencies explicitly, then the browser.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        libasound2 libatk-bridge2.0-0 libatk1.0-0 libcairo2 libcups2 \
        libdbus-1-3 libexpat1 libfontconfig1 libgbm1 libglib2.0-0 \
        libnspr4 libnss3 libpango-1.0-0 libx11-6 libxcomposite1 \
        libxdamage1 libxext6 libxfixes3 libxkbcommon0 libxrandr2 xdg-utils \
    && rm -rf /var/lib/apt/lists/* \
    && python -m playwright install chromium

# Copy the application code.
# - app/ contains the FastAPI app, the ML model (app/ml_model) and the
#   Noto Sans Tamil font (app/assets/fonts) needed for PDFs.
# - alembic/ contains the migration environment; the start command
#   (or CMD below) applies migrations before starting uvicorn.
COPY app ./app
COPY alembic ./alembic
COPY alembic.ini ./

EXPOSE 8000

# Apply migrations, then serve. Railway injects PORT; default to 8000.
CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
