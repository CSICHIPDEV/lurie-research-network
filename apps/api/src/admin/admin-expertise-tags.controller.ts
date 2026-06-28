import {
  Controller, Get, Post, Put, Delete, Param, Body, UseGuards,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../auth/roles.decorator';

@Controller('admin/expertise-tags')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin', 'research_admin')
export class AdminExpertiseTagsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async findAll() {
    return this.prisma.expertiseTag.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { researchers: true, publications: true } },
      },
    });
  }

  @Post()
  async create(@Body() body: { name: string; description?: string; category?: string }) {
    return this.prisma.expertiseTag.create({ data: body });
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: { name?: string; description?: string; category?: string; isActive?: boolean }) {
    return this.prisma.expertiseTag.update({ where: { id }, data: body });
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.prisma.expertiseTag.update({ where: { id }, data: { isActive: false } });
  }
}
