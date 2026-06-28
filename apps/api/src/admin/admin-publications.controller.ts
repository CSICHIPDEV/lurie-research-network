import {
  Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GraphMailService } from '../email/graph-mail.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../auth/roles.decorator';

@Controller('admin/publications')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin', 'research_admin', 'department_admin')
export class AdminPublicationsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: GraphMailService,
  ) {}

  @Get()
  async findAll(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = page ? parseInt(page) : 1;
    const ps = pageSize ? parseInt(pageSize) : 20;
    const where: any = {};
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { authors: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.publication.findMany({
        where,
        skip: (p - 1) * ps,
        take: ps,
        orderBy: { updatedAt: 'desc' },
        include: {
          department: { select: { id: true, name: true } },
          researchers: { include: { researcher: { select: { id: true, firstName: true, lastName: true } } } },
          expertiseTags: { include: { tag: { select: { id: true, name: true } } } },
        },
      }),
      this.prisma.publication.count({ where }),
    ]);
    return { data, total, page: p, pageSize: ps, totalPages: Math.ceil(total / ps) };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.prisma.publication.findUnique({
      where: { id },
      include: {
        department: true,
        researchers: { include: { researcher: { select: { id: true, firstName: true, lastName: true } } } },
        expertiseTags: { include: { tag: true } },
      },
    });
  }

  @Post()
  async create(@Body() body: any) {
    const { researcherIds, expertiseTagIds, ...data } = body;
    // Convert date strings to Date objects
    if (data.publicationDate && typeof data.publicationDate === 'string') {
      data.publicationDate = new Date(data.publicationDate);
    }
    const publication = await this.prisma.publication.create({
      data: {
        ...data,
        researchers: researcherIds?.length
          ? { create: researcherIds.map((rid: string, i: number) => ({ researcherId: rid, isPrimary: i === 0 })) }
          : undefined,
        expertiseTags: expertiseTagIds?.length
          ? { create: expertiseTagIds.map((tagId: string) => ({ tagId })) }
          : undefined,
      },
    });

    // Notify linked researchers via email
    if (researcherIds?.length) {
      const profiles = await this.prisma.researcherProfile.findMany({
        where: { id: { in: researcherIds } },
        select: { email: true },
      });
      const emails = profiles.map(p => p.email).filter(Boolean) as string[];
      if (emails.length > 0) {
        this.mailService.notifyNewPublication(data.title || 'Untitled', emails);
      }
    }

    return publication;
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    const { researcherIds, expertiseTagIds, ...data } = body;

    // Convert date strings to Date objects
    if (data.publicationDate && typeof data.publicationDate === 'string') {
      data.publicationDate = new Date(data.publicationDate);
    } else if (data.publicationDate === '' || data.publicationDate === null) {
      data.publicationDate = null;
    }

    // Only process researcherIds if explicitly provided (not undefined)
    if (researcherIds !== undefined) {
      await this.prisma.publicationResearcher.deleteMany({ where: { publicationId: id } });
      if (researcherIds.length > 0) {
        await this.prisma.publicationResearcher.createMany({
          data: researcherIds.map((rid: string, i: number) => ({
            publicationId: id, researcherId: rid, isPrimary: i === 0,
          })),
        });
      }
    }
    if (expertiseTagIds !== undefined) {
      await this.prisma.publicationExpertise.deleteMany({ where: { publicationId: id } });
      if (expertiseTagIds.length > 0) {
        await this.prisma.publicationExpertise.createMany({
          data: expertiseTagIds.map((tagId: string) => ({ publicationId: id, tagId })),
        });
      }
    }

    return this.prisma.publication.update({ where: { id }, data });
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.prisma.publication.delete({ where: { id } });
  }
}
