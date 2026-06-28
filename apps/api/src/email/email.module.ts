import { Global, Module } from '@nestjs/common';
import { GraphMailService } from './graph-mail.service';

@Global()
@Module({
  providers: [GraphMailService],
  exports: [GraphMailService],
})
export class EmailModule {}
