import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DepartmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.department.findMany({
      include: {
        _count: {
          select: {
            researcherProfiles: true,
            publications: true,
            projects: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    return this.prisma.department.findUnique({
      where: { id },
      include: {
        researcherProfiles: {
          where: { visibility: 'public', status: 'published' },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            credentials: true,
            title: true,
            photoUrl: true,
            shortBio: true,
            verified: true,
            expertiseTags: {
              include: { tag: { select: { id: true, name: true } } },
            },
          },
        },
        publications: {
          where: { visibility: 'public', status: 'published' },
          take: 10,
          orderBy: { publicationDate: 'desc' },
        },
        projects: {
          where: { visibility: 'public' },
          take: 5,
        },
      },
    });
  }
}
