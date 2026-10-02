import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { MedicalRecordsService } from './medical-records.service';
import { CurrentUser, Roles } from '../common/decorators';
import type { AuthUser } from '../common/decorators';
import { Role } from '../common/enums';
import { PaginationQueryDto } from '../common/dto/pagination.dto';

@ApiTags('Medical Records')
@ApiBearerAuth()
@Controller({ path: 'medical-records', version: '1' })
export class MedicalRecordsController {
  constructor(private readonly service: MedicalRecordsService) {}

  @Get('patient/:patientId')
  @Roles(Role.ADMIN, Role.DOCTOR, Role.PATIENT)
  byPatient(
    @Param('patientId') patientId: string,
    @CurrentUser() user: AuthUser,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.service.getByPatient(
      patientId,
      user,
      pagination.page,
      pagination.limit,
    );
  }
}
