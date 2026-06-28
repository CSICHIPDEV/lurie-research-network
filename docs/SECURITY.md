# Security Policy

## Authentication

- **V1:** Local JWT-based authentication for admin access
- **V2:** Microsoft Entra ID SSO with MFA enforcement
- Public directory access requires no authentication

## Authorization

Role-based access control (RBAC):

| Role | Permissions |
|------|-------------|
| `super_admin` | Full system access, settings, user management |
| `research_admin` | Content approval, taxonomy, analytics |
| `department_admin` | Manage department researchers and content |
| `researcher` | Edit own profile, publications, projects |
| `viewer` | Read-only internal access |

## Data Protection

- Public/internal visibility enforced at API level
- No PHI in public content
- Passwords hashed with bcrypt
- JWT tokens with expiration
- Audit logging for all admin actions

## File Uploads

- File size limited to 10 MB
- MIME type validation
- Virus scanning recommended for production
- Copyright-safe: link to DOI/PubMed, don't host copyrighted PDFs

## Production Checklist

- [ ] Change `JWT_SECRET` to strong random value
- [ ] Change default admin password
- [ ] Enable HTTPS
- [ ] Configure Entra ID SSO (V2)
- [ ] Set up database backups
- [ ] Enable Azure Monitor / Application Insights
- [ ] Review all visibility settings on seed data
