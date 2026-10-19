import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Appointment, AppointmentDocument } from './schemas/appointment.schema';
import {
  CreateAppointmentDto,
  RescheduleAppointmentDto,
  CancelAppointmentDto,
} from './dto/appointment.dto';
import { AppointmentStatus, AppointmentType, Role, AuditAction, NotificationType } from '../common/enums';
import { toObjectId, refIdToString } from '../common/utils';
import { AuthUser } from '../common/decorators';
import { UsersService } from '../users/users.service';
import { DoctorsService } from '../doctors/doctors.service';
import { ClinicsService } from '../clinics/clinics.service';
import { SchedulesService } from '../schedules/schedules.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AppointmentsGateway } from './gateways/appointments.gateway';
import { buildPagination, getSkip } from '../common/dto/pagination.dto';
import { ConfigService } from '@nestjs/config';

const BOOKABLE = new Set([
  AppointmentStatus.PENDING,
  AppointmentStatus.CONFIRMED,
  AppointmentStatus.CHECKED_IN,
  AppointmentStatus.WAITING,
  AppointmentStatus.IN_CONSULTATION,
]);

const TERMINAL = new Set([
  AppointmentStatus.COMPLETED,
  AppointmentStatus.CANCELLED,
  AppointmentStatus.NO_SHOW,
]);

@Injectable()
export class AppointmentsService {
  private readonly logger = new Logger(AppointmentsService.name);

  constructor(
    @InjectModel(Appointment.name)
    private readonly appointmentModel: Model<AppointmentDocument>,
    private readonly usersService: UsersService,
    private readonly doctorsService: DoctorsService,
    private readonly clinicsService: ClinicsService,
    private readonly schedulesService: SchedulesService,
    private readonly auditLogsService: AuditLogsService,
    private readonly notificationsService: NotificationsService,
    private readonly gateway: AppointmentsGateway,
    private readonly configService: ConfigService,
  ) {}

