import {
  IsDateString,
  IsEnum,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AppointmentStatus } from '../../common/enums';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';

export class CreateAppointmentDto {
  @ApiProperty()
  @IsMongoId()
  patientId!: string;

  @ApiProperty()
  @IsMongoId()
  doctorId!: string;

  @ApiProperty()
  @IsMongoId()
  clinicId!: string;

  @ApiProperty({ example: '2026-09-20' })
  @IsDateString()
  date!: string;

  @ApiProperty({ example: '10:00' })
  @Matches(/^\d{2}:\d{2}$/)
  startTime!: string;

  @ApiProperty({ example: '10:30' })
  @Matches(/^\d{2}:\d{2}$/)
  endTime!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class RescheduleAppointmentDto {
  @ApiProperty({ example: '2026-09-21' })
  @IsDateString()
  date!: string;

  @ApiProperty({ example: '11:00' })
  @Matches(/^\d{2}:\d{2}$/)
  startTime!: string;

  @ApiProperty({ example: '11:30' })
  @Matches(/^\d{2}:\d{2}$/)
  endTime!: string;
}

export class CancelAppointmentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class UpdateAppointmentStatusDto {
  @IsEnum(AppointmentStatus)
  status!: AppointmentStatus;
}

export class ListAppointmentsQueryDto extends PaginationQueryDto {
  @IsOptional() @IsMongoId() doctorId?: string;
  @IsOptional() @IsMongoId() patientId?: string;
  @IsOptional() @IsMongoId() clinicId?: string;
  @IsOptional() @IsEnum(AppointmentStatus) status?: AppointmentStatus;
  @IsOptional() @IsDateString() date?: string;
  @IsOptional() @IsString() from?: string;
  @IsOptional() @IsString() to?: string;
}
