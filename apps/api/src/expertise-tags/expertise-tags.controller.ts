import { Controller, Get } from '@nestjs/common';
import { ExpertiseTagsService } from './expertise-tags.service';

@Controller('expertise-tags')
export class ExpertiseTagsController {
  constructor(private readonly expertiseTagsService: ExpertiseTagsService) {}

  @Get()
  async findAll() {
    return this.expertiseTagsService.findAll();
  }
}
