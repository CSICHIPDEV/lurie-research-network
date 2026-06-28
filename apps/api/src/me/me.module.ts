import { Module } from '@nestjs/common';
import { MeController } from './me.controller';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [StorageModule],
  controllers: [MeController],
})
export class MeModule {}
