import {
  Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards, Request,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../auth/roles.decorator';
import * as bcrypt from 'bcryptjs';

@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
export class AdminUsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async findAll(
    @Query('search') search?: string,
    @Query('role') role?: string,
    @Query('isActive') isActive?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = page ? parseInt(page) : 1;
    const ps = pageSize ? parseInt(pageSize) : 20;
    const where: any = {};

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (role) where.role = role;
    if (isActive !== undefined) where.isActive = isActive === 'true';

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip: (p - 1) * ps,
        take: ps,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, email: true, name: true, role: true, isActive: true,
          createdAt: true, updatedAt: true,
          researcherProfile: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { data, total, page: p, pageSize: ps, totalPages: Math.ceil(total / ps) };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true, email: true, name: true, role: true, isActive: true,
        createdAt: true, updatedAt: true,
        researcherProfile: { select: { id: true, firstName: true, lastName: true, title: true } },
      },
    });
  }

  @Post()
  async create(@Body() body: {
    email: string;
    name: string;
    password: string;
    role: string;
  }) {
    const hashedPassword = await bcrypt.hash(body.password, 10);
    return this.prisma.user.create({
      data: {
        email: body.email,
        name: body.name,
        password: hashedPassword,
        role: body.role || 'researcher',
        isActive: true,
      },
      select: { id: true, email: true, name: true, role: true, isActive: true, createdAt: true },
    });
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: {
    email?: string;
    name?: string;
    role?: string;
    isActive?: boolean;
    password?: string;
  }) {
    const data: any = {};
    if (body.email) data.email = body.email;
    if (body.name) data.name = body.name;
    if (body.role) data.role = body.role;
    if (body.isActive !== undefined) data.isActive = body.isActive;
    if (body.password) data.password = await bcrypt.hash(body.password, 10);

    return this.prisma.user.update({
      where: { id },
      data,
      select: { id: true, email: true, name: true, role: true, isActive: true, updatedAt: true },
    });
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Request() req: any) {
    // Prevent self-deletion
    if (id === req.user.id) {
      throw new Error('Cannot delete your own account');
    }
    return this.prisma.user.delete({ where: { id } });
  }

  @Post(':id/reset-password')
  async resetPassword(@Param('id') id: string, @Body() body: { password: string }) {
    const hashedPassword = await bcrypt.hash(body.password, 10);
    return this.prisma.user.update({
      where: { id },
      data: { password: hashedPassword },
      select: { id: true, email: true },
    });
  }
}
