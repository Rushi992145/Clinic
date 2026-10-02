import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppointmentsService } from './appointments.service';
import { SchedulesService } from '../schedules/schedules.service';
import {
  CreateAppointmentDto,
  RescheduleAppointmentDto,
  CancelAppointmentDto,
} from './dto/appointment.dto';
import { CurrentUser, Roles } from '../common/decorators';
import type { AuthUser } from '../common/decorators';
import { Role, AppointmentStatus } from '../common/enums';
import { PaginationQueryDto } from '../common/dto/pagination.dto';
import { IsDateString, IsMongoId, IsOptional } from 'class-validator';

class AvailableSlotsQuery {
  @IsMongoId()
  doctorId!: string;

  @IsDateString()
  date!: string;

  @IsOptional()
  @IsMongoId()
  clinicId?: string;
}

@ApiTags('Appointments')
@ApiBearerAuth()
@Controller({ path: 'appointments', version: '1' })
export class AppointmentsController {
  constructor(
    private readonly appointmentsService: AppointmentsService,
    private readonly schedulesService: SchedulesService,
  ) {}

  @Get('available-slots')
  @Roles(Role.ADMIN, Role.RECEPTIONIST, Role.PATIENT, Role.DOCTOR)
  @ApiOperation({ summary: 'Get available appointment slots for a doctor/date' })
  availableSlots(@Query() query: AvailableSlotsQuery) {
    return this.schedulesService.getAvailableSlots(query);
  }

  @Post()
  @Roles(Role.ADMIN, Role.RECEPTIONIST, Role.PATIENT)
  create(@Body() dto: CreateAppointmentDto, @CurrentUser() user: AuthUser) {
    return this.appointmentsService.create(dto, user);
  }

  @Get()
  @Roles(Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR, Role.PATIENT)
  findAll(
    @CurrentUser() user: AuthUser,
    @Query() pagination: PaginationQueryDto,
    @Query('doctorId') doctorId?: string,
    @Query('patientId') patientId?: string,
    @Query('clinicId') clinicId?: string,
    @Query('status') status?: AppointmentStatus,
    @Query('date') date?: string,
  ) {
    return this.appointmentsService.findAll(user, {
      ...pagination,
      doctorId,
      patientId,
      clinicId,
      status,
      date,
    });
  }

  @Get('queue/:clinicId')
  @Roles(Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR)
  getQueue(
    @Param('clinicId') clinicId: string,
    @Query('doctorId') doctorId?: string,
    @Query('date') date?: string,
  ) {
    return this.appointmentsService.getQueue(clinicId, doctorId, date);
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR, Role.PATIENT)
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.appointmentsService.findOne(id, user);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.RECEPTIONIST)
  reschedule(
    @Param('id') id: string,
    @Body() dto: RescheduleAppointmentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.appointmentsService.reschedule(id, dto, user);
  }

  @Post(':id/cancel')
  @Roles(Role.ADMIN, Role.RECEPTIONIST, Role.PATIENT, Role.DOCTOR)
  cancel(
    @Param('id') id: string,
    @Body() dto: CancelAppointmentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.appointmentsService.cancel(id, dto, user);
  }

  @Post(':id/check-in')
  @Roles(Role.ADMIN, Role.RECEPTIONIST)
  checkIn(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.appointmentsService.checkIn(id, user);
  }

  @Post(':id/start')
  @Roles(Role.ADMIN, Role.DOCTOR)
  start(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.appointmentsService.start(id, user);
  }

  @Post(':id/complete')
  @Roles(Role.ADMIN, Role.DOCTOR)
  complete(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.appointmentsService.complete(id, user);
  }
}
