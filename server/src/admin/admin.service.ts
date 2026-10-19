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
import { NotificationChannel, NotificationType } from '../common/enums';
import { NotificationsService } from '../notifications/notifications.service';
import { IsBoolean, IsEnum, IsMongoId, IsOptional, IsString, Length } from 'class-validator';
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

export class UpdateReceptionistDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fullName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  email?: string;
}

export class SendAdminNotificationDto {
  @ApiProperty()
  @IsString()
  @Length(2, 120)
  title!: string;

  @ApiProperty()
  @IsString()
  @Length(5, 2000)
  message!: string;

  @ApiPropertyOptional({ enum: Role })
  @IsOptional()
  @IsEnum(Role)
  targetRole?: Role;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  userId?: string;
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
    private readonly notificationsService: NotificationsService,
  ) {}

  async dashboard() {
    const tz = this.configService.get<string>('app.timezone') || 'Asia/Kolkata';
    const today = new Date().toLocaleDateString('en-CA', { timeZone: tz });
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalPatients,
      totalDoctors,
      totalUsers,
      totalAppointments,
      todayAppointments,
      completedConsultations,
      pendingAppointments,
      completedAppointments,
      cancelledAppointments,
      newPatients,
    ] = await Promise.all([
      this.userModel.countDocuments({ role: Role.PATIENT, isDeleted: false }),
      this.userModel.countDocuments({
        role: Role.DOCTOR,
        isDeleted: false,
        isActive: true,
      }),
      this.userModel.countDocuments({ isDeleted: false }),
      this.appointmentModel.countDocuments({ isDeleted: false }),
      this.appointmentModel.countDocuments({ date: today, isDeleted: false }),
      this.consultationModel.countDocuments({}),
      this.appointmentModel.countDocuments({
        status: { $in: [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED] },
        isDeleted: false,
      }),
      this.appointmentModel.countDocuments({
        status: AppointmentStatus.COMPLETED,
        isDeleted: false,
      }),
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
        totalUsers,
        totalAppointments,
        todayAppointments,
        pendingAppointments,
        completedAppointments,
        completedConsultations,
        cancelledAppointments,
        newPatients,
        generatedAt: new Date().toISOString(),
      },
    };
  }

  async appointmentTrends(days = 14) {
    const tz = this.configService.get<string>('app.timezone') || 'Asia/Kolkata';
    const safeDays = Math.max(1, Math.min(days, 90));
    const from = new Date(Date.now() - (safeDays - 1) * 24 * 60 * 60 * 1000)
      .toLocaleDateString('en-CA', { timeZone: tz });
    const rows = await this.appointmentModel.aggregate([
      { $match: { date: { $gte: from }, isDeleted: false } },
      {
        $group: {
          _id: '$date',
          count: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', AppointmentStatus.COMPLETED] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', AppointmentStatus.CANCELLED] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return {
      message: 'Appointment trends retrieved',
      data: rows.map((row) => ({ date: row._id, count: row.count, completed: row.completed, cancelled: row.cancelled })),
    };
  }

  async doctorActivity() {
    const tz = this.configService.get<string>('app.timezone') || 'Asia/Kolkata';
    const today = new Date().toLocaleDateString('en-CA', { timeZone: tz });
    const rows = await this.appointmentModel.aggregate([
      { $match: { date: today, isDeleted: false } },
      {
        $group: {
          _id: '$doctorId',
          appointmentsToday: { $sum: 1 },
          completedToday: { $sum: { $cond: [{ $eq: ['$status', AppointmentStatus.COMPLETED] }, 1, 0] } },
        },
      },
      { $sort: { appointmentsToday: -1 } },
      { $limit: 20 },
    ]);
    const users = await this.userModel
      .find({ _id: { $in: rows.map((row) => row._id) } })
      .select('fullName')
      .exec();
    const names = new Map(users.map((user) => [user._id.toString(), user.fullName]));

    return {
      message: 'Doctor activity retrieved',
      data: rows.map((row) => ({
        doctor: { user: { name: names.get(row._id.toString()) ?? 'Doctor' } },
        appointmentsToday: row.appointmentsToday,
        completedToday: row.completedToday,
      })),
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

  async getUser(userId: string) {
    const user = await this.usersService.findById(userId);
    return { message: 'User retrieved', data: this.usersService.toSafeUser(user) };
  }

  async sendNotification(dto: SendAdminNotificationDto) {
    const filter: Record<string, unknown> = { isDeleted: false, isActive: true };
    if (dto.userId) filter._id = dto.userId;
    else if (dto.targetRole) filter.role = dto.targetRole;

    const recipients = await this.userModel.find(filter).select('_id').exec();
    await Promise.all(recipients.map((recipient) => this.notificationsService.createAndSend({
      userId: recipient._id.toString(),
      type: NotificationType.GENERAL,
      channel: NotificationChannel.IN_APP,
      title: dto.title,
      message: dto.message,
    })));

    return { message: 'Notification sent', data: { recipientCount: recipients.length } };
  }

  async createReceptionist(dto: CreateReceptionistDto, actor: AuthUser) {
    if (actor.role !== Role.ADMIN) throw new ForbiddenException();
    const mobile = normalizeMobileNumber(dto.mobileNumber);
    if (await this.usersService.findByMobile(mobile, Role.RECEPTIONIST)) {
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

  async updateReceptionist(
    userId: string,
    dto: UpdateReceptionistDto,
    actor: AuthUser,
  ) {
    if (actor.role !== Role.ADMIN) throw new ForbiddenException();
    const user = await this.usersService.findById(userId);
    if (user.role !== Role.RECEPTIONIST) {
      throw new BadRequestException('User is not a receptionist');
    }

    const updates: { fullName?: string; email?: string } = {};
    if (dto.fullName !== undefined) updates.fullName = dto.fullName;
    if (dto.email !== undefined) updates.email = dto.email || undefined;

    const updated = await this.usersService.updateProfile(userId, updates);

    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.USER_STATUS_CHANGED,
      entityType: 'User',
      entityId: userId,
      metadata: { updatedFields: Object.keys(updates) },
    });

    return {
      message: 'Receptionist updated',
      data: this.usersService.toSafeUser(updated),
    };
  }

  async removeReceptionist(userId: string, actor: AuthUser) {
    if (actor.role !== Role.ADMIN) throw new ForbiddenException();
    if (actor.userId === userId) {
      throw new BadRequestException('Cannot remove your own account');
    }

    const user = await this.usersService.findById(userId);
    if (user.role !== Role.RECEPTIONIST) {
      throw new BadRequestException('User is not a receptionist');
    }

    await this.usersService.softDelete(userId);

    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.USER_STATUS_CHANGED,
      entityType: 'User',
      entityId: userId,
      metadata: { removed: true },
    });

    return { message: 'Receptionist removed', data: null };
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
