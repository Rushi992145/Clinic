import {
  IsArray,
  IsDateString,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class VitalsDto {
  @IsOptional() @IsString() bloodPressure?: string;
  @IsOptional() @IsNumber() heartRate?: number;
  @IsOptional() @IsNumber() temperature?: number;
  @IsOptional() @IsNumber() weight?: number;
  @IsOptional() @IsNumber() height?: number;
  @IsOptional() @IsNumber() spo2?: number;
}

export class CreateConsultationDto {
  @ApiProperty()
  @IsMongoId()
  appointmentId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  chiefComplaint?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  symptoms?: string[];

  @ApiPropertyOptional({ type: VitalsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => VitalsDto)
  vitals?: VitalsDto;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  diagnosis?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  doctorNotes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  treatmentPlan?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  followUpDate?: string;
}

export class UpdateConsultationDto {
  @IsOptional() @IsString() chiefComplaint?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) symptoms?: string[];
  @IsOptional() @ValidateNested() @Type(() => VitalsDto) vitals?: VitalsDto;
  @IsOptional() @IsString() diagnosis?: string;
  @IsOptional() @IsString() doctorNotes?: string;
  @IsOptional() @IsString() treatmentPlan?: string;
  @IsOptional() @IsDateString() followUpDate?: string;
  @IsOptional() @IsString() followUpNotes?: string;
}
