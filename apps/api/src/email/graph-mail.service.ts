import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface EmailOptions {
  to: string | string[];
  subject: string;
  body: string;
  html?: string;
}

@Injectable()
export class GraphMailService {
  private readonly logger = new Logger(GraphMailService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get the configured Graph API settings from the database.
   * Falls back to env vars if no DB settings exist.
   */
  private async getConfig(): Promise<{
    tenantId: string;
    clientId: string;
    clientSecret: string;
    fromEmail: string;
    enabled: boolean;
  } | null> {
    try {
      const [tenantId, clientId, clientSecret, fromEmail, enabled] = await Promise.all([
        this.prisma.siteSetting.findUnique({ where: { key: 'email_graph_tenant_id' } }),
        this.prisma.siteSetting.findUnique({ where: { key: 'email_graph_client_id' } }),
        this.prisma.siteSetting.findUnique({ where: { key: 'email_graph_client_secret' } }),
        this.prisma.siteSetting.findUnique({ where: { key: 'email_from_address' } }),
        this.prisma.siteSetting.findUnique({ where: { key: 'email_enabled' } }),
      ]);

      const tId = tenantId?.value || process.env.GRAPH_TENANT_ID;
      const cId = clientId?.value || process.env.GRAPH_CLIENT_ID;
      const cSecret = clientSecret?.value || process.env.GRAPH_CLIENT_SECRET;
      const from = fromEmail?.value || process.env.EMAIL_FROM || 'noreply@lurieresearch.org';
      const isEnabled = enabled?.value === 'true' || (!enabled && !!(tId && cId && cSecret));

      if (!tId || !cId || !cSecret) return null;

      return { tenantId: tId, clientId: cId, clientSecret: cSecret, fromEmail: from, enabled: isEnabled };
    } catch {
      return null;
    }
  }

  /**
   * Get an OAuth2 access token from Microsoft Graph using client credentials.
   */
  private async getAccessToken(config: { tenantId: string; clientId: string; clientSecret: string }): Promise<string | null> {
    try {
      const res = await fetch(
        `https://login.microsoftonline.com/${config.tenantId}/oauth2/v2.0/token`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: config.clientId,
            client_secret: config.clientSecret,
            scope: 'https://graph.microsoft.com/.default',
            grant_type: 'client_credentials',
          }),
        },
      );

      if (!res.ok) {
        this.logger.error(`Graph auth failed: ${res.status} ${await res.text()}`);
        return null;
      }

      const data = await res.json();
      return data.access_token;
    } catch (err) {
      this.logger.error(`Graph auth error: ${err.message}`);
      return null;
    }
  }

  /**
   * Send email via Microsoft Graph API.
   * POST /users/{fromEmail}/sendMail
   */
  async sendEmail(options: EmailOptions): Promise<boolean> {
    const config = await this.getConfig();
    if (!config || !config.enabled) {
      this.logger.log(`[EMAIL DISABLED] To: ${options.to}, Subject: ${options.subject}`);
      return false;
    }

    try {
      const token = await this.getAccessToken(config);
      if (!token) return false;

      const recipients = (Array.isArray(options.to) ? options.to : [options.to]).map((email) => ({
        emailAddress: { address: email },
      }));

      const message = {
        message: {
          subject: options.subject,
          body: {
            contentType: options.html ? 'HTML' : 'Text',
            content: options.html || options.body,
          },
          from: { emailAddress: { address: config.fromEmail } },
          toRecipients: recipients,
        },
        saveToSentItems: true,
      };

      const res = await fetch(
        `https://graph.microsoft.com/v1.0/users/${config.fromEmail}/sendMail`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(message),
        },
      );

      if (!res.ok) {
        this.logger.error(`Graph sendMail failed: ${res.status} ${await res.text()}`);
        return false;
      }

      this.logger.log(`Email sent via Graph API to ${options.to}: ${options.subject}`);
      return true;
    } catch (err) {
      this.logger.error(`Graph sendMail error: ${err.message}`);
      return false;
    }
  }

  // ── Convenience methods ──────────────────────────────────────────

  async notifyNewPublication(publicationTitle: string, authorEmails: string[]) {
    if (authorEmails.length === 0) return;
    return this.sendEmail({
      to: authorEmails,
      subject: `New Publication: ${publicationTitle}`,
      body: `A new publication has been posted on Lurie Research Network:\n\n"${publicationTitle}"\n\nView it on the portal.`,
      html: `<h2>New Publication Posted</h2><p><strong>"${publicationTitle}"</strong></p><p>Your publication has been added to the Lurie Research Network. <a href="http://localhost:3000/portal">View Portal</a></p>`,
    });
  }

  async notifyCollaborationSubmitted(researcherEmail: string, requesterName: string) {
    return this.sendEmail({
      to: researcherEmail,
      subject: 'New Collaboration Request',
      body: `${requesterName} has submitted a collaboration request. View it in the ResearchHub admin portal.`,
    });
  }

  async notifyApprovalRequired(adminEmail: string, entityType: string, entityName: string) {
    return this.sendEmail({
      to: adminEmail,
      subject: `Approval Required: ${entityType}`,
      body: `"${entityName}" has been submitted for review. Please review it in the ResearchHub approval queue.`,
    });
  }

  async notifyProfilePublished(researcherEmail: string) {
    return this.sendEmail({
      to: researcherEmail,
      subject: 'Your Profile Has Been Published',
      body: 'Your ResearchHub profile has been approved and is now publicly visible.',
    });
  }

  async sendPasswordReset(email: string, resetLink: string) {
    return this.sendEmail({
      to: email,
      subject: 'Password Reset — Lurie Research Network',
      body: `You requested a password reset. Click the link below to reset your password:\n\n${resetLink}\n\nThis link expires in 1 hour. If you did not request this, please ignore this email.`,
      html: `<h2>Password Reset</h2><p>You requested a password reset for your Lurie Research Network account.</p><p><a href="${resetLink}" style="display:inline-block;padding:10px 20px;background:#2563eb;color:#fff;border-radius:6px;text-decoration:none;">Reset Password</a></p><p>This link expires in 1 hour. If you did not request this, please ignore this email.</p>`,
    });
  }
}
