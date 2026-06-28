import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { HealthController } from './health/health.controller';
import { ResearchersModule } from './researchers/researchers.module';
import { DepartmentsModule } from './departments/departments.module';
import { PublicationsModule } from './publications/publications.module';
import { ExpertiseTagsModule } from './expertise-tags/expertise-tags.module';
import { SearchModule } from './search/search.module';
import { AuthModule } from './auth/auth.module';
import { AdminModule } from './admin/admin.module';
import { AuditModule } from './audit/audit.module';
import { MeModule } from './me/me.module';
import { CollaborationsModule } from './collaborations/collaborations.module';
import { ProceduresModule } from './procedures/procedures.module';
import { StorageModule } from './storage/storage.module';
import { NotificationModule } from './notifications/notification.module';
import { EmailModule } from './email/email.module';

@Module({
  imports: [
    PrismaModule,
    ResearchersModule,
    DepartmentsModule,
    PublicationsModule,
    ExpertiseTagsModule,
    SearchModule,
    AuthModule,
    AdminModule,
    AuditModule,
    MeModule,
    CollaborationsModule,
    ProceduresModule,
    StorageModule,
    NotificationModule,
    EmailModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
