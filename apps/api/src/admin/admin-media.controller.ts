import {
  Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards,
  UseInterceptors, UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../auth/roles.decorator';

@Controller('admin/media')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin', 'research_admin', 'department_admin')
export class AdminMediaController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  @Get()
  async findAll(
    @Query('researcherId') researcherId?: string,
    @Query('assetType') assetType?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = page ? parseInt(page) : 1;
    const ps = pageSize ? parseInt(pageSize) : 30;
    const where: any = {};
    if (researcherId) where.researcherId = researcherId;
    if (assetType) where.assetType = assetType;

    const [data, total] = await Promise.all([
      this.prisma.mediaAsset.findMany({
        where,
        skip: (p - 1) * ps,
        take: ps,
        orderBy: { createdAt: 'desc' },
        include: {
          researcher: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
      this.prisma.mediaAsset.count({ where }),
    ]);

    return { data, total, page: p, pageSize: ps, totalPages: Math.ceil(total / ps) };
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 50 * 1024 * 1024 },
    }),
  )
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { researcherId?: string; assetType?: string; caption?: string; visibility?: string },
  ) {
    const stored = await this.storage.store(
      file.originalname,
      file.buffer,
      file.mimetype,
    );

    return this.prisma.mediaAsset.create({
      data: {
        fileName: file.originalname,
        filePath: stored.url,
        mimeType: file.mimetype,
        fileSize: file.size,
        assetType: body.assetType || 'image',
        caption: body.caption || null,
        visibility: body.visibility || 'internal',
        researcherId: body.researcherId || null,
      },
    });
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.prisma.mediaAsset.update({ where: { id }, data: body });
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.prisma.mediaAsset.delete({ where: { id } });
  }
}
