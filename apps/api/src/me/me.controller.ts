import { Controller, Get, Put, Post, Delete, Param, Body, UseGuards, Request, BadRequestException, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards';
import { StorageService } from '../storage/storage.service';
import * as bcrypt from 'bcryptjs';

@Controller('me')
@UseGuards(JwtAuthGuard)
export class MeController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  @Get()
  async getProfile(@Request() req: any) {
    const user = await this.prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, email: true, name: true, role: true },
    });

    const profile = await this.prisma.researcherProfile.findFirst({
      where: { email: user?.email },
      include: {
        department: true,
        expertiseTags: { include: { tag: true } },
        publicationLinks: {
          include: {
            publication: {
              include: { expertiseTags: { include: { tag: true } } },
            },
          },
        },
        projects: { include: { project: true } },
        procedureServices: true,
      },
    });

    return { user, profile };
  }

  @Put('profile')
  async updateProfile(@Request() req: any, @Body() body: any) {
    const user = await this.prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) throw new Error('User not found');

    const existing = await this.prisma.researcherProfile.findFirst({
      where: { email: user.email },
    });

    if (existing) {
      return this.prisma.researcherProfile.update({
        where: { id: existing.id },
        data: {
          firstName: body.firstName,
          lastName: body.lastName,
          credentials: body.credentials,
          title: body.title,
          shortBio: body.shortBio,
          longBio: body.longBio,
          phone: body.phone,
          officeLocation: body.officeLocation,
          orcid: body.orcid,
          linkedin: body.linkedin,
          personalWebsite: body.personalWebsite,
        },
      });
    }

    return this.prisma.researcherProfile.create({
      data: {
        email: user.email,
        firstName: body.firstName || user.name?.split(' ')[0] || '',
        lastName: body.lastName || user.name?.split(' ').slice(1).join(' ') || '',
        credentials: body.credentials,
        title: body.title,
        shortBio: body.shortBio,
        longBio: body.longBio,
        phone: body.phone,
        officeLocation: body.officeLocation,
        orcid: body.orcid,
        linkedin: body.linkedin,
        personalWebsite: body.personalWebsite,
        status: 'draft',
        visibility: 'internal',
      },
    });
  }

  @Post('photo')
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: 5 * 1024 * 1024 } }))
  async uploadPhoto(@Request() req: any, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file uploaded');
    const user = await this.prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) throw new Error('User not found');

    const profile = await this.prisma.researcherProfile.findFirst({ where: { email: user.email } });
    if (!profile) throw new Error('Create your profile first');

    const stored = await this.storage.store(file.originalname, file.buffer, file.mimetype, 'researcher-photos');
    await this.prisma.researcherProfile.update({
      where: { id: profile.id },
      data: { photoUrl: stored.url },
    });

    return { photoUrl: stored.url };
  }

  @Post('publications')
  async addPublication(@Request() req: any, @Body() body: {
    title: string;
    authors?: string;
    journal?: string;
    publicationDate?: string;
    doi?: string;
    externalLink?: string;
    abstract?: string;
  }) {
    const user = await this.prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) throw new Error('User not found');

    const profile = await this.prisma.researcherProfile.findFirst({
      where: { email: user.email },
    });
    if (!profile) throw new Error('Create your profile first');

    const pub = await this.prisma.publication.create({
      data: {
        title: body.title,
        authors: body.authors || null,
        journal: body.journal || null,
        publicationDate: body.publicationDate ? new Date(body.publicationDate) : null,
        doi: body.doi || null,
        externalLink: body.externalLink || null,
        abstract: body.abstract || null,
        visibility: 'internal',
        status: 'draft',
      },
    });

    await this.prisma.publicationResearcher.create({
      data: {
        publicationId: pub.id,
        researcherId: profile.id,
        isPrimary: true,
      },
    });

    return pub;
  }

  @Delete('publications/:id')
  async removePublication(@Request() req: any, @Param('id') id: string) {
    const user = await this.prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) throw new Error('User not found');

    const profile = await this.prisma.researcherProfile.findFirst({
      where: { email: user.email },
    });
    if (!profile) throw new Error('Create your profile first');

    // Verify this publication belongs to the researcher
    const link = await this.prisma.publicationResearcher.findFirst({
      where: { publicationId: id, researcherId: profile.id },
    });
    if (!link) throw new Error('Publication not found');

    await this.prisma.publicationResearcher.delete({ where: { id: link.id } });
    await this.prisma.publication.delete({ where: { id } });

    return { success: true };
  }

  @Put('password')
  async changePassword(@Request() req: any, @Body() body: { currentPassword: string; newPassword: string }) {
    const user = await this.prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) throw new Error('User not found');

    const valid = await bcrypt.compare(body.currentPassword, user.password);
    if (!valid) throw new BadRequestException('Current password is incorrect');

    const hashedPassword = await bcrypt.hash(body.newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    return { success: true, message: 'Password changed successfully' };
  }
}
