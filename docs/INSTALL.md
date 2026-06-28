# ResearchHub Portal — Installation Guide

## Prerequisites

- **Docker** 24+ and **Docker Compose** v2+
- 4 GB RAM available for containers
- Ports 3000, 4000, 5432, 8080 available

## Quick Install

```bash
cd researchhub
cp .env.example .env
docker compose up --build
```

Wait for all containers to be healthy. First build takes 2-5 minutes.

## Access

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| API | http://localhost:4000/api/health |
| Adminer | http://localhost:8080 |

## Local Development Setup

### Backend

```bash
cd apps/api
npm install
npx prisma generate
npx prisma migrate dev --name init
npx prisma db seed
npm run start:dev
```

### Frontend

```bash
cd apps/web
npm install
npm run dev
```

## Troubleshooting

### Port conflicts
Edit `docker-compose.yml` to change host ports.

### Database connection errors
Ensure PostgreSQL container is healthy: `docker compose ps`

### Prisma migration issues
```bash
docker compose exec researchhub-api npx prisma migrate deploy
```
