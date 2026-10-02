import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ConflictException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { Appointment } from './schemas/appointment.schema';
import { UsersService } from '../users/users.service';
import { DoctorsService } from '../doctors/doctors.service';
import { ClinicsService } from '../clinics/clinics.service';
import { SchedulesService } from '../schedules/schedules.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AppointmentsGateway } from './gateways/appointments.gateway';
import { ConfigService } from '@nestjs/config';
import { Role, AppointmentStatus } from '../common/enums';
import { Types } from 'mongoose';

describe('AppointmentsService', () => {
  let service: AppointmentsService;

  const patientId = new Types.ObjectId().toString();
  const doctorId = new Types.ObjectId().toString();
  const clinicId = new Types.ObjectId().toString();

  const mockAppointmentModel = {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
    findOne: jest.fn(),
    countDocuments: jest.fn(),
  };

  const usersService = {
    findById: jest.fn(),
  };
  const doctorsService = {
    getByUserId: jest.fn(),
  };
  const clinicsService = {
    getDocument: jest.fn(),
  };
  const schedulesService = {
    getAvailableSlots: jest.fn(),
  };
  const auditLogsService = { log: jest.fn() };
  const notificationsService = { notifyAppointmentEvent: jest.fn() };
  const gateway = {
    emitAppointmentEvent: jest.fn(),
    emitQueueUpdate: jest.fn(),
  };
  const configService = {
    get: jest.fn().mockReturnValue('Asia/Kolkata'),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AppointmentsService,
        { provide: getModelToken(Appointment.name), useValue: mockAppointmentModel },
        { provide: UsersService, useValue: usersService },
        { provide: DoctorsService, useValue: doctorsService },
        { provide: ClinicsService, useValue: clinicsService },
        { provide: SchedulesService, useValue: schedulesService },
        { provide: AuditLogsService, useValue: auditLogsService },
        { provide: NotificationsService, useValue: notificationsService },
        { provide: AppointmentsGateway, useValue: gateway },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get(AppointmentsService);
  });

  it('prevents patient booking for another patient', async () => {
    await expect(
      service.create(
        {
          patientId: new Types.ObjectId().toString(),
          doctorId,
          clinicId,
          date: '2099-01-15',
          startTime: '10:00',
          endTime: '10:30',
        },
        { userId: patientId, role: Role.PATIENT, mobileNumber: '9666666661' },
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects booking inactive doctor', async () => {
    usersService.findById
      .mockResolvedValueOnce({ role: Role.PATIENT, isActive: true })
      .mockResolvedValueOnce({ role: Role.DOCTOR, isActive: false });

    await expect(
      service.create(
        {
          patientId,
          doctorId,
          clinicId,
          date: '2099-01-15',
          startTime: '10:00',
          endTime: '10:30',
        },
        { userId: patientId, role: Role.PATIENT, mobileNumber: '9666666661' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('maps duplicate key to ConflictException', async () => {
    usersService.findById
      .mockResolvedValueOnce({ role: Role.PATIENT, isActive: true })
      .mockResolvedValueOnce({ role: Role.DOCTOR, isActive: true });
    doctorsService.getByUserId.mockResolvedValue({ isAvailable: true });
    clinicsService.getDocument.mockResolvedValue({});
    schedulesService.getAvailableSlots.mockResolvedValue({
      data: { slots: [{ startTime: '10:00', endTime: '10:30' }] },
    });
    mockAppointmentModel.create.mockRejectedValue({ code: 11000 });

    await expect(
      service.create(
        {
          patientId,
          doctorId,
          clinicId,
          date: '2099-01-15',
          startTime: '10:00',
          endTime: '10:30',
        },
        { userId: patientId, role: Role.PATIENT, mobileNumber: '9666666661' },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('returns a flat paginated appointment list for dashboard consumers', async () => {
    const appointment = {
      _id: new Types.ObjectId(),
      patientId: patientId,
      doctorId: doctorId,
      status: AppointmentStatus.CONFIRMED,
      isDeleted: false,
    };

    const queryChain = {
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      populate: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([appointment]),
    };

    mockAppointmentModel.find.mockReturnValue(queryChain);
    mockAppointmentModel.countDocuments.mockResolvedValue(1);

    const result = await service.findAll(
      { userId: patientId, role: Role.PATIENT, mobileNumber: '9666666661' },
      { page: 1, limit: 5 },
    );

    expect(Array.isArray(result.data)).toBe(true);
    expect(result.data).toEqual([appointment]);
    expect(result.total).toBe(1);
    expect(result.page).toBe(1);
    expect(result.limit).toBe(5);
    expect(result.totalPages).toBe(1);
  });

  it('prevents cancelling completed appointment', async () => {
    const appt = {
      _id: new Types.ObjectId(),
      patientId: { toString: () => patientId },
      doctorId: { toString: () => doctorId },
      status: AppointmentStatus.COMPLETED,
      isDeleted: false,
    };
    mockAppointmentModel.findOne.mockResolvedValue(appt);

    await expect(
      service.cancel(
        appt._id.toString(),
        {},
        { userId: patientId, role: Role.PATIENT, mobileNumber: '9666666661' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
