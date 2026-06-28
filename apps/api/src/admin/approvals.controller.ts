import { Controller, Get, Post, Param, Body, UseGuards, Request } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../auth/roles.decorator';

@Controller('admin/approvals')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin', 'research_admin', 'department_admin')
export class ApprovalsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('queue')
  async getQueue() {
    const profiles = await this.prisma.researcherProfile.findMany({
      where: {
        status: { in: ['submitted', 'needs_changes'] },
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        department: { select: { id: true, name: true } },
        expertiseTags: { include: { tag: { select: { id: true, name: true } } } },
      },
    });

    const publications = await this.prisma.publication.findMany({
      where: { status: { in: ['submitted', 'needs_changes'] } },
      orderBy: { updatedAt: 'desc' },
      include: {
        department: { select: { id: true, name: true } },
        researchers: { include: { researcher: { select: { id: true, firstName: true, lastName: true } } } },
      },
    });

    return { profiles, publications };
  }

  @Post(':entityType/:id/submit')
  async submitForReview(
    @Param('entityType') entityType: string,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    const data = { status: 'submitted', updatedAt: new Date() };
    await this.updateEntity(entityType, id, data);
    await this.logApproval(entityType, id, 'submit', 'draft', 'submitted', req.user.id);
    return { success: true, status: 'submitted' };
  }

  @Post(':entityType/:id/approve')
  async approve(
    @Param('entityType') entityType: string,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    const data = { status: 'approved', updatedAt: new Date() };
    await this.updateEntity(entityType, id, data);
    await this.logApproval(entityType, id, 'approve', 'submitted', 'approved', req.user.id);
    return { success: true, status: 'approved' };
  }

  @Post(':entityType/:id/publish')
  async publish(
    @Param('entityType') entityType: string,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    const data = { status: 'published', visibility: 'public', lastReviewed: new Date(), updatedAt: new Date() };
    await this.updateEntity(entityType, id, data);
    await this.logApproval(entityType, id, 'publish', 'approved', 'published', req.user.id);
    return { success: true, status: 'published' };
  }

  @Post(':entityType/:id/request-changes')
  async requestChanges(
    @Param('entityType') entityType: string,
    @Param('id') id: string,
    @Body() body: { comment?: string },
    @Request() req: any,
  ) {
    const data = { status: 'needs_changes', updatedAt: new Date() };
    await this.updateEntity(entityType, id, data);
    await this.logApproval(entityType, id, 'request_changes', 'submitted', 'needs_changes', req.user.id, body.comment);
    return { success: true, status: 'needs_changes' };
  }

  @Post(':entityType/:id/unpublish')
  async unpublish(
    @Param('entityType') entityType: string,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    const data = { status: 'draft', visibility: 'internal', updatedAt: new Date() };
    await this.updateEntity(entityType, id, data);
    await this.logApproval(entityType, id, 'unpublish', 'published', 'draft', req.user.id);
    return { success: true, status: 'draft' };
  }

  @Post(':entityType/:id/archive')
  async archive(
    @Param('entityType') entityType: string,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    const data = { status: 'archived', updatedAt: new Date() };
    await this.updateEntity(entityType, id, data);
    await this.logApproval(entityType, id, 'archive', 'published', 'archived', req.user.id);
    return { success: true, status: 'archived' };
  }

  @Get(':entityType/:id/history')
  async getHistory(
    @Param('entityType') entityType: string,
    @Param('id') id: string,
  ) {
    return this.prisma.approvalLog.findMany({
      where: { entityType, entityId: id },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async updateEntity(entityType: string, id: string, data: any) {
    if (entityType === 'researcher') {
      return this.prisma.researcherProfile.update({ where: { id }, data });
    }
    if (entityType === 'publication') {
      return this.prisma.publication.update({ where: { id }, data });
    }
    throw new Error(`Unknown entity type: ${entityType}`);
  }

  private async logApproval(
    entityType: string,
    entityId: string,
    action: string,
    fromStatus: string,
    toStatus: string,
    userId: string,
    comment?: string,
  ) {
    return this.prisma.approvalLog.create({
      data: {
        entityType,
        entityId,
        action,
        fromStatus,
        toStatus,
        comment: comment || null,
        performedBy: userId,
      },
    });
  }
}
