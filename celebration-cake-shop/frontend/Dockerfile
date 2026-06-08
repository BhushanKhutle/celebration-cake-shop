# ─── STAGE 1: Build ───────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

ARG VITE_API_URL
ARG VITE_STRIPE_PUBLIC_KEY
ARG VITE_GOOGLE_MAPS_KEY

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_STRIPE_PUBLIC_KEY=$VITE_STRIPE_PUBLIC_KEY
ENV VITE_GOOGLE_MAPS_KEY=$VITE_GOOGLE_MAPS_KEY

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# ─── STAGE 2: Serve with Nginx ───────────────────────────────────────────────
FROM nginx:1.25-alpine AS production
LABEL description="Celebration Cake Shop Frontend"

# Copy built assets
COPY --from=builder /app/dist /usr/share/nginx/html

# Nginx SPA config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Health check
HEALTHCHECK --interval=30s --timeout=5s \
    CMD wget -qO- http://localhost:80/ || exit 1

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
