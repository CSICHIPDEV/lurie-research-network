import { Controller, Get, Param, Query } from '@nestjs/common';
import { PublicationsService } from './publications.service';

@Controller('publications')
export class PublicationsController {
  constructor(private readonly publicationsService: PublicationsService) {}

  @Get()
  async findAll(
    @Query('search') search?: string,
    @Query('department') department?: string,
    @Query('expertise') expertise?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.publicationsService.findAll({
      search,
      department,
      expertise,
      page: page ? parseInt(page) : 1,
      pageSize: pageSize ? parseInt(pageSize) : 12,
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.publicationsService.findOne(id);
  }
}
