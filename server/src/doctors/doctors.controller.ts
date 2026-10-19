import {
  Controller,
  Delete,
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
import { Transform } from 'class-transformer';
import { IsBoolean, IsMongoId, IsOptional, IsString } from 'class-validator';
import { DoctorsService } from './doctors.service';
import { CreateDoctorDto, UpdateDoctorDto, UpdateDoctorStatusDto } from './dto/doctor.dto';
import { CurrentUser, Roles, Public } from '../common/decorators';
import type { AuthUser } from '../common/decorators';
import { Role } from '../common/enums';
import { PaginationQueryDto } from '../common/dto/pagination.dto';
import { SchedulesService } from '../schedules/schedules.service';
import { UpdateScheduleDto } from '../schedules/dto/schedule.dto';

class ListDoctorsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsMongoId()
  specialization?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Transform(({ value }) => value === undefined ? undefined : value === true || value === 'true')
  @IsBoolean()
  isAvailable?: boolean;
}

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
  findAll(@Query() query: ListDoctorsQueryDto) {
    return this.doctorsService.findAll(query);
  }

  @Get('me')
  @ApiBearerAuth()
  @Roles(Role.DOCTOR)
  getMe(@CurrentUser() user: AuthUser) {
    return this.doctorsService.findOne(user.userId);
  }

  @Patch('me')
  @ApiBearerAuth()
  @Roles(Role.DOCTOR)
  updateMe(
    @Body() dto: UpdateDoctorDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.doctorsService.update(user.userId, dto, user);
  }

  @Get('me/schedule')
  @ApiBearerAuth()
  @Roles(Role.DOCTOR)
  getMySchedule(@CurrentUser() user: AuthUser) {
    return this.schedulesService.getByDoctor(user.userId);
  }

  @Patch('me/schedule')
  @ApiBearerAuth()
  @Roles(Role.DOCTOR)
  updateMySchedule(
    @Body() dto: UpdateScheduleDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.schedulesService.upsert(user.userId, dto, user);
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

  @Delete(':id')
  @ApiBearerAuth()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Remove doctor (Admin only)' })
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.doctorsService.remove(id, user);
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
