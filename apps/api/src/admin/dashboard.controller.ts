import { Controller, Get, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../auth/roles.decorator';

@Controller('admin/dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin', 'research_admin', 'department_admin')
export class DashboardController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getMetrics() {
    const [
      totalResearchers,
      publishedResearchers,
      draftResearchers,
      totalPublications,
      totalDepartments,
      totalProjects,
      totalProcedures,
      totalCollaborations,
      pendingCollaborations,
      pendingApprovals,
      totalMedia,
      recentActivity,
    ] = await Promise.all([
      this.prisma.researcherProfile.count(),
      this.prisma.researcherProfile.count({ where: { status: 'published' } }),
      this.prisma.researcherProfile.count({ where: { status: 'draft' } }),
      this.prisma.publication.count(),
      this.prisma.department.count(),
      this.prisma.project.count(),
      this.prisma.procedureService.count(),
      this.prisma.collaborationRequest.count(),
      this.prisma.collaborationRequest.count({ where: { status: 'submitted' } }),
      this.prisma.researcherProfile.count({ where: { status: { in: ['submitted', 'needs_changes'] } } }),
      this.prisma.mediaAsset.count(),
      this.prisma.auditLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, email: true, name: true } } },
      }),
    ]);

    // Department breakdown
    const departments = await this.prisma.department.findMany({
      include: {
        _count: { select: { researcherProfiles: true, publications: true, projects: true } },
      },
    });

    // Recent publications
    const recentPublications = await this.prisma.publication.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        department: { select: { id: true, name: true } },
        researchers: { include: { researcher: { select: { id: true, firstName: true, lastName: true } } } },
      },
    });

    // Recent collaboration requests
    const recentCollaborations = await this.prisma.collaborationRequest.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        researcher: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    return {
      counts: {
        researchers: totalResearchers,
        publishedResearchers,
        draftResearchers,
        publications: totalPublications,
        departments: totalDepartments,
        projects: totalProjects,
        procedures: totalProcedures,
        collaborations: totalCollaborations,
        pendingCollaborations,
        pendingApprovals,
        media: totalMedia,
      },
      departments: departments.map((d) => ({
        id: d.id,
        name: d.name,
        researchers: d._count.researcherProfiles,
        publications: d._count.publications,
        projects: d._count.projects,
      })),
      recentPublications,
      recentCollaborations,
      recentActivity,
    };
  }
}
