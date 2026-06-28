# Changelog

## [1.0.0] — Unreleased

### Added
- Monorepo structure (apps/web, apps/api, packages/shared)
- Docker Compose with PostgreSQL, API, Web, Adminer
- NestJS backend with Prisma ORM
- Health check endpoint (`GET /api/health`)
- Next.js frontend with Tailwind CSS
- Public home page with hero, stats, features
- Navigation bar with search and links
- Prisma schema: 13 models (User, ResearcherProfile, Department, ExpertiseTag, Publication, Project, ProcedureService, MediaAsset, CollaborationRequest, ApprovalLog, AuditLog, and join tables)
- Seed data: 5 departments, 20 researchers, 50 publications, 30 expertise tags, 10 projects, 10 procedures
- Documentation: README, INSTALL, ENVIRONMENT, DATABASE, API, SECURITY, ROADMAP, CHANGELOG
