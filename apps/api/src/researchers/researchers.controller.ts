import { Controller, Get, Param, Query } from '@nestjs/common';
import { ResearchersService } from './researchers.service';

@Controller('researchers')
export class ResearchersController {
  constructor(private readonly researchersService: ResearchersService) {}

  @Get()
  async findAll(
    @Query('search') search?: string,
    @Query('department') department?: string,
    @Query('expertise') expertise?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.researchersService.findAll({
      search,
      department,
      expertise,
      page: page ? parseInt(page) : 1,
      pageSize: pageSize ? parseInt(pageSize) : 12,
      isPublic: true,
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.researchersService.findPublic(id);
  }
}
