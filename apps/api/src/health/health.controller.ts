import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    let dbStatus = 'disconnected';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      dbStatus = 'connected';
    } catch (e) {
      dbStatus = `error: ${e.message}`;
    }

    return {
      status: 'ok',
      service: 'ResearchHub API',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      database: dbStatus,
    };
  }
}
