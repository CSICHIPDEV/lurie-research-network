import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../auth/roles.decorator';

@Controller('admin/settings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
export class AdminSettingsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getAll() {
    const settings = await this.prisma.siteSetting.findMany();
    const map: Record<string, string> = {};
    for (const s of settings) {
      map[s.key] = s.value;
    }
    return {
      emailEnabled: map['email_enabled'] || 'false',
      emailFromAddress: map['email_from_address'] || '',
      graphTenantId: map['email_graph_tenant_id'] || '',
      graphClientId: map['email_graph_client_id'] || '',
      graphClientSecret: map['email_graph_client_secret'] ? '••••••••' : '',
      hasClientSecret: !!map['email_graph_client_secret'],
    };
  }

  @Put()
  async update(@Body() body: {
    emailEnabled?: string;
    emailFromAddress?: string;
    graphTenantId?: string;
    graphClientId?: string;
    graphClientSecret?: string;
  }) {
    const updates: { key: string; value: string }[] = [];

    if (body.emailEnabled !== undefined) {
      updates.push({ key: 'email_enabled', value: body.emailEnabled });
    }
    if (body.emailFromAddress !== undefined) {
      updates.push({ key: 'email_from_address', value: body.emailFromAddress });
    }
    if (body.graphTenantId !== undefined) {
      updates.push({ key: 'email_graph_tenant_id', value: body.graphTenantId });
    }
    if (body.graphClientId !== undefined) {
      updates.push({ key: 'email_graph_client_id', value: body.graphClientId });
    }
    if (body.graphClientSecret !== undefined && body.graphClientSecret !== '••••••••') {
      updates.push({ key: 'email_graph_client_secret', value: body.graphClientSecret });
    }

    for (const u of updates) {
      await this.prisma.siteSetting.upsert({
        where: { key: u.key },
        update: { value: u.value },
        create: { key: u.key, value: u.value, description: 'Email configuration' },
      });
    }

    return { success: true, updated: updates.map(u => u.key) };
  }
}
