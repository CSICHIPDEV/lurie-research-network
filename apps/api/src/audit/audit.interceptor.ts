import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, user } = request;
    const entityType = this.getEntityType(url);
    const action = this.getAction(method);

    // Only log admin mutations
    if (!url.startsWith('/api/admin/') || method === 'GET') {
      return next.handle();
    }

    return next.handle().pipe(
      tap(async (result) => {
        try {
          await this.prisma.auditLog.create({
            data: {
              action,
              entityType,
              entityId: result?.id || this.extractIdFromUrl(url),
              details: JSON.stringify({
                method,
                url,
                body: this.sanitize(request.body),
              }),
              ipAddress: request.ip,
              userId: user?.id,
            },
          });
        } catch (e) {
          console.error('Audit log error:', e.message);
        }
      }),
    );
  }

  private getEntityType(url: string): string {
    if (url.includes('/admin/researchers')) return 'researcher';
    if (url.includes('/admin/departments')) return 'department';
    if (url.includes('/admin/publications')) return 'publication';
    if (url.includes('/admin/expertise-tags')) return 'expertise_tag';
    return 'unknown';
  }

  private getAction(method: string): string {
    switch (method) {
      case 'POST': return 'create';
      case 'PUT': return 'update';
      case 'DELETE': return 'delete';
      default: return method.toLowerCase();
    }
  }

  private extractIdFromUrl(url: string): string | null {
    const match = url.match(/\/([a-f0-9-]{36})/);
    return match ? match[1] : null;
  }

  private sanitize(body: any): any {
    if (!body) return {};
    const { password, ...safe } = body;
    return safe;
  }
}
