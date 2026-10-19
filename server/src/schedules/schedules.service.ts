import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  DoctorSchedule,
  DoctorScheduleDocument,
} from './schemas/doctor-schedule.schema';
import { UpdateScheduleDto } from './dto/schedule.dto';
import { toObjectId, refIdToString, dayOfWeekFromDate, generateTimeSlots, getTimezone } from '../common/utils';
import { AuthUser } from '../common/decorators';
import { Role, DayOfWeek } from '../common/enums';
import { DoctorsService } from '../doctors/doctors.service';
import { ClinicsService } from '../clinics/clinics.service';
import { Appointment, AppointmentDocument } from '../appointments/schemas/appointment.schema';
import { AppointmentStatus } from '../common/enums';
import { ConfigService } from '@nestjs/config';

const ACTIVE_STATUSES = [
  AppointmentStatus.PENDING,
  AppointmentStatus.CONFIRMED,
  AppointmentStatus.CHECKED_IN,
  AppointmentStatus.WAITING,
  AppointmentStatus.IN_CONSULTATION,
];

@Injectable()
export class SchedulesService {
  constructor(
    @InjectModel(DoctorSchedule.name)
    private readonly scheduleModel: Model<DoctorScheduleDocument>,
    @InjectModel(Appointment.name)
    private readonly appointmentModel: Model<AppointmentDocument>,
    private readonly doctorsService: DoctorsService,
    private readonly clinicsService: ClinicsService,
    private readonly configService: ConfigService,
  ) {}

  async getByDoctor(doctorUserId: string) {
    const schedule = await this.scheduleModel.findOne({
      doctorId: toObjectId(doctorUserId),
    });
    return {
      message: 'Schedule retrieved',
      data: schedule || null,
    };
  }

  async upsert(doctorUserId: string, dto: UpdateScheduleDto, actor: AuthUser) {
    if (actor.role === Role.DOCTOR && actor.userId !== doctorUserId) {
      throw new ForbiddenException('Cannot modify another doctor schedule');
    }

    const schedule = await this.scheduleModel.findOneAndUpdate(
      { doctorId: toObjectId(doctorUserId) },
      {
        $set: {
          doctorId: toObjectId(doctorUserId),
          weeklySchedule: dto.weeklySchedule,
          slotDurationMinutes: dto.slotDurationMinutes ?? 30,
          timezone: dto.timezone || this.configService.get('app.timezone') || 'Asia/Kolkata',
          clinicId: dto.clinicId ? toObjectId(dto.clinicId) : undefined,
          isActive: dto.isActive ?? true,
        },
      },
      { upsert: true, new: true },
    );

    return { message: 'Schedule updated', data: schedule };
  }

  async getAvailableSlots(params: {
    doctorId: string;
    date: string;
    clinicId?: string;
  }) {
    const tz = this.configService.get<string>('app.timezone') || 'Asia/Kolkata';
    const doctorProfile = await this.doctorsService.getByUserId(params.doctorId);
    const doctorUserId = refIdToString(doctorProfile.userId);
    if (!doctorUserId) {
      throw new NotFoundException('Doctor profile not found');
    }

    if (!doctorProfile.isAvailable) {
      return { message: 'Doctor unavailable', data: [] };
    }

    if (doctorProfile.unavailableDates?.includes(params.date)) {
      return { message: 'Doctor unavailable on this date', data: [] };
    }

    const clinicId = params.clinicId || refIdToString(doctorProfile.clinicId);
    if (clinicId) {
      const clinic = await this.clinicsService.getDocument(clinicId);
      if (clinic.holidays?.includes(params.date)) {
        return { message: 'Clinic holiday', data: [] };
      }
    }

    const schedule = await this.scheduleModel.findOne({
      doctorId: toObjectId(doctorUserId, 'doctorId'),
      isActive: true,
    });

    if (!schedule) {
      throw new NotFoundException('Doctor schedule not configured');
    }

    const day = dayOfWeekFromDate(params.date, schedule.timezone || tz) as DayOfWeek;
    const daySchedule = schedule.weeklySchedule.find(
      (d) => d.day === day && d.isWorking !== false,
    );

    if (!daySchedule) {
      return { message: 'Doctor not working on this day', data: [] };
    }

    const rawSlots = generateTimeSlots(
      daySchedule.startTime,
      daySchedule.endTime,
      schedule.slotDurationMinutes,
      daySchedule.breaks || [],
    );

    const booked = await this.appointmentModel.find({
      doctorId: toObjectId(doctorUserId, 'doctorId'),
      date: params.date,
      status: { $in: ACTIVE_STATUSES },
      isDeleted: false,
    }).select('startTime endTime');

    const bookedStarts = new Set(booked.map((b) => b.startTime));

    // Filter past slots for today
    const todayStr = new Date().toLocaleDateString('en-CA', {
      timeZone: schedule.timezone || tz,
    });
    const nowTime = new Date().toLocaleTimeString('en-GB', {
      timeZone: schedule.timezone || tz,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const available = rawSlots.filter((slot) => {
      if (bookedStarts.has(slot.startTime)) return false;
      if (params.date < todayStr) return false;
      if (params.date === todayStr && slot.startTime <= nowTime) return false;
      return true;
    });

    return {
      message: 'Available slots',
      data: {
        date: params.date,
        doctorId: doctorUserId,
        slotDurationMinutes: schedule.slotDurationMinutes,
        slots: available,
      },
    };
  }
}
