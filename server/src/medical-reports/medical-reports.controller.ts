import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UploadedFile,
  UseInterceptors,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { MedicalReportsService } from './medical-reports.service';
import { CurrentUser, Roles } from '../common/decorators';
import type { AuthUser } from '../common/decorators';
import { Role } from '../common/enums';
import { IsMongoId, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../common/dto/pagination.dto';

class UploadReportDto {
  @IsOptional()
  @IsMongoId()
  patientId?: string;

  @IsOptional()
  @IsMongoId()
  appointmentId?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  reportType?: string;
}

@ApiTags('Medical Reports')
@ApiBearerAuth()
@Controller({ path: 'medical-reports', version: '1' })
export class MedicalReportsController {
  constructor(private readonly service: MedicalReportsService) {}

  @Post('upload')
  @Roles(Role.ADMIN, Role.DOCTOR, Role.PATIENT)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        patientId: { type: 'string' },
        appointmentId: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string' },
        reportType: { type: 'string' },
      },
      required: ['file'],
    },
  })
  upload(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: UploadReportDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.upload(file, body, user);
  }

  @Get()
  @Roles(Role.ADMIN, Role.DOCTOR, Role.PATIENT)
  findMine(@CurrentUser() user: AuthUser, @Query() pagination: PaginationQueryDto) {
    return this.service.findMine(user, pagination.page, pagination.limit);
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.DOCTOR, Role.PATIENT)
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.service.findOne(id, user);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.DOCTOR, Role.PATIENT)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.service.softDelete(id, user);
  }
}
