import { Controller, Post, Body, UseGuards, Request, BadRequestException, NotFoundException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AzureADAuthGuard } from './guards';
import { PrismaService } from '../prisma/prisma.service';
import { GraphMailService } from '../email/graph-mail.service';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly prisma: PrismaService,
    private readonly mailService: GraphMailService,
  ) {}

  @Post('login')
  async login(@Body() body: { email: string; password: string }) {
    return this.authService.login(body.email, body.password);
  }

  @Post('register')
  async register(@Body() body: { email: string; password: string; name: string }) {
    const existing = await this.prisma.user.findUnique({ where: { email: body.email } });
    if (existing) throw new BadRequestException('A user with this email already exists');

    const hashedPassword = await bcrypt.hash(body.password, 10);
    const user = await this.prisma.user.create({
      data: { email: body.email, name: body.name, password: hashedPassword, role: 'researcher', isActive: true },
    });

    await this.prisma.researcherProfile.create({
      data: { email: body.email, firstName: body.name?.split(' ')[0] || '', lastName: body.name?.split(' ').slice(1).join(' ') || '', status: 'draft', visibility: 'internal' },
    });

    return this.authService.login(body.email, body.password);
  }

  @Post('azure-ad')
  @UseGuards(AzureADAuthGuard)
  async azureAdLogin(@Request() req: any) {
    return this.authService.loginWithUser(req.user);
  }

  // ── Password Reset Flow ──────────────────────────────────────────

  @Post('forgot-password')
  async forgotPassword(@Body() body: { email: string }) {
    const user = await this.prisma.user.findUnique({ where: { email: body.email } });
    // Always return success to prevent email enumeration
    if (!user || !user.isActive) {
      return { message: 'If that email exists, a reset link has been sent.' };
    }

    // Delete any existing unused tokens for this user
    await this.prisma.passwordResetToken.deleteMany({
      where: { userId: user.id, used: false },
    });

    // Create new token (expires in 1 hour)
    const token = crypto.randomBytes(32).toString('hex');
    await this.prisma.passwordResetToken.create({
      data: {
        token,
        userId: user.id,
        expiresAt: new Date(Date.now() + 3600000), // 1 hour
      },
    });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const resetLink = `${frontendUrl}/reset-password?token=${token}`;

    await this.mailService.sendPasswordReset(user.email, resetLink);

    return { message: 'If that email exists, a reset link has been sent.' };
  }

  @Post('reset-password')
  async resetPassword(@Body() body: { token: string; password: string }) {
    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { token: body.token },
    });

    if (!resetToken || resetToken.used || resetToken.expiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const hashedPassword = await bcrypt.hash(body.password, 10);

    await this.prisma.user.update({
      where: { id: resetToken.userId },
      data: { password: hashedPassword },
    });

    await this.prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { used: true },
    });

    return { message: 'Password has been reset successfully.' };
  }
}
