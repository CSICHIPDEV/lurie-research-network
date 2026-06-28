# Database Schema

ResearchHub uses **PostgreSQL 16** with **Prisma ORM**.

## Entity Relationship Overview

```
User ──── ResearcherProfile ───┬── ResearcherExpertise ─── ExpertiseTag
                               ├── PublicationResearcher ─── Publication ─── PublicationExpertise
                               ├── ProjectResearcher ─── Project
                               ├── ProcedureService
                               ├── MediaAsset
                               ├── CollaborationRequest
                               └── ApprovalLog

Department ───┬── ResearcherProfile
              ├── Publication
              └── Project

AuditLog ─── User
```

## Core Tables

| Table | Description |
|-------|-------------|
| `User` | Authentication and user accounts |
| `ResearcherProfile` | Researcher bios, contact, metrics |
| `Department` | Organizational departments |
| `ExpertiseTag` | Controlled vocabulary for research areas |
| `Publication` | Research papers, abstracts, posters |
| `Project` | Research projects and studies |
| `ProcedureService` | Services offered by researchers |
| `MediaAsset` | Uploaded images and files |
| `CollaborationRequest` | Incoming collaboration inquiries |
| `ApprovalLog` | Content approval history |
| `AuditLog` | System audit trail |

## Visibility & Status

- **Visibility:** `public`, `internal`, `department`, `admin`, `draft`
- **Profile Status:** `draft`, `submitted`, `needs_changes`, `approved`, `published`, `archived`

## Migrations

```bash
# Create migration
npx prisma migrate dev --name description

# Apply in production
npx prisma migrate deploy

# Reset (dev only)
npx prisma migrate reset
```
