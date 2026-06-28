import { Controller, Get, Post, Put, Param, Body, Query, UseGuards, Request } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../auth/roles.decorator';

@Controller('collaborations')
export class CollaborationsController {
  constructor(private readonly prisma: PrismaService) {}

  // Public: submit a collaboration request
  @Post()
  async submit(@Body() body: {
    researcherId: string;
    requesterName: string;
    requesterEmail: string;
    organization?: string;
    requestType: string;
    projectSummary?: string;
    timeline?: string;
    internalNotes?: string;
  }) {
    return this.prisma.collaborationRequest.create({
      data: {
        researcherId: body.researcherId,
        requesterName: body.requesterName,
        requesterEmail: body.requesterEmail,
        organization: body.organization || null,
        requestType: body.requestType,
        projectSummary: body.projectSummary || null,
        timeline: body.timeline || null,
        internalNotes: body.internalNotes || null,
        status: 'submitted',
      },
    });
  }

  // Admin: list all requests
  @Get('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'research_admin', 'department_admin')
  async findAll(
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = page ? parseInt(page) : 1;
    const ps = pageSize ? parseInt(pageSize) : 20;
    const where: any = {};
    if (status) where.status = status;

    const [data, total] = await Promise.all([
      this.prisma.collaborationRequest.findMany({
        where,
        skip: (p - 1) * ps,
        take: ps,
        orderBy: { createdAt: 'desc' },
        include: {
          researcher: { select: { id: true, firstName: true, lastName: true, title: true, email: true } },
        },
      }),
      this.prisma.collaborationRequest.count({ where }),
    ]);

    return { data, total, page: p, pageSize: ps, totalPages: Math.ceil(total / ps) };
  }

  // Admin: update status
  @Put('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'research_admin', 'department_admin')
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { status: string; internalNotes?: string },
  ) {
    return this.prisma.collaborationRequest.update({
      where: { id },
      data: {
        status: body.status,
        internalNotes: body.internalNotes,
      },
    });
  }
}
