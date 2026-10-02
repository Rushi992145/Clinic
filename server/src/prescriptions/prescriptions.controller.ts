import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrescriptionsService } from './prescriptions.service';
import { CreatePrescriptionDto } from './dto/prescription.dto';
import { CurrentUser, Roles } from '../common/decorators';
import type { AuthUser } from '../common/decorators';
import { Role } from '../common/enums';
import { PaginationQueryDto } from '../common/dto/pagination.dto';

@ApiTags('Prescriptions')
@ApiBearerAuth()
@Controller({ version: '1' })
export class PrescriptionsController {
  constructor(private readonly service: PrescriptionsService) {}

  @Post('prescriptions')
  @Roles(Role.DOCTOR, Role.ADMIN)
  create(@Body() dto: CreatePrescriptionDto, @CurrentUser() user: AuthUser) {
    return this.service.create(dto, user);
  }

  @Get('prescriptions')
  @Roles(Role.DOCTOR, Role.ADMIN, Role.PATIENT)
  findMine(@CurrentUser() user: AuthUser, @Query() pagination: PaginationQueryDto) {
    return this.service.findMine(user, pagination.page, pagination.limit);
  }

  @Get('prescriptions/:id')
  @Roles(Role.DOCTOR, Role.ADMIN, Role.PATIENT)
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.service.findOne(id, user);
  }

  @Get('patients/:patientId/prescriptions')
  @Roles(Role.DOCTOR, Role.ADMIN, Role.PATIENT)
  byPatient(
    @Param('patientId') patientId: string,
    @CurrentUser() user: AuthUser,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.service.findByPatient(
      patientId,
      user,
      pagination.page,
      pagination.limit,
    );
  }
}
