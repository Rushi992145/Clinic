import { Controller, Get, Post, Patch, Delete, Body, Param, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import type { Request } from 'express';
import {
  AdminService,
  CreateReceptionistDto,
  SendAdminNotificationDto,
  UpdateUserStatusDto,
  UpdateReceptionistDto,
} from './admin.service';
import { CurrentUser, Roles } from '../common/decorators';
import type { AuthUser } from '../common/decorators';
import { Role } from '../common/enums';
import { PaginationQueryDto } from '../common/dto/pagination.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreateDoctorDto } from '../doctors/dto/doctor.dto';
import { DoctorsService } from '../doctors/doctors.service';

class AdminUsersQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}

@ApiTags('Admin')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller({ path: 'admin', version: '1' })
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly auditLogsService: AuditLogsService,
    private readonly doctorsService: DoctorsService,
  ) {}

  @Get('dashboard')
  dashboard() {
    return this.adminService.dashboard();
  }

  @Get('dashboard/stats')
  dashboardStats() {
    return this.adminService.dashboard();
  }

  @Get('dashboard/appointment-trends')
  appointmentTrends(@Query('days') days?: string) {
    return this.adminService.appointmentTrends(Number(days) || 14);
  }

  @Get('dashboard/doctor-activity')
  doctorActivity() {
    return this.adminService.doctorActivity();
  }

  @Get('users')
  listUsers(@Query() query: AdminUsersQueryDto) {
    return this.adminService.listUsers(query);
  }

  @Get('users/:id')
  getUser(@Param('id') id: string) {
    return this.adminService.getUser(id);
  }

  @Post('receptionists')
  createReceptionist(
    @Body() dto: CreateReceptionistDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.adminService.createReceptionist(dto, user);
  }

  @Post('doctors')
  createDoctor(
    @Body() dto: CreateDoctorDto,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ) {
    return this.doctorsService.create(dto, user, {
      ip: req.ip,
      ua: req.headers['user-agent'],
    });
  }

  @Patch('users/:id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.adminService.updateUserStatus(id, dto.isActive, user);
  }

  @Patch('users/:id')
  updateReceptionist(
    @Param('id') id: string,
    @Body() dto: UpdateReceptionistDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.adminService.updateReceptionist(id, dto, user);
  }

  @Delete('users/:id')
  removeReceptionist(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.adminService.removeReceptionist(id, user);
  }

  @Post('notifications/send')
  sendNotification(@Body() dto: SendAdminNotificationDto) {
    return this.adminService.sendNotification(dto);
  }

  @Get('audit-logs')
  auditLogs(@Query() pagination: PaginationQueryDto) {
    return this.auditLogsService.findAll(pagination.page, pagination.limit);
  }
}
