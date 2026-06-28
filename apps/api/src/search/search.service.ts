import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: string, type?: string) {
    const results: any = {};

    if (!type || type === 'researchers') {
      results.researchers = await this.prisma.researcherProfile.findMany({
        where: {
          visibility: 'public',
          status: 'published',
          OR: [
            { firstName: { contains: query, mode: 'insensitive' } },
            { lastName: { contains: query, mode: 'insensitive' } },
            { title: { contains: query, mode: 'insensitive' } },
            { shortBio: { contains: query, mode: 'insensitive' } },
            { longBio: { contains: query, mode: 'insensitive' } },
            { institution: { contains: query, mode: 'insensitive' } },
          ],
        },
        take: 10,
        include: {
          department: { select: { id: true, name: true } },
          expertiseTags: { include: { tag: { select: { id: true, name: true } } } },
          _count: { select: { publicationLinks: true, projects: true } },
        },
      });
    }

    if (!type || type === 'publications') {
      results.publications = await this.prisma.publication.findMany({
        where: {
          visibility: 'public',
          status: 'published',
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { abstract: { contains: query, mode: 'insensitive' } },
            { authors: { contains: query, mode: 'insensitive' } },
            { keywords: { contains: query, mode: 'insensitive' } },
          ],
        },
        take: 10,
        include: {
          department: { select: { id: true, name: true } },
          researchers: {
            include: { researcher: { select: { id: true, firstName: true, lastName: true } } },
          },
        },
      });
    }

    if (!type || type === 'departments') {
      results.departments = await this.prisma.department.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
          ],
        },
        take: 5,
      });
    }

    return { query, results };
  }
}
