# React frontend image for Railway (or any container host).
FROM node:20-slim

WORKDIR /app

# VITE_API_URL is inlined at build time; pass it as a build arg.
ARG VITE_API_URL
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
