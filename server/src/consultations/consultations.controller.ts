import { Controller, Get, Post, Patch, Body, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ConsultationsService } from './consultations.service';
import { CreateConsultationDto, UpdateConsultationDto } from './dto/consultation.dto';
import { CurrentUser, Roles } from '../common/decorators';
import type { AuthUser } from '../common/decorators';
import { Role } from '../common/enums';

@ApiTags('Consultations')
@ApiBearerAuth()
@Controller({ path: 'consultations', version: '1' })
export class ConsultationsController {
  constructor(private readonly service: ConsultationsService) {}

  @Post()
  @Roles(Role.DOCTOR, Role.ADMIN)
  create(@Body() dto: CreateConsultationDto, @CurrentUser() user: AuthUser) {
    return this.service.create(dto, user);
  }

  @Post('start')
  @Roles(Role.DOCTOR, Role.ADMIN)
  start(@Body() dto: CreateConsultationDto, @CurrentUser() user: AuthUser) {
    return this.service.startForAppointment(dto.appointmentId, user);
  }

  @Get(':id')
  @Roles(Role.DOCTOR, Role.ADMIN, Role.PATIENT)
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.service.findOne(id, user);
  }

  @Patch(':id')
  @Roles(Role.DOCTOR, Role.ADMIN)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateConsultationDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.update(id, dto, user);
  }

  @Post(':id/complete')
  @Roles(Role.DOCTOR, Role.ADMIN)
  complete(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.service.complete(id, user);
  }
}
