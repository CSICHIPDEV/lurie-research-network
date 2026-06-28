# API Documentation

Base URL: `http://localhost:4000/api`

## Health

```
GET /api/health
```

Returns service status and database connectivity.

## Authentication (V1)

```
POST /api/auth/login
Body: { "email": "admin@researchhub.local", "password": "admin123" }
```

Returns JWT token.

## Planned Endpoints (V1)

### Researchers
- `GET /api/researchers` — List/search researchers
- `GET /api/researchers/:id` — Get researcher profile
- `POST /api/researchers` — Create researcher (admin)
- `PUT /api/researchers/:id` — Update researcher (admin)
- `DELETE /api/researchers/:id` — Archive researcher (admin)

### Departments
- `GET /api/departments` — List departments
- `GET /api/departments/:id` — Get department detail
- `POST /api/departments` — Create department (admin)
- `PUT /api/departments/:id` — Update department (admin)

### Publications
- `GET /api/publications` — List/search publications
- `GET /api/publications/:id` — Get publication detail
- `POST /api/publications` — Create publication (admin)
- `PUT /api/publications/:id` — Update publication (admin)

### Expertise Tags
- `GET /api/expertise-tags` — List tags
- `POST /api/expertise-tags` — Create tag (admin)
- `PUT /api/expertise-tags/:id` — Update tag (admin)

### Search
- `GET /api/search?q=&type=&department=&expertise=` — Global search

### Admin
- `GET /api/admin/approval-queue` — Pending approvals
- `POST /api/admin/approve/:id` — Approve content
- `GET /api/admin/audit-logs` — View audit logs
