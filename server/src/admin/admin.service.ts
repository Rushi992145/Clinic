import {
  Injectable,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Appointment, AppointmentDocument } from '../appointments/schemas/appointment.schema';
import { Consultation, ConsultationDocument } from '../consultations/schemas/consultation.schema';
import { UsersService } from '../users/users.service';
import { Role, AppointmentStatus, AuditAction } from '../common/enums';
import { AuthUser } from '../common/decorators';
import { normalizeMobileNumber } from '../common/utils';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { ConfigService } from '@nestjs/config';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReceptionistDto {
  @ApiProperty()
  @IsString()
  fullName!: string;

  @ApiProperty()
  @IsString()
  mobileNumber!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  email?: string;
}

export class UpdateUserStatusDto {
  @ApiProperty()
  @IsBoolean()
  isActive!: boolean;
}

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Appointment.name)
    private readonly appointmentModel: Model<AppointmentDocument>,
    @InjectModel(Consultation.name)
    private readonly consultationModel: Model<ConsultationDocument>,
    private readonly usersService: UsersService,
    private readonly auditLogsService: AuditLogsService,
    private readonly configService: ConfigService,
  ) {}

  async dashboard() {
    const tz = this.configService.get<string>('app.timezone') || 'Asia/Kolkata';
    const today = new Date().toLocaleDateString('en-CA', { timeZone: tz });
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalPatients,
      totalDoctors,
      totalAppointments,
      todayAppointments,
      completedConsultations,
      cancelledAppointments,
      newPatients,
    ] = await Promise.all([
      this.userModel.countDocuments({ role: Role.PATIENT, isDeleted: false }),
      this.userModel.countDocuments({
        role: Role.DOCTOR,
        isDeleted: false,
        isActive: true,
      }),
      this.appointmentModel.countDocuments({ isDeleted: false }),
      this.appointmentModel.countDocuments({ date: today, isDeleted: false }),
      this.consultationModel.countDocuments({}),
      this.appointmentModel.countDocuments({
        status: AppointmentStatus.CANCELLED,
        isDeleted: false,
      }),
      this.userModel.countDocuments({
        role: Role.PATIENT,
        isDeleted: false,
        createdAt: { $gte: weekAgo },
      }),
    ]);

    return {
      message: 'Admin dashboard',
      data: {
        totalPatients,
        totalDoctors,
        totalAppointments,
        todayAppointments,
        completedConsultations,
        cancelledAppointments,
        newPatients,
        generatedAt: new Date().toISOString(),
      },
    };
  }

  async listUsers(params: {
    search?: string;
    role?: Role;
    page?: number;
    limit?: number;
  }) {
    const result = await this.usersService.searchUsers(params);
    return {
      message: 'Users retrieved',
      data: {
        data: result.data.map((u) => this.usersService.toSafeUser(u)),
        pagination: result.pagination,
      },
    };
  }

  async createReceptionist(dto: CreateReceptionistDto, actor: AuthUser) {
    if (actor.role !== Role.ADMIN) throw new ForbiddenException();
    const mobile = normalizeMobileNumber(dto.mobileNumber);
    if (await this.usersService.findByMobile(mobile)) {
      throw new ConflictException('Mobile number already registered');
    }

    const user = await this.usersService.create({
      mobileNumber: mobile,
      fullName: dto.fullName,
      role: Role.RECEPTIONIST,
      email: dto.email,
    });

    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.RECEPTIONIST_CREATED,
      entityType: 'User',
      entityId: user._id.toString(),
    });

    return {
      message: 'Receptionist created',
      data: this.usersService.toSafeUser(user),
    };
  }

  async updateUserStatus(userId: string, isActive: boolean, actor: AuthUser) {
    if (actor.role !== Role.ADMIN) throw new ForbiddenException();
    if (actor.userId === userId) {
      throw new BadRequestException('Cannot deactivate your own account');
    }

    const user = await this.usersService.setActiveStatus(userId, isActive);

    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.USER_STATUS_CHANGED,
      entityType: 'User',
      entityId: userId,
      metadata: { isActive },
    });

    return {
      message: `User ${isActive ? 'activated' : 'deactivated'}`,
      data: this.usersService.toSafeUser(user),
    };
  }
}
