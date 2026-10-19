import {
  IsArray,
  IsBoolean,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDoctorDto {
  @ApiProperty()
  @IsString()
  fullName!: string;

  @ApiProperty({ example: '9876543210' })
  @IsString()
  mobileNumber!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  specializationIds?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  licenseNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  qualification?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  experienceYears?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  bio?: string;

  @ApiPropertyOptional({ description: 'Stored for future use; payments not implemented' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  consultationFee?: number;

  @ApiProperty({ description: 'Clinic where this doctor practices (required for patient booking)' })
  @IsMongoId()
  clinicId!: string;
}

export class UpdateDoctorDto {
  @IsOptional() @IsString() fullName?: string;
  @IsOptional() @IsString() email?: string;
  @IsOptional() @IsArray() @IsMongoId({ each: true }) specializationIds?: string[];
  @IsOptional() @IsString() licenseNumber?: string;
  @IsOptional() @IsString() qualification?: string;
  @IsOptional() @IsNumber() @Min(0) experienceYears?: number;
  @IsOptional() @IsString() bio?: string;
  @IsOptional() @IsNumber() @Min(0) consultationFee?: number;
  @IsOptional() @IsMongoId() clinicId?: string;
  @IsOptional() @IsBoolean() isAvailable?: boolean;
  @IsOptional() @IsArray() @IsString({ each: true }) unavailableDates?: string[];
}

export class UpdateDoctorStatusDto {
  @ApiProperty()
  @IsBoolean()
  isActive!: boolean;
}
