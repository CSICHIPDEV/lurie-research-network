import { Module } from '@nestjs/common';
import { AdminResearchersController } from './admin-researchers.controller';
import { AdminDepartmentsController } from './admin-departments.controller';
import { AdminPublicationsController } from './admin-publications.controller';
import { AdminExpertiseTagsController } from './admin-expertise-tags.controller';
import { ApprovalsController } from './approvals.controller';
import { AdminProceduresController } from './admin-procedures.controller';
import { AdminMediaController } from './admin-media.controller';
import { ImportController } from './import.controller';
import { DashboardController } from './dashboard.controller';
import { AdminUsersController } from './admin-users.controller';
import { AdminSettingsController } from './admin-settings.controller';

@Module({
  controllers: [
    AdminResearchersController,
    AdminDepartmentsController,
    AdminPublicationsController,
    AdminExpertiseTagsController,
    ApprovalsController,
    AdminProceduresController,
    AdminMediaController,
    ImportController,
    DashboardController,
    AdminUsersController,
    AdminSettingsController,
  ],
})
export class AdminModule {}
