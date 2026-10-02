import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrescriptionsService } from './prescriptions.service';
import { Prescription } from './schemas/prescription.schema';
import { Consultation } from '../consultations/schemas/consultation.schema';
import { MedicalRecord } from '../medical-records/schemas/medical-record.schema';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { NotificationsService } from '../notifications/notifications.service';
import { UsersService } from '../users/users.service';
import { Role } from '../common/enums';
import { Types } from 'mongoose';

describe('PrescriptionsService', () => {
  let service: PrescriptionsService;

  const doctorId = new Types.ObjectId().toString();
  const otherDoctorId = new Types.ObjectId().toString();
  const patientId = new Types.ObjectId().toString();
  const consultationId = new Types.ObjectId().toString();
  const appointmentId = new Types.ObjectId();

  const consultationModel = {
    findById: jest.fn(),
  };
  const prescriptionModel = {
    create: jest.fn(),
    findById: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn(),
  };
  const medicalRecordModel = {
    findOneAndUpdate: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PrescriptionsService,
        { provide: getModelToken(Prescription.name), useValue: prescriptionModel },
        { provide: getModelToken(Consultation.name), useValue: consultationModel },
        { provide: getModelToken(MedicalRecord.name), useValue: medicalRecordModel },
        { provide: AuditLogsService, useValue: { log: jest.fn() } },
        {
          provide: NotificationsService,
          useValue: { createAndSend: jest.fn() },
        },
        {
          provide: UsersService,
          useValue: {
            findById: jest.fn().mockResolvedValue({
              _id: { toString: () => patientId },
              mobileNumber: '9666666661',
            }),
          },
        },
      ],
    }).compile();

    service = module.get(PrescriptionsService);
  });

  it('blocks doctor from creating prescription for another doctor consultation', async () => {
    consultationModel.findById.mockResolvedValue({
      _id: consultationId,
      doctorId: { toString: () => doctorId },
      patientId: { toString: () => patientId },
      appointmentId,
    });

    await expect(
      service.create(
        {
          consultationId,
          medicines: [{ medicineName: 'Paracetamol', dosage: '500mg' }],
        },
        { userId: otherDoctorId, role: Role.DOCTOR, mobileNumber: '9888888882' },
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('requires medicines', async () => {
    consultationModel.findById.mockResolvedValue({
      _id: consultationId,
      doctorId: { toString: () => doctorId },
      patientId: { toString: () => patientId },
      appointmentId,
    });

    await expect(
      service.create(
        { consultationId, medicines: [] },
        { userId: doctorId, role: Role.DOCTOR, mobileNumber: '9888888881' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('creates prescription for assigned doctor', async () => {
    consultationModel.findById.mockResolvedValue({
      _id: { toString: () => consultationId },
      doctorId: { toString: () => doctorId },
      patientId: { toString: () => patientId },
      appointmentId,
    });
    const created = {
      _id: new Types.ObjectId(),
      patientId,
      doctorId,
      consultationId,
      appointmentId,
      medicines: [{ medicineName: 'Paracetamol' }],
      toObject() {
        return this;
      },
    };
    prescriptionModel.create.mockResolvedValue(created);
    medicalRecordModel.findOneAndUpdate.mockResolvedValue({});

    const result = await service.create(
      {
        consultationId,
        medicines: [{ medicineName: 'Paracetamol', dosage: '500 mg', frequency: 'Twice daily' }],
      },
      { userId: doctorId, role: Role.DOCTOR, mobileNumber: '9888888881' },
    );

    expect(result.message).toContain('created');
    expect(result.data.medicines[0].medicineName).toBe('Paracetamol');
  });
});