  async create(dto: CreateAppointmentDto, actor: AuthUser) {
    // Patients can only book for themselves
    if (actor.role === Role.PATIENT && actor.userId !== dto.patientId) {
      throw new ForbiddenException('Cannot book for another patient');
    }

    const patient = await this.usersService.findById(dto.patientId);
    if (patient.role !== Role.PATIENT || !patient.isActive) {
      throw new BadRequestException('Invalid or inactive patient');
    }

    const doctorProfile = await this.doctorsService.getByUserId(dto.doctorId);
    const doctorUserId = refIdToString(doctorProfile.userId);
    if (!doctorUserId) {
      throw new BadRequestException('Invalid doctor');
    }

    const doctorUser = await this.usersService.findById(doctorUserId);
    if (doctorUser.role !== Role.DOCTOR || !doctorUser.isActive) {
      throw new BadRequestException('Cannot book with inactive doctor');
    }

    if (!doctorProfile.isAvailable) {
      throw new BadRequestException('Doctor is not available for booking');
    }

    await this.clinicsService.getDocument(dto.clinicId);

    const dateOnly = dto.date.slice(0, 10);
    const tz = this.configService.get<string>('app.timezone') || 'Asia/Kolkata';
    const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: tz });
    if (dateOnly < todayStr) {
      throw new BadRequestException('Cannot book appointments in the past');
    }

    // Validate slot availability
    const slotsResult = await this.schedulesService.getAvailableSlots({
      doctorId: doctorUserId,
      date: dateOnly,
      clinicId: dto.clinicId,
    });
    const slots = (slotsResult.data as { slots?: Array<{ startTime: string; endTime: string }> })
      ?.slots || [];
    const match = slots.find(
      (s) => s.startTime === dto.startTime && s.endTime === dto.endTime,
    );
    if (!match) {
      throw new BadRequestException(
        'Selected slot is not available (outside working hours, break, holiday, past, or already booked)',
      );
    }

    try {
      const appointment = await this.appointmentModel.create({
        patientId: toObjectId(dto.patientId),
        doctorId: toObjectId(doctorUserId),
        clinicId: toObjectId(dto.clinicId),
        date: dateOnly,
        startTime: dto.startTime,
        endTime: dto.endTime,
        status: AppointmentStatus.CONFIRMED,
        type: AppointmentType.IN_CLINIC,
        reason: dto.reason,
        notes: dto.notes,
        createdBy: toObjectId(actor.userId),
      });

      await this.auditLogsService.log({
        actorId: actor.userId,
        actorRole: actor.role,
        action: AuditAction.APPOINTMENT_CREATED,
        entityType: 'Appointment',
        entityId: appointment._id.toString(),
      });

      // Non-blocking notifications
      void this.notificationsService.notifyAppointmentEvent(
        appointment,
        NotificationType.APPOINTMENT_CONFIRMED,
      );

      this.gateway.emitAppointmentEvent('appointment.created', appointment);
      this.gateway.emitAppointmentEvent('appointment.confirmed', appointment);

      return { message: 'Appointment created successfully', data: appointment };
    } catch (err: unknown) {
      if (
        err &&
        typeof err === 'object' &&
        'code' in err &&
        (err as { code: number }).code === 11000
      ) {
        throw new ConflictException('Appointment slot is already booked');
      }
      throw err;
    }
  }

  async findAll(
    actor: AuthUser,
    query: {
      doctorId?: string;
      patientId?: string;
      clinicId?: string;
      status?: AppointmentStatus;
      date?: string;
      page?: number;
      limit?: number;
    },
  ) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const filter: Record<string, unknown> = { isDeleted: false };

    if (actor.role === Role.PATIENT) {
      filter.patientId = toObjectId(actor.userId);
    } else if (actor.role === Role.DOCTOR) {
      filter.doctorId = toObjectId(actor.userId);
    } else {
      if (query.doctorId) filter.doctorId = toObjectId(query.doctorId);
      if (query.patientId) filter.patientId = toObjectId(query.patientId);
    }

    if (query.clinicId) filter.clinicId = toObjectId(query.clinicId);
    if (query.status) filter.status = query.status;
    if (query.date) filter.date = query.date.slice(0, 10);

    const [data, total] = await Promise.all([
      this.appointmentModel
        .find(filter)
        .sort({ date: 1, startTime: 1 })
        .skip(getSkip(page, limit))
        .limit(limit)
        .populate('patientId', 'fullName mobileNumber')
        .populate('doctorId', 'fullName')
        .exec(),
      this.appointmentModel.countDocuments(filter),
    ]);

    const pagination = buildPagination(page, limit, total);

    return {
      message: 'Appointments retrieved',
      data: { data, pagination },
    };
  }

  async findToday(actor: AuthUser) {
    const tz = this.configService.get<string>('app.timezone') || 'Asia/Kolkata';
    const today = new Date().toLocaleDateString('en-CA', { timeZone: tz });
    return this.findAll(actor, { date: today, page: 1, limit: 100 });
  }

  async findOne(id: string, actor: AuthUser) {
    const appointment = await this.getAuthorized(id, actor);
    return { message: 'Appointment retrieved', data: appointment };
  }

  async cancel(id: string, dto: CancelAppointmentDto, actor: AuthUser) {
    const appointment = await this.getAuthorized(id, actor);

    if (appointment.status === AppointmentStatus.COMPLETED) {
      throw new BadRequestException('Completed appointments cannot be cancelled');
    }
    if (appointment.status === AppointmentStatus.CANCELLED) {
      throw new BadRequestException('Appointment already cancelled');
    }
    if (appointment.status === AppointmentStatus.IN_CONSULTATION) {
      throw new BadRequestException('Cannot cancel appointment in consultation');
    }

    appointment.status = AppointmentStatus.CANCELLED;
    appointment.cancelledAt = new Date();
    appointment.cancelledBy = toObjectId(actor.userId);
    appointment.cancellationReason = dto.reason;
    await appointment.save();

    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.APPOINTMENT_CANCELLED,
      entityType: 'Appointment',
      entityId: id,
    });

    void this.notificationsService.notifyAppointmentEvent(
      appointment,
      NotificationType.APPOINTMENT_CANCELLED,
    );
    this.gateway.emitAppointmentEvent('appointment.cancelled', appointment);

    return { message: 'Appointment cancelled', data: appointment };
  }

  async reschedule(id: string, dto: RescheduleAppointmentDto, actor: AuthUser) {
    const appointment = await this.getAuthorized(id, actor);

    if (TERMINAL.has(appointment.status) || appointment.status === AppointmentStatus.IN_CONSULTATION) {
      throw new BadRequestException('Cannot reschedule this appointment');
    }

    const slotsResult = await this.schedulesService.getAvailableSlots({
      doctorId: appointment.doctorId.toString(),
      date: dto.date.slice(0, 10),
      clinicId: appointment.clinicId.toString(),
    });
    const slots = (slotsResult.data as { slots?: Array<{ startTime: string; endTime: string }> })
      ?.slots || [];
    const match = slots.find(
      (s) => s.startTime === dto.startTime && s.endTime === dto.endTime,
    );
    if (!match) {
      throw new BadRequestException('Selected reschedule slot is not available');
    }

    try {
      appointment.date = dto.date.slice(0, 10);
      appointment.startTime = dto.startTime;
      appointment.endTime = dto.endTime;
      appointment.status = AppointmentStatus.CONFIRMED;
      appointment.reminder24hSent = false;
      appointment.reminder1hSent = false;
      await appointment.save();
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'code' in err && (err as { code: number }).code === 11000) {
        throw new ConflictException('Target slot is already booked');
      }
      throw err;
    }

    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.APPOINTMENT_RESCHEDULED,
      entityType: 'Appointment',
      entityId: id,
    });

    void this.notificationsService.notifyAppointmentEvent(
      appointment,
      NotificationType.APPOINTMENT_RESCHEDULED,
    );
    this.gateway.emitAppointmentEvent('appointment.rescheduled', appointment);

    return { message: 'Appointment rescheduled', data: appointment };
  }

  async checkIn(id: string, actor: AuthUser) {
    if (![Role.ADMIN, Role.RECEPTIONIST].includes(actor.role)) {
      throw new ForbiddenException('Only receptionist/admin can check in');
    }

    const appointment = await this.appointmentModel.findById(toObjectId(id));
    if (!appointment || appointment.isDeleted) {
      throw new NotFoundException('Appointment not found');
    }

    if (appointment.status === AppointmentStatus.CANCELLED) {
      throw new BadRequestException('Cancelled appointments cannot be checked in');
    }
    if (
      ![AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED].includes(appointment.status)
    ) {
      throw new BadRequestException(`Cannot check in from status ${appointment.status}`);
    }

    const waitingCount = await this.appointmentModel.countDocuments({
      clinicId: appointment.clinicId,
      doctorId: appointment.doctorId,
      date: appointment.date,
      status: { $in: [AppointmentStatus.CHECKED_IN, AppointmentStatus.WAITING] },
    });

    appointment.status = AppointmentStatus.WAITING;
    appointment.checkedInAt = new Date();
    appointment.queuePosition = waitingCount + 1;
    await appointment.save();

    this.gateway.emitAppointmentEvent('appointment.checked_in', appointment);
    this.gateway.emitQueueUpdate(appointment.clinicId.toString(), appointment.doctorId.toString());

    return { message: 'Patient checked in', data: appointment };
  }

  async updatePendingStatus(id: string, status: AppointmentStatus, actor: AuthUser) {
    if (![Role.ADMIN, Role.RECEPTIONIST].includes(actor.role)) {
      throw new ForbiddenException('Only admin or receptionist can confirm appointments');
    }
    if (status !== AppointmentStatus.CONFIRMED) {
      throw new BadRequestException('Only pending appointments can be confirmed');
    }

    const appointment = await this.getDocument(id);
    if (appointment.status !== AppointmentStatus.PENDING) {
      throw new BadRequestException(`Cannot confirm appointment from status ${appointment.status}`);
    }

    appointment.status = AppointmentStatus.CONFIRMED;
    await appointment.save();
    this.gateway.emitAppointmentEvent('appointment.confirmed', appointment);
    void this.notificationsService.notifyAppointmentEvent(
      appointment,
      NotificationType.APPOINTMENT_CONFIRMED,
    );
    return { message: 'Appointment confirmed', data: appointment };
  }

  async start(id: string, actor: AuthUser) {
    const appointment = await this.getAuthorized(id, actor);
    if (actor.role === Role.DOCTOR && actor.userId !== appointment.doctorId.toString()) {
      throw new ForbiddenException('Only assigned doctor can start consultation');
    }
    if (![Role.DOCTOR, Role.ADMIN].includes(actor.role)) {
      throw new ForbiddenException();
    }

    if (
      ![AppointmentStatus.WAITING, AppointmentStatus.CHECKED_IN, AppointmentStatus.CONFIRMED].includes(
        appointment.status,
      )
    ) {
      throw new BadRequestException(`Cannot start from status ${appointment.status}`);
    }

    appointment.status = AppointmentStatus.IN_CONSULTATION;
    appointment.consultationStartedAt = new Date();
    await appointment.save();

    this.gateway.emitAppointmentEvent('appointment.started', appointment);
    this.gateway.emitQueueUpdate(appointment.clinicId.toString(), appointment.doctorId.toString());

    return { message: 'Consultation started', data: appointment };
  }

  async complete(id: string, actor: AuthUser) {
    const appointment = await this.getAuthorized(id, actor);
    if (actor.role === Role.DOCTOR && actor.userId !== appointment.doctorId.toString()) {
      throw new ForbiddenException('Only assigned doctor can complete');
    }
    if (![Role.DOCTOR, Role.ADMIN].includes(actor.role)) {
      throw new ForbiddenException();
    }

    if (appointment.status !== AppointmentStatus.IN_CONSULTATION) {
      throw new BadRequestException('Appointment must be in consultation to complete');
    }

    appointment.status = AppointmentStatus.COMPLETED;
    appointment.completedAt = new Date();
    await appointment.save();

    this.gateway.emitAppointmentEvent('appointment.completed', appointment);
    this.gateway.emitQueueUpdate(appointment.clinicId.toString(), appointment.doctorId.toString());

    return { message: 'Appointment completed', data: appointment };
  }

  async getQueue(clinicId: string, doctorId?: string, date?: string) {
    const tz = this.configService.get<string>('app.timezone') || 'Asia/Kolkata';
    const targetDate = date || new Date().toLocaleDateString('en-CA', { timeZone: tz });
    const filter: Record<string, unknown> = {
      clinicId: toObjectId(clinicId),
      date: targetDate,
      status: {
        $in: [
          AppointmentStatus.WAITING,
          AppointmentStatus.CHECKED_IN,
          AppointmentStatus.IN_CONSULTATION,
        ],
      },
      isDeleted: false,
    };
    if (doctorId) filter.doctorId = toObjectId(doctorId);

    const data = await this.appointmentModel
      .find(filter)
      .sort({ queuePosition: 1, checkedInAt: 1 })
      .populate('patientId', 'fullName mobileNumber')
      .populate('doctorId', 'fullName');

    return { message: 'Queue retrieved', data };
  }

  async getTodayQueue() {
    const tz = this.configService.get<string>('app.timezone') || 'Asia/Kolkata';
    const date = new Date().toLocaleDateString('en-CA', { timeZone: tz });
    const data = await this.appointmentModel
      .find({
        date,
        status: {
          $in: [
            AppointmentStatus.WAITING,
            AppointmentStatus.CHECKED_IN,
            AppointmentStatus.IN_CONSULTATION,
          ],
        },
        isDeleted: false,
      })
      .sort({ queuePosition: 1, checkedInAt: 1 })
      .populate('patientId', 'fullName mobileNumber')
      .populate('doctorId', 'fullName');

    return { message: 'Queue retrieved', data };
  }

  async getDocument(id: string): Promise<AppointmentDocument> {
    const appointment = await this.appointmentModel.findOne({
      _id: toObjectId(id),
      isDeleted: false,
    });
    if (!appointment) throw new NotFoundException('Appointment not found');
    return appointment;
  }

  private async getAuthorized(id: string, actor: AuthUser): Promise<AppointmentDocument> {
    const appointment = await this.getDocument(id);

    if (actor.role === Role.ADMIN || actor.role === Role.RECEPTIONIST) {
      return appointment;
    }
    if (actor.role === Role.PATIENT && appointment.patientId.toString() === actor.userId) {
      return appointment;
    }
    if (actor.role === Role.DOCTOR && appointment.doctorId.toString() === actor.userId) {
      return appointment;
    }
    throw new ForbiddenException('Not authorized to access this appointment');
  }
}
