# React frontend image for Railway (or any container host).
FROM node:20-slim

WORKDIR /app

# VITE_API_URL is provided as a service variable; Railway makes service
# variables available during the build, so Vite inlines it automatically.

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
