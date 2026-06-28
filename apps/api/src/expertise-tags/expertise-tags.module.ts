import { Module } from '@nestjs/common';
import { ExpertiseTagsController } from './expertise-tags.controller';
import { ExpertiseTagsService } from './expertise-tags.service';

@Module({
  controllers: [ExpertiseTagsController],
  providers: [ExpertiseTagsService],
  exports: [ExpertiseTagsService],
})
export class ExpertiseTagsModule {}
