import {
  Controller, Get, Post, Put, Delete, Param, Body, Query,
  UseGuards, UseInterceptors, UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../auth/roles.decorator';

@Controller('admin/researchers')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin', 'research_admin', 'department_admin')
export class AdminResearchersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  @Get()
  async findAll(
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('institution') institution?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = page ? parseInt(page) : 1;
    const ps = pageSize ? parseInt(pageSize) : 20;
    const where: any = {};

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (status) where.status = status;
    if (institution) where.institution = { contains: institution, mode: 'insensitive' };

    const [data, total] = await Promise.all([
      this.prisma.researcherProfile.findMany({
        where,
        skip: (p - 1) * ps,
        take: ps,
        orderBy: { updatedAt: 'desc' },
        include: {
          department: { select: { id: true, name: true } },
          expertiseTags: { include: { tag: { select: { id: true, name: true } } } },
        },
      }),
      this.prisma.researcherProfile.count({ where }),
    ]);

    return { data, total, page: p, pageSize: ps, totalPages: Math.ceil(total / ps) };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.prisma.researcherProfile.findUnique({
      where: { id },
      include: {
        department: true,
        expertiseTags: { include: { tag: true } },
        publicationLinks: { include: { publication: true } },
        projects: { include: { project: true } },
        procedureServices: true,
        mediaAssets: true,
      },
    });
  }

  @Post()
  async create(@Body() body: any) {
    const { expertiseTagIds, ...data } = body;
    const profile = await this.prisma.researcherProfile.create({
      data: {
        ...data,
        expertiseTags: expertiseTagIds?.length
          ? { create: expertiseTagIds.map((tagId: string) => ({ tagId })) }
          : undefined,
      },
      include: {
        department: { select: { id: true, name: true } },
        expertiseTags: { include: { tag: { select: { id: true, name: true } } } },
      },
    });
    return profile;
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    const { expertiseTagIds, ...data } = body;

    // Update expertise tags if provided
    if (expertiseTagIds) {
      await this.prisma.researcherExpertise.deleteMany({ where: { researcherId: id } });
      if (expertiseTagIds.length > 0) {
        await this.prisma.researcherExpertise.createMany({
          data: expertiseTagIds.map((tagId: string) => ({ researcherId: id, tagId })),
        });
      }
    }

    return this.prisma.researcherProfile.update({
      where: { id },
      data,
      include: {
        department: { select: { id: true, name: true } },
        expertiseTags: { include: { tag: { select: { id: true, name: true } } } },
      },
    });
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.prisma.researcherProfile.update({
      where: { id },
      data: { status: 'archived' },
    });
  }

  @Post(':id/photo')
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  async uploadPhoto(@Param('id') id: string, @UploadedFile() file: Express.Multer.File) {
    const stored = await this.storage.store(
      file.originalname,
      file.buffer,
      file.mimetype,
    );
    return this.prisma.researcherProfile.update({
      where: { id },
      data: { photoUrl: stored.url },
    });
  }
}
