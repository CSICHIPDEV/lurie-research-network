import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../auth/roles.decorator';

@Controller('admin/procedures')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin', 'research_admin', 'department_admin')
export class AdminProceduresController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async findAll(@Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    const p = page ? parseInt(page) : 1;
    const ps = pageSize ? parseInt(pageSize) : 50;
    const [data, total] = await Promise.all([
      this.prisma.procedureService.findMany({
        skip: (p - 1) * ps, take: ps, orderBy: { name: 'asc' },
        include: { researcher: { select: { id: true, firstName: true, lastName: true } } },
      }),
      this.prisma.procedureService.count(),
    ]);
    return { data, total, page: p, pageSize: ps, totalPages: Math.ceil(total / ps) };
  }

  @Post()
  async create(@Body() body: any) {
    return this.prisma.procedureService.create({ data: body });
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.prisma.procedureService.update({ where: { id }, data: body });
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.prisma.procedureService.delete({ where: { id } });
  }
}
