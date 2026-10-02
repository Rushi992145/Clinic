import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class ClinicAddressDto {
  @IsString() line1!: string;
  @IsOptional() @IsString() line2?: string;
  @IsString() city!: string;
  @IsString() state!: string;
  @IsString() pincode!: string;
  @IsOptional() @IsString() country?: string;
}

class WorkingHoursDto {
  @IsString() day!: string;
  @IsString() openTime!: string;
  @IsString() closeTime!: string;
  @IsOptional() @IsBoolean() isClosed?: boolean;
}

export class CreateClinicDto {
  @ApiProperty()
  @IsString()
  name!: string;

  @ApiProperty({ type: ClinicAddressDto })
  @ValidateNested()
  @Type(() => ClinicAddressDto)
  address!: ClinicAddressDto;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ default: 'Asia/Kolkata' })
  @IsOptional()
  @IsString()
  timezone?: string;

  @ApiPropertyOptional({ type: [WorkingHoursDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkingHoursDto)
  workingHours?: WorkingHoursDto[];

  @ApiPropertyOptional({ type: [String], example: ['2026-01-26'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  holidays?: string[];
}

export class UpdateClinicDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @ValidateNested() @Type(() => ClinicAddressDto) address?: ClinicAddressDto;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() timezone?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => WorkingHoursDto) workingHours?: WorkingHoursDto[];
  @IsOptional() @IsArray() @IsString({ each: true }) holidays?: string[];
  @IsOptional() @IsBoolean() isActive?: boolean;
}
