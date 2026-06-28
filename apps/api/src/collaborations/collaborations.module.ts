import { Module } from '@nestjs/common';
import { CollaborationsController } from './collaborations.controller';

@Module({
  controllers: [CollaborationsController],
})
export class CollaborationsModule {}
