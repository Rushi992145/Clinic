import {
  Controller,
  Get,
  Patch,
  Post,
  Body,
  Query,
  Param,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PatientsService } from './patients.service';
import { RegisterPatientDto, UpdatePatientProfileDto } from './dto/patient.dto';
import { CurrentUser, Roles } from '../common/decorators';
import type { AuthUser } from '../common/decorators';
import { Role } from '../common/enums';
import { PaginationQueryDto } from '../common/dto/pagination.dto';

class SearchPatientsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;
}

@ApiTags('Patients')
@ApiBearerAuth()
@Controller({ path: 'patients', version: '1' })
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Post()
  @Roles(Role.ADMIN, Role.RECEPTIONIST)
  @ApiOperation({ summary: 'Register a new patient (Admin/Receptionist)' })
  register(@Body() dto: RegisterPatientDto, @CurrentUser() user: AuthUser) {
    return this.patientsService.registerPatient(dto, user);
  }

  @Get('me')
  @Roles(Role.PATIENT)
  @ApiOperation({ summary: 'Get own patient profile' })
  getMe(@CurrentUser() user: AuthUser) {
    return this.patientsService.getMe(user.userId);
  }

  @Patch('me')
  @Roles(Role.PATIENT)
  @ApiOperation({ summary: 'Update own patient profile' })
  updateMe(@CurrentUser() user: AuthUser, @Body() dto: UpdatePatientProfileDto) {
    return this.patientsService.updateMe(user.userId, dto);
  }

  @Get('me/appointments')
  @Roles(Role.PATIENT)
  getMyAppointments(
    @CurrentUser() user: AuthUser,
    @Query() pagination: PaginationQueryDto,
    @Query('status') status?: string,
    @Query('upcoming') upcoming?: string,
  ) {
    return this.patientsService.getMyAppointments(user.userId, {
      ...pagination,
      status,
      upcoming: upcoming === 'true',
    });
  }

  @Get('me/prescriptions')
  @Roles(Role.PATIENT)
  getMyPrescriptions(
    @CurrentUser() user: AuthUser,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.patientsService.getMyPrescriptions(
      user.userId,
      pagination.page,
      pagination.limit,
    );
  }

  @Get('me/medical-records')
  @Roles(Role.PATIENT)
  getMyRecords(
    @CurrentUser() user: AuthUser,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.patientsService.getMyMedicalRecords(
      user.userId,
      pagination.page,
      pagination.limit,
    );
  }

  @Get('me/reports')
  @Roles(Role.PATIENT)
  getMyReports(
    @CurrentUser() user: AuthUser,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.patientsService.getMyReports(
      user.userId,
      pagination.page,
      pagination.limit,
    );
  }

  @Get('search')
  @Roles(Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR)
  search(@Query() query: SearchPatientsQueryDto, @CurrentUser() user: AuthUser) {
    return this.patientsService.searchPatients(
      query.search || '',
      query.page,
      query.limit,
      user,
    );
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR)
  getPatient(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.patientsService.getPatientBasicInfo(id, user);
  }
}
