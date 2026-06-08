# 🎂 Celebration Cake Shop — Enterprise Full-Stack Application

[![CI/CD](https://github.com/your-org/celebration-cake-shop/actions/workflows/cicd.yml/badge.svg)](https://github.com/your-org/celebration-cake-shop/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-20-green.svg)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://reactjs.org)
[![Kubernetes](https://img.shields.io/badge/Kubernetes-1.28+-blue.svg)](https://kubernetes.io)

A production-ready, three-tier web application for Celebration Cake Shop — featuring React.js frontend, Node.js/Express backend, PostgreSQL database, with full DevOps infrastructure (Docker, Kubernetes, Helm, GitHub Actions CI/CD, Prometheus, Grafana, Loki).

---

## 📁 Project Structure

```
celebration-cake-shop/
├── frontend/                    # React.js + Tailwind CSS
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/         # Navbar, Sidebar, Footer
│   │   │   ├── customer/       # Shop, Cart, Orders
│   │   │   ├── admin/          # Admin dashboard components
│   │   │   ├── superadmin/     # Super admin components
│   │   │   └── shared/         # Reusable UI components
│   │   ├── pages/              # Route-level page components
│   │   ├── store/              # Redux Toolkit state management
│   │   ├── hooks/              # Custom React hooks
│   │   └── utils/              # API client, helpers
│   ├── Dockerfile
│   └── package.json
│
├── backend/                     # Node.js + Express.js API
│   ├── src/
│   │   ├── config/             # DB, Swagger, Redis config
│   │   ├── controllers/        # Route controllers
│   │   ├── middleware/         # Auth, RBAC, Error handling
│   │   ├── models/             # Sequelize ORM models
│   │   ├── routes/             # Express route definitions
│   │   └── utils/              # Logger, Email, SMS, PDF
│   ├── Dockerfile
│   └── package.json
│
├── k8s/                         # Kubernetes manifests
│   ├── base/
│   │   ├── namespace-configmap.yaml
│   │   ├── deployments.yaml
│   │   └── services-ingress-hpa.yaml
│   └── overlays/
│       ├── dev/
│       └── prod/
│
├── helm/                        # Helm chart
│   └── celebration-cake-shop/
│       ├── Chart.yaml
│       ├── values.yaml
│       └── templates/
│
├── monitoring/                  # Observability stack
│   ├── prometheus/
│   │   ├── prometheus.yml
│   │   └── alerts/
│   ├── grafana/
│   │   ├── dashboards/
│   │   └── datasources/
│   └── loki/
│       ├── loki.yml
│       └── promtail.yml
│
├── nginx/                       # Reverse proxy config
│   └── nginx.conf
│
├── .github/
│   └── workflows/
│       └── cicd.yml            # GitHub Actions pipeline
│
└── docker-compose.yml           # Local development / production
```

---

## 🚀 Quick Start

### Prerequisites
- Docker 24+ & Docker Compose v2
- Node.js 20+
- kubectl + Helm 3 (for K8s deployment)
- PostgreSQL 16+ (or use Docker)

### 1. Clone & Configure

```bash
git clone https://github.com/your-org/celebration-cake-shop.git
cd celebration-cake-shop

# Copy environment file
cp .env.example .env
# Edit .env with your values (see Environment Variables section)
```

### 2. Local Development with Docker Compose

```bash
# Start all services
docker compose up -d

# View logs
docker compose logs -f backend

# Run database migrations
docker compose exec backend npm run migrate
docker compose exec backend npm run seed

# Access the application
# Frontend:    http://localhost
# Backend API: http://localhost/api
# API Docs:    http://localhost/api-docs
# Grafana:     http://localhost:3100  (admin/your-password)
# Prometheus:  http://localhost:9090
```

### 3. Development (without Docker)

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

---

## 🌍 Environment Variables

Create a `.env` file in the root:

```env
# Database
DB_NAME=celebration_cake
DB_USER=cakeadmin
DB_PASSWORD=your-strong-db-password

# Redis
REDIS_PASSWORD=your-redis-password

# JWT (generate with: openssl rand -hex 64)
JWT_SECRET=your-jwt-secret-at-least-64-chars
JWT_REFRESH_SECRET=your-refresh-secret-at-least-64-chars

# Frontend
FRONTEND_URL=https://celebrationcakeshop.com
VITE_API_URL=/api
VITE_STRIPE_PUBLIC_KEY=pk_live_...
VITE_GOOGLE_MAPS_KEY=your-maps-key

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=noreply@celebrationcakeshop.com
SMTP_PASS=your-app-password

# Payment
STRIPE_SECRET_KEY=sk_live_...

# SMS (Twilio)
TWILIO_SID=your-twilio-sid
TWILIO_TOKEN=your-twilio-token
TWILIO_FROM=+1234567890

# AWS S3 (for image uploads)
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
AWS_S3_BUCKET=cake-shop-uploads
AWS_REGION=ap-south-1

# Monitoring
GRAFANA_USER=admin
GRAFANA_PASSWORD=your-grafana-password
```

---

## ☸️ Kubernetes Deployment

### Using kubectl

```bash
# Create namespace
kubectl apply -f k8s/base/namespace-configmap.yaml

# Create secrets (never commit secrets to Git!)
kubectl create secret generic cake-shop-secrets \
  --from-literal=DB_PASSWORD=your-db-password \
  --from-literal=JWT_SECRET=your-jwt-secret \
  --from-literal=JWT_REFRESH_SECRET=your-refresh-secret \
  --from-literal=REDIS_PASSWORD=your-redis-password \
  --from-literal=STRIPE_SECRET_KEY=sk_live_... \
  --namespace cake-shop

# Apply manifests
kubectl apply -f k8s/base/
```

### Using Helm

```bash
# Add Bitnami repo for PostgreSQL and Redis subcharts
helm repo add bitnami https://charts.bitnami.com/bitnami
helm repo update

# Install with production values
helm upgrade --install cake-shop ./helm/celebration-cake-shop \
  --namespace cake-shop \
  --create-namespace \
  --values helm/celebration-cake-shop/values-production.yaml \
  --set backend.image.tag=v1.0.0 \
  --set frontend.image.tag=v1.0.0

# Check status
helm status cake-shop -n cake-shop
kubectl get all -n cake-shop
```

---

## 🔐 User Roles & Access

| Role | Access Level | Features |
|------|-------------|----------|
| **Customer** | Public + Auth | Browse, Cart, Orders, Wishlist, Reviews |
| **Admin** | Branch-level | Inventory, Orders, Delivery, Staff |
| **Super Admin** | Full System | All branches, Users, Analytics, K8s monitoring |
| **Delivery Staff** | Delivery | Assigned deliveries, status updates |

### Default Seed Users (development only)
```
Super Admin: superadmin@cakeshop.com / SuperAdmin@123
Admin:       admin@cakeshop.com / Admin@1234
Customer:    customer@test.com / Customer@123
```

---

## 📊 Monitoring & Logging

| Service | URL | Purpose |
|---------|-----|---------|
| Grafana | :3100 | Dashboards (App + Infra + Business) |
| Prometheus | :9090 | Metrics scraping & alerting |
| Loki | :3101 | Log aggregation |
| Alertmanager | :9093 | Alert routing (Slack, PagerDuty) |

### Pre-built Grafana Dashboards
- **API Overview**: Request rate, error rate, latency p50/p95/p99
- **Business Metrics**: Orders/hour, Revenue, Popular cakes
- **Database**: Query performance, connections, index usage
- **Kubernetes**: Pod health, HPA, resource utilization
- **Application Logs**: Error logs, audit trail (Loki datasource)

---

## 🏗️ CI/CD Pipeline

GitHub Actions workflow (`.github/workflows/cicd.yml`):

```
PR → Test Backend → Test Frontend → Security Scan
                                          ↓
main push → Build Images → Push to GHCR → Deploy Staging → Deploy Production
release tag → same flow with version tags
```

### Pipeline Stages
1. **Backend Tests**: Jest + Supertest with real PostgreSQL
2. **Frontend Tests**: Vitest + React Testing Library
3. **Security Scan**: Trivy (CVE scan) + npm audit
4. **Docker Build**: Multi-stage builds for backend & frontend
5. **Staging Deploy**: Auto-deploy on `develop` branch push
6. **Production Deploy**: Auto-deploy on `main` branch push via Helm
7. **Smoke Tests**: Health check verification post-deploy
8. **Auto-Rollback**: Helm rollback on deployment failure

---

## 🍰 Cake Categories & Features

| Category | Customization |
|----------|--------------|
| Birthday | Flavor, weight, message, theme, shape |
| Wedding | Multi-tier, photo print, custom design |
| Anniversary | Flavor, message, shape |
| Kids | Character themes, fun shapes |
| Custom | All options + photo upload |
| Cupcakes | Flavor sets, decorations |

---

## 🔒 Security Features

- **HTTPS everywhere** with TLS 1.2/1.3
- **JWT** access tokens (15min) + refresh tokens (7 days)
- **RBAC** with granular permissions per role
- **bcrypt** password hashing (cost factor 12)
- **Rate limiting**: 10 req/s API, 5/min auth, 2/min uploads
- **Helmet.js** security headers
- **CORS** whitelist configuration
- **Input validation** with express-validator + Joi
- **SQL injection prevention** via Sequelize ORM parameterized queries
- **XSS protection** via CSP headers
- **Kubernetes Network Policies** for pod isolation
- **Kubernetes Secrets** for credential management
- **Non-root containers** (UID 1001)
- **Read-only root filesystem** in containers
- **OWASP Top 10** mitigations applied

---

## 📚 API Documentation

Swagger UI available at `/api-docs` when running locally.

### Key Endpoints

```
Auth:         POST /api/auth/register, /login, /refresh, /logout
Cakes:        GET  /api/cakes, /api/cakes/:id, /api/cakes/featured
Orders:       POST /api/orders, GET /api/orders/:id, PATCH /api/orders/:id/status
Cart:         POST /api/cart/add, GET /api/cart, DELETE /api/cart/:itemId
Payments:     POST /api/payments/initiate, /verify, /webhook
Wishlist:     POST /api/wishlist/:cakeId, DELETE /api/wishlist/:cakeId
Reviews:      POST /api/reviews, GET /api/cakes/:id/reviews
Analytics:    GET  /api/analytics/revenue, /orders, /customers (admin+)
Admin:        GET  /api/admin/orders, PATCH /api/admin/orders/:id/status
Super Admin:  GET  /api/superadmin/users, /admins, /audit-logs
Health:       GET  /api/health, /api/health/live, /api/health/ready
Metrics:      GET  /metrics  (Prometheus format)
```

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'feat: add amazing feature'`
4. Push: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

MIT License — Copyright (c) 2025 Celebration Cake Shop Team
