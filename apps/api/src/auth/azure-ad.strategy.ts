import { Injectable, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { PrismaService } from '../prisma/prisma.service';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const BearerStrategy = require('passport-azure-ad').BearerStrategy;

@Injectable()
export class AzureADStrategy extends PassportStrategy(BearerStrategy, 'azure-ad') {
  private readonly logger = new Logger(AzureADStrategy.name);
  readonly isConfigured: boolean;

  constructor(private readonly prisma: PrismaService) {
    const clientId = process.env.AZURE_AD_CLIENT_ID || '00000000-0000-0000-0000-000000000000';
    const tenantId = process.env.AZURE_AD_TENANT_ID || 'common';
    const configured = !!(process.env.AZURE_AD_CLIENT_ID && process.env.AZURE_AD_TENANT_ID);

    super({
      identityMetadata: `https://login.microsoftonline.com/${tenantId}/v2.0/.well-known/openid-configuration`,
      clientID: clientId,
      audience: configured ? (process.env.AZURE_AD_AUDIENCE || `api://${clientId}`) : 'api://dummy',
      loggingLevel: process.env.NODE_ENV === 'development' ? 'info' : 'warn',
      passReqToCallback: false,
    });

    this.isConfigured = configured;
    if (!configured) {
      this.logger.warn('Azure AD not configured — Entra ID SSO disabled');
    } else {
      this.logger.log('Azure AD strategy configured');
    }
  }

  async validate(token: any): Promise<any> {
    if (!this.isConfigured) {
      throw new Error('Azure AD is not configured');
    }

    const email = token.preferred_username || token.email || token.upn;
    const name = token.name || `${token.given_name || ''} ${token.family_name || ''}`.trim();
    const roles = token.roles || [];
    const role = this.mapRole(roles, email);

    let user = await this.prisma.user.findUnique({ where: { email } });

    if (!user) {
      user = await this.prisma.user.create({
        data: { email, name: name || email, password: '', role, isActive: true },
      });
    } else if (user.role !== role) {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: { role, name: name || user.name },
      });
    }

    return { id: user.id, email: user.email, name: user.name, role: user.role };
  }

  private mapRole(entraRoles: string[], email: string): string {
    if (entraRoles.includes('ResearchHub.Admin') || entraRoles.includes('ResearchHub.SuperAdmin')) return 'super_admin';
    if (entraRoles.includes('ResearchHub.ResearchAdmin')) return 'research_admin';
    if (entraRoles.includes('ResearchHub.DeptAdmin')) return 'department_admin';
    if (entraRoles.includes('ResearchHub.Researcher')) return 'researcher';
    if (email === process.env.ADMIN_EMAIL) return 'super_admin';
    return 'researcher';
  }
}
