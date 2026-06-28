import { Injectable, Logger } from '@nestjs/common';

export interface EmailOptions {
  to: string;
  subject: string;
  body: string;
  html?: string;
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);
  private readonly isConfigured: boolean;

  constructor() {
    this.isConfigured = !!(
      process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER
    );
    if (this.isConfigured) {
      this.logger.log('Email notifications configured');
    } else {
      this.logger.warn('SMTP not configured — email notifications disabled');
    }
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    if (!this.isConfigured) {
      this.logger.log(`[EMAIL DISABLED] To: ${options.to}, Subject: ${options.subject}`);
      return false;
    }

    try {
      const nodemailer = await import('nodemailer');
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      await transporter.sendMail({
        from: process.env.SMTP_FROM || 'noreply@researchhub.local',
        to: options.to,
        subject: options.subject,
        text: options.body,
        html: options.html || options.body,
      });

      this.logger.log(`Email sent to ${options.to}: ${options.subject}`);
      return true;
    } catch (err) {
      this.logger.error(`Failed to send email: ${err.message}`);
      return false;
    }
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
}
