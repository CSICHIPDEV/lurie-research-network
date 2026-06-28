# Environment Variables

Copy `.env.example` to `.env` and adjust as needed.

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `postgresql://researchhub:researchhub_secret@researchhub-db:5432/researchhub` | PostgreSQL connection string |
| `API_PORT` | `4000` | Backend API port |
| `NODE_ENV` | `development` | Environment mode |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | API URL for frontend |
| `JWT_SECRET` | `dev-secret-change-in-production` | JWT signing secret |
| `ADMIN_EMAIL` | `admin@researchhub.local` | Default admin email |
| `ADMIN_PASSWORD` | `admin123` | Default admin password |
| `UPLOAD_DIR` | `./uploads` | Local file upload directory |
| `MAX_FILE_SIZE` | `10485760` | Max upload size in bytes (10 MB) |
| `SEARCH_PROVIDER` | `postgres` | Search backend (postgres/meilisearch) |

## Production

For production, change:
- `JWT_SECRET` to a strong random string
- `ADMIN_PASSWORD` to a strong password
- `NODE_ENV` to `production`
