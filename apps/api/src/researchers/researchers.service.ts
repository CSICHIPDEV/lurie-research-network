import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ResearchersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: {
    search?: string;
    department?: string;
    expertise?: string;
    page?: number;
    pageSize?: number;
    isPublic?: boolean;
  }) {
    const { search, department, expertise, page = 1, pageSize = 12, isPublic = false } = query;
    const skip = (page - 1) * pageSize;

    const where: any = {};

    if (isPublic) {
      where.visibility = 'public';
      where.status = 'published';
    }

    if (department) {
      where.department = { name: { contains: department, mode: 'insensitive' } };
    }

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { title: { contains: search, mode: 'insensitive' } },
        { shortBio: { contains: search, mode: 'insensitive' } },
        { institution: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (expertise) {
      where.expertiseTags = {
        some: {
          tag: { name: { contains: expertise, mode: 'insensitive' } },
        },
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.researcherProfile.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { lastName: 'asc' },
        include: {
          department: { select: { id: true, name: true } },
          expertiseTags: {
            include: { tag: { select: { id: true, name: true } } },
          },
          _count: {
            select: {
              publicationLinks: true,
              projects: true,
            },
          },
        },
      }),
      this.prisma.researcherProfile.count({ where }),
    ]);

    return {
      data: data.map((r) => ({
        id: r.id,
        firstName: r.firstName,
        lastName: r.lastName,
        credentials: r.credentials,
        title: r.title,
        institution: r.institution,
        shortBio: r.shortBio,
        photoUrl: r.photoUrl,
        verified: r.verified,
        department: r.department,
        expertiseTags: r.expertiseTags.map((et) => et.tag),
        publicationCount: r._count.publicationLinks,
        projectCount: r._count.projects,
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findOne(id: string) {
    return this.prisma.researcherProfile.findUnique({
      where: { id },
      include: {
        department: true,
        expertiseTags: {
          include: { tag: true },
        },
        publicationLinks: {
          include: {
            publication: {
              include: {
                expertiseTags: { include: { tag: true } },
              },
            },
          },
        },
        projects: {
          include: {
            project: true,
          },
        },
        procedureServices: true,
        mediaAssets: true,
      },
    });
  }

  async findPublic(id: string) {
    const profile = await this.prisma.researcherProfile.findFirst({
      where: { id, visibility: 'public', status: 'published' },
      include: {
        department: true,
        expertiseTags: {
          include: { tag: true },
        },
        publicationLinks: {
          include: {
            publication: {
              include: {
                expertiseTags: { include: { tag: true } },
              },
            },
          },
        },
        projects: {
          include: {
            project: true,
          },
        },
        procedureServices: true,
        mediaAssets: true,
      },
    });

    if (!profile) return null;

    // Filter nested items by visibility
    return {
      ...profile,
      publicationLinks: profile.publicationLinks.filter(
        (pl) => pl.publication.visibility === 'public' && pl.publication.status === 'published',
      ),
      projects: profile.projects.filter((p) => p.project.visibility === 'public'),
      procedureServices: profile.procedureServices.filter((s) => s.visibility === 'public'),
      mediaAssets: profile.mediaAssets.filter((m) => m.visibility === 'public'),
    };
  }
}
