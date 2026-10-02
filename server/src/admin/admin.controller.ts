import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  AdminService,
  CreateReceptionistDto,
  UpdateUserStatusDto,
} from './admin.service';
import { CurrentUser, Roles } from '../common/decorators';
import type { AuthUser } from '../common/decorators';
import { Role } from '../common/enums';
import { PaginationQueryDto } from '../common/dto/pagination.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

@ApiTags('Admin')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller({ path: 'admin', version: '1' })
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  @Get('dashboard')
  dashboard() {
    return this.adminService.dashboard();
  }

  @Get('users')
  listUsers(
    @Query() pagination: PaginationQueryDto,
    @Query('search') search?: string,
    @Query('role') role?: Role,
  ) {
    return this.adminService.listUsers({ ...pagination, search, role });
  }

  @Post('receptionists')
  createReceptionist(
    @Body() dto: CreateReceptionistDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.adminService.createReceptionist(dto, user);
  }

  @Patch('users/:id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.adminService.updateUserStatus(id, dto.isActive, user);
  }

  @Get('audit-logs')
  auditLogs(@Query() pagination: PaginationQueryDto) {
    return this.auditLogsService.findAll(pagination.page, pagination.limit);
  }
}
