import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { DoctorsService } from './doctors.service';
import { CreateDoctorDto, UpdateDoctorDto, UpdateDoctorStatusDto } from './dto/doctor.dto';
import { CurrentUser, Roles, Public } from '../common/decorators';
import type { AuthUser } from '../common/decorators';
import { Role } from '../common/enums';
import { PaginationQueryDto } from '../common/dto/pagination.dto';
import { SchedulesService } from '../schedules/schedules.service';
import { UpdateScheduleDto } from '../schedules/dto/schedule.dto';

@ApiTags('Doctors')
@Controller({ path: 'doctors', version: '1' })
export class DoctorsController {
  constructor(
    private readonly doctorsService: DoctorsService,
    private readonly schedulesService: SchedulesService,
  ) {}

  @Post()
  @ApiBearerAuth()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create doctor (Admin only)' })
  create(
    @Body() dto: CreateDoctorDto,
    @CurrentUser() user: AuthUser,
    @Req() req: Request,
  ) {
    return this.doctorsService.create(dto, user, {
      ip: req.ip,
      ua: req.headers['user-agent'],
    });
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'List doctors' })
  findAll(
    @Query() pagination: PaginationQueryDto,
    @Query('specialization') specialization?: string,
    @Query('search') search?: string,
  ) {
    return this.doctorsService.findAll({ ...pagination, specialization, search });
  }

  @Get('me')
  @ApiBearerAuth()
  @Roles(Role.DOCTOR)
  getMe(@CurrentUser() user: AuthUser) {
    return this.doctorsService.findOne(user.userId);
  }

  @Get(':id')
  @Public()
  findOne(@Param('id') id: string) {
    return this.doctorsService.findOne(id);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.DOCTOR)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDoctorDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.doctorsService.update(id, dto, user);
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @Roles(Role.ADMIN)
  setStatus(
    @Param('id') id: string,
    @Body() dto: UpdateDoctorStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.doctorsService.setStatus(id, dto.isActive, user);
  }

  @Get(':id/schedule')
  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.DOCTOR, Role.RECEPTIONIST, Role.PATIENT)
  getSchedule(@Param('id') id: string) {
    return this.schedulesService.getByDoctor(id);
  }

  @Patch(':id/schedule')
  @ApiBearerAuth()
  @Roles(Role.ADMIN, Role.DOCTOR)
  updateSchedule(
    @Param('id') id: string,
    @Body() dto: UpdateScheduleDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.schedulesService.upsert(id, dto, user);
  }
}
