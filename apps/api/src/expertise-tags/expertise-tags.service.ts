import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ExpertiseTagsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.expertiseTag.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { researchers: true, publications: true },
        },
      },
    });
  }
}
