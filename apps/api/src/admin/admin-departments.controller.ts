import {
  Controller, Get, Post, Put, Delete, Param, Body, UseGuards,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../auth/roles.decorator';

@Controller('admin/departments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin', 'research_admin')
export class AdminDepartmentsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async findAll() {
    return this.prisma.department.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { researcherProfiles: true, publications: true, projects: true } },
      },
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.prisma.department.findUnique({ where: { id } });
  }

  @Post()
  async create(@Body() body: { name: string; description?: string }) {
    return this.prisma.department.create({ data: body });
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: { name?: string; description?: string }) {
    return this.prisma.department.update({ where: { id }, data: body });
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.prisma.department.delete({ where: { id } });
  }
}
