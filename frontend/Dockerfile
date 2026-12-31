# React frontend image for Railway (or any container host).
FROM node:20-slim

WORKDIR /app

# Vite statically replaces VITE_* variables at build time.
# The value matches the VITE_API_URL service variable; it is also used as
# the ARG default so builds that do not inject the variable still work.
ARG VITE_API_URL=https://intelligent-agricultural-land-suitability-and-re-production.up.railway.app/api
ENV VITE_API_URL=$VITE_API_URL

# Install dependencies first (better layer caching).
COPY package.json package-lock.json ./
RUN npm ci

# Copy the rest of the frontend source.
COPY . .

# Production build (Vite).
RUN npm run build

# Static server with SPA fallback (React Router deep links work).
RUN npm install -g serve
EXPOSE 80

CMD ["serve", "-s", "dist"]
