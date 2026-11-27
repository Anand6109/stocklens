# ── Stage 1: Build the React + TypeScript production bundle (creates dist/) ──
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# ── Stage 2: Serve only the compiled dist/ folder using lightweight Nginx ──
FROM nginx:alpine

# Copy custom Nginx config (handles /api proxy + React Router SPA fallback)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy only the built static files from Stage 1
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
