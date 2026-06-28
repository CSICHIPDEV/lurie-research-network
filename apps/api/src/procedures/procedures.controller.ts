import { Controller, Get, Param, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('procedures')
export class ProceduresController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async findAll(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = page ? parseInt(page) : 1;
    const ps = pageSize ? parseInt(pageSize) : 20;
    const where: any = { visibility: 'public' };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.procedureService.findMany({
        where,
        skip: (p - 1) * ps,
        take: ps,
        orderBy: { name: 'asc' },
        include: {
          researcher: { select: { id: true, firstName: true, lastName: true, title: true, photoUrl: true } },
        },
      }),
      this.prisma.procedureService.count({ where }),
    ]);

    return { data, total, page: p, pageSize: ps, totalPages: Math.ceil(total / ps) };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.prisma.procedureService.findFirst({
      where: { id, visibility: 'public' },
      include: {
        researcher: { select: { id: true, firstName: true, lastName: true, title: true, photoUrl: true, email: true } },
      },
    });
  }
}
