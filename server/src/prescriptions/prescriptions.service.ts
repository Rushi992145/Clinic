import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Prescription, PrescriptionDocument } from './schemas/prescription.schema';
import { Consultation, ConsultationDocument } from '../consultations/schemas/consultation.schema';
import { MedicalRecord, MedicalRecordDocument } from '../medical-records/schemas/medical-record.schema';
import { CreatePrescriptionDto } from './dto/prescription.dto';
import { AuthUser } from '../common/decorators';
import { Role, AuditAction, NotificationType, NotificationChannel } from '../common/enums';
import { toObjectId } from '../common/utils';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { NotificationsService } from '../notifications/notifications.service';
import { UsersService } from '../users/users.service';
import { buildPagination, getSkip } from '../common/dto/pagination.dto';

@Injectable()
export class PrescriptionsService {
  constructor(
    @InjectModel(Prescription.name)
    private readonly prescriptionModel: Model<PrescriptionDocument>,
    @InjectModel(Consultation.name)
    private readonly consultationModel: Model<ConsultationDocument>,
    @InjectModel(MedicalRecord.name)
    private readonly medicalRecordModel: Model<MedicalRecordDocument>,
    private readonly auditLogsService: AuditLogsService,
    private readonly notificationsService: NotificationsService,
    private readonly usersService: UsersService,
  ) {}

  async create(dto: CreatePrescriptionDto, actor: AuthUser) {
    const consultation = await this.consultationModel.findById(
      toObjectId(dto.consultationId),
    );
    if (!consultation) throw new NotFoundException('Consultation not found');

    if (actor.role === Role.DOCTOR && actor.userId !== consultation.doctorId.toString()) {
      throw new ForbiddenException('Only assigned doctor can create prescription');
    }
    if (![Role.DOCTOR, Role.ADMIN].includes(actor.role)) {
      throw new ForbiddenException();
    }

    if (!dto.medicines?.length) {
      throw new BadRequestException('At least one medicine is required');
    }

    const prescription = await this.prescriptionModel.create({
      patientId: consultation.patientId,
      doctorId: consultation.doctorId,
      consultationId: consultation._id,
      appointmentId: consultation.appointmentId,
      medicines: dto.medicines,
      instructions: dto.instructions,
      generalAdvice: dto.generalAdvice,
      followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : undefined,
    });

    await this.medicalRecordModel.findOneAndUpdate(
      { appointmentId: consultation.appointmentId },
      { $set: { prescriptionId: prescription._id } },
      { upsert: true },
    );

    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.PRESCRIPTION_CREATED,
      entityType: 'Prescription',
      entityId: prescription._id.toString(),
    });

    try {
      const patient = await this.usersService.findById(consultation.patientId.toString());
      await this.notificationsService.createAndSend({
        userId: patient._id.toString(),
        type: NotificationType.PRESCRIPTION_AVAILABLE,
        channel: NotificationChannel.IN_APP,
        title: 'Prescription Available',
        message: 'A new prescription is available for your recent consultation.',
        metadata: { prescriptionId: prescription._id.toString() },
      });
      if (patient.mobileNumber) {
        await this.notificationsService.createAndSend({
          userId: patient._id.toString(),
          type: NotificationType.PRESCRIPTION_AVAILABLE,
          channel: NotificationChannel.WHATSAPP,
          title: 'Prescription Available',
          message: 'Your prescription is now available. Please check the clinic app.',
          mobileNumber: patient.mobileNumber,
        });
      }
    } catch {
      // non-blocking
    }

    return {
      message: 'Prescription created',
      data: this.toPrintable(prescription),
    };
  }

  async findOne(id: string, actor: AuthUser) {
    const prescription = await this.prescriptionModel
      .findById(toObjectId(id))
      .populate('doctorId', 'fullName')
      .populate('patientId', 'fullName mobileNumber');
    if (!prescription) throw new NotFoundException('Prescription not found');

    this.assertAccess(prescription, actor);
    return { message: 'Prescription retrieved', data: this.toPrintable(prescription) };
  }

  async findMine(actor: AuthUser, page = 1, limit = 20) {
    if (actor.role === Role.RECEPTIONIST) {
      throw new ForbiddenException('Receptionists cannot access prescriptions');
    }

    const filter: Record<string, unknown> = {};
    if (actor.role === Role.PATIENT) {
      filter.patientId = toObjectId(actor.userId);
    }
    if (actor.role === Role.DOCTOR) {
      filter.doctorId = toObjectId(actor.userId);
    }

    const [data, total] = await Promise.all([
      this.prescriptionModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(getSkip(page, limit))
        .limit(limit)
        .populate('doctorId', 'fullName')
        .populate('patientId', 'fullName mobileNumber')
        .exec(),
      this.prescriptionModel.countDocuments(filter),
    ]);

    return {
      message: 'Prescriptions retrieved',
      data: data.map((p) => this.toPrintable(p)),
    };
  }

  async findByPatient(patientId: string, actor: AuthUser, page = 1, limit = 20) {
    if (actor.role === Role.PATIENT && actor.userId !== patientId) {
      throw new ForbiddenException('Cannot access another patient prescriptions');
    }
    if (actor.role === Role.RECEPTIONIST) {
      throw new ForbiddenException('Receptionists cannot access prescriptions');
    }

    const filter: Record<string, unknown> = { patientId: toObjectId(patientId) };
    if (actor.role === Role.DOCTOR) {
      filter.doctorId = toObjectId(actor.userId);
    }

    const [data, total] = await Promise.all([
      this.prescriptionModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(getSkip(page, limit))
        .limit(limit)
        .populate('doctorId', 'fullName')
        .exec(),
      this.prescriptionModel.countDocuments(filter),
    ]);

    return {
      message: 'Prescriptions retrieved',
      data: {
        data: data.map((p) => this.toPrintable(p)),
        pagination: buildPagination(page, limit, total),
      },
    };
  }

  private assertAccess(prescription: PrescriptionDocument, actor: AuthUser) {
    if (actor.role === Role.ADMIN) return;
    if (actor.role === Role.PATIENT && actor.userId === prescription.patientId.toString()) return;
    if (actor.role === Role.DOCTOR && actor.userId === prescription.doctorId.toString()) return;
    throw new ForbiddenException('Not authorized');
  }

  /** Structure ready for PDF rendering on frontend */
  toPrintable(prescription: PrescriptionDocument) {
    const obj = typeof prescription.toObject === 'function'
      ? prescription.toObject()
      : prescription;
    return {
      id: (obj as { _id: { toString(): string } })._id.toString(),
      patientId: obj.patientId,
      doctorId: obj.doctorId,
      consultationId: obj.consultationId,
      appointmentId: obj.appointmentId,
      medicines: obj.medicines,
      instructions: obj.instructions,
      generalAdvice: obj.generalAdvice,
      followUpDate: obj.followUpDate,
      createdAt: (obj as { createdAt?: Date }).createdAt,
      header: {
        title: 'Medical Prescription',
        clinicTimezone: process.env.TIMEZONE || 'Asia/Kolkata',
      },
    };
  }
}
