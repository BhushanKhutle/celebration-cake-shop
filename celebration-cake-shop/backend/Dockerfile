# ─── STAGE 1: Dependencies ────────────────────────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

# ─── STAGE 2: Build ───────────────────────────────────────────────────────────
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .

# ─── STAGE 3: Production ──────────────────────────────────────────────────────
FROM node:20-alpine AS production
LABEL maintainer="Celebration Cake Shop DevOps Team"
LABEL version="1.0.0"
LABEL description="Celebration Cake Shop Backend API"

# Security: run as non-root user
RUN addgroup -g 1001 -S cakeapp && \
    adduser -u 1001 -S cakeapp -G cakeapp

WORKDIR /app

# Copy production dependencies
COPY --from=deps --chown=cakeapp:cakeapp /app/node_modules ./node_modules
COPY --chown=cakeapp:cakeapp . .

# Create uploads directory
RUN mkdir -p /app/uploads /app/logs && \
    chown -R cakeapp:cakeapp /app/uploads /app/logs

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD wget -qO- http://localhost:5000/api/health || exit 1

# Switch to non-root user
USER cakeapp

EXPOSE 5000

# Graceful startup
CMD ["node", "src/server.js"]
