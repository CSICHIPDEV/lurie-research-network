# ResearchHub Portal

**A centralized researcher profile, publication, expertise, and collaboration website.**

ResearchHub Portal showcases research individuals, their biographies, photos, research papers, expertise, procedures, services, projects, collaborators, and contact/collaboration options. It supports a public-facing research directory and an internal/admin management portal.

---

## Quick Start

```bash
# Clone and enter the project
cd researchhub

# Copy environment file
cp .env.example .env

# Start all services
docker compose up --build
```

The application will be available at:

| Service | URL |
|---------|-----|
| **Frontend** | http://localhost:3000 |
| **Backend API** | http://localhost:4000 |
| **API Health** | http://localhost:4000/api/health |
| **Adminer (DB)** | http://localhost:8080 |

### Default Admin Login

- **Email:** admin@researchhub.local
- **Password:** admin123

---

## Architecture

```
researchhub/
├── apps/
│   ├── web/          # Next.js frontend (React + TypeScript + Tailwind)
│   └── api/          # NestJS backend (TypeScript + Prisma + PostgreSQL)
├── packages/
│   └── shared/       # Shared TypeScript types
├── infra/
│   └── docker/       # Dockerfiles
├── docs/             # Documentation
├── docker-compose.yml
└── .env.example
```

### Tech Stack

- **Frontend:** Next.js 14, React 18, TypeScript, Tailwind CSS
- **Backend:** NestJS 10, TypeScript, Prisma ORM
- **Database:** PostgreSQL 16
- **Search:** PostgreSQL full-text (V1)
- **Auth:** Local JWT (V1)
- **Storage:** Local filesystem (V1)
- **Deployment:** Docker Compose

---

## Development

### Prerequisites

- Docker & Docker Compose
- Node.js 20+ (for local development without Docker)
- PostgreSQL 16 (if running outside Docker)

### Local Development (without Docker)

```bash
# Backend
cd apps/api
npm install
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run start:dev

# Frontend (in another terminal)
cd apps/web
npm install
npm run dev
```

### Database

```bash
# View database via Adminer
open http://localhost:8080
# System: PostgreSQL
# Server: researchhub-db
# Username: researchhub
# Password: researchhub_secret
# Database: researchhub
```

---

## Version Roadmap

| Version | Theme | Status |
|---------|-------|--------|
| **V1** | Foundation + Public Directory | 🚧 In Progress |
| V2 | Collaboration + Integrations + Internal Portal | 📋 Planned |
| V3 | AI + Analytics + Research Intelligence | 📋 Planned |

---

## Documentation

- [INSTALL.md](docs/INSTALL.md) — Detailed installation guide
- [ENVIRONMENT.md](docs/ENVIRONMENT.md) — Environment variables reference
- [DATABASE.md](docs/DATABASE.md) — Database schema and migrations
- [API.md](docs/API.md) — API endpoints documentation
- [SECURITY.md](docs/SECURITY.md) — Security policies
- [ROADMAP.md](docs/ROADMAP.md) — Version roadmap
- [CHANGELOG.md](CHANGELOG.md) — Release history

---

## License

Proprietary — All rights reserved.
