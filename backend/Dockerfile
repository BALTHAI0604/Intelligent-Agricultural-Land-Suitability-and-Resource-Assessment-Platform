# FastAPI backend image for Railway (or any container host).
FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

WORKDIR /app

# Install Python dependencies first (better layer caching).
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Install Playwright Chromium (required for PDF report generation).
RUN python -m playwright install --with-deps chromium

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
