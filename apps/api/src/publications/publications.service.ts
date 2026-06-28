import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PublicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: {
    search?: string;
    department?: string;
    expertise?: string;
    page?: number;
    pageSize?: number;
  }) {
    const { search, department, expertise, page = 1, pageSize = 12 } = query;
    const skip = (page - 1) * pageSize;

    const where: any = {
      visibility: 'public',
      status: 'published',
    };

    if (department) {
      where.department = { name: { contains: department, mode: 'insensitive' } };
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { abstract: { contains: search, mode: 'insensitive' } },
        { authors: { contains: search, mode: 'insensitive' } },
        { keywords: { contains: search, mode: 'insensitive' } },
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
      this.prisma.publication.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { publicationDate: 'desc' },
        include: {
          department: { select: { id: true, name: true } },
          researchers: {
            include: {
              researcher: { select: { id: true, firstName: true, lastName: true } },
            },
          },
          expertiseTags: {
            include: { tag: { select: { id: true, name: true } } },
          },
        },
      }),
      this.prisma.publication.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findOne(id: string) {
    return this.prisma.publication.findFirst({
      where: { id, visibility: 'public', status: 'published' },
      include: {
        department: true,
        researchers: {
          include: {
            researcher: { select: { id: true, firstName: true, lastName: true, title: true, photoUrl: true } },
          },
        },
        expertiseTags: {
          include: { tag: true },
        },
      },
    });
  }
}
