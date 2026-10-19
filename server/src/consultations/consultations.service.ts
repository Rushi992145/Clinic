import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Consultation, ConsultationDocument } from './schemas/consultation.schema';
import { MedicalRecord, MedicalRecordDocument } from '../medical-records/schemas/medical-record.schema';
import { CreateConsultationDto, UpdateConsultationDto } from './dto/consultation.dto';
import { AppointmentsService } from '../appointments/appointments.service';
import { AuthUser } from '../common/decorators';
import { Role, AppointmentStatus, AuditAction } from '../common/enums';
import { toObjectId } from '../common/utils';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

@Injectable()
export class ConsultationsService {
  constructor(
    @InjectModel(Consultation.name)
    private readonly consultationModel: Model<ConsultationDocument>,
    @InjectModel(MedicalRecord.name)
    private readonly medicalRecordModel: Model<MedicalRecordDocument>,
    private readonly appointmentsService: AppointmentsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async startForAppointment(appointmentId: string, actor: AuthUser) {
    const appointment = await this.appointmentsService.getDocument(appointmentId);
    if (actor.role === Role.DOCTOR && actor.userId !== appointment.doctorId.toString()) {
      throw new ForbiddenException('Only assigned doctor can start consultation');
    }
    if (![Role.DOCTOR, Role.ADMIN].includes(actor.role)) {
      throw new ForbiddenException();
    }

    const existing = await this.consultationModel.findOne({ appointmentId: appointment._id });
    if (existing) return { message: 'Consultation resumed', data: existing };

    if (appointment.status !== AppointmentStatus.IN_CONSULTATION) {
      await this.appointmentsService.start(appointmentId, actor);
    }
    return this.create({ appointmentId }, actor);
  }

  async complete(id: string, actor: AuthUser) {
    const consultation = await this.consultationModel.findById(toObjectId(id));
    if (!consultation) throw new NotFoundException('Consultation not found');
    if (actor.role === Role.DOCTOR && actor.userId !== consultation.doctorId.toString()) {
      throw new ForbiddenException('Only assigned doctor can complete consultation');
    }
    if (![Role.DOCTOR, Role.ADMIN].includes(actor.role)) {
      throw new ForbiddenException();
    }

    await this.appointmentsService.complete(consultation.appointmentId.toString(), actor);
    consultation.isCompleted = true;
    await consultation.save();
    return { message: 'Consultation completed', data: consultation };
  }

  async create(dto: CreateConsultationDto, actor: AuthUser) {
    const appointment = await this.appointmentsService.getDocument(dto.appointmentId);

    if (actor.role === Role.DOCTOR && actor.userId !== appointment.doctorId.toString()) {
      throw new ForbiddenException('Only assigned doctor can create consultation');
    }
    if (![Role.DOCTOR, Role.ADMIN].includes(actor.role)) {
      throw new ForbiddenException();
    }

    if (
      ![AppointmentStatus.IN_CONSULTATION, AppointmentStatus.COMPLETED].includes(
        appointment.status,
      )
    ) {
      throw new BadRequestException(
        'Consultation requires appointment to be in consultation or completed',
      );
    }

    const existing = await this.consultationModel.findOne({
      appointmentId: appointment._id,
    });
    if (existing) throw new ConflictException('Consultation already exists for this appointment');

    const consultation = await this.consultationModel.create({
      appointmentId: appointment._id,
      patientId: appointment.patientId,
      doctorId: appointment.doctorId,
      chiefComplaint: dto.chiefComplaint,
      symptoms: dto.symptoms || [],
      vitals: dto.vitals,
      diagnosis: dto.diagnosis,
      doctorNotes: dto.doctorNotes,
      treatmentPlan: dto.treatmentPlan,
      followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : undefined,
    });

    await this.medicalRecordModel.findOneAndUpdate(
      { appointmentId: appointment._id },
      {
        $set: {
          patientId: appointment.patientId,
          doctorId: appointment.doctorId,
          appointmentId: appointment._id,
          consultationId: consultation._id,
          diagnosis: dto.diagnosis,
          summary: dto.chiefComplaint,
          visitDate: new Date(`${appointment.date}T${appointment.startTime}:00`),
        },
      },
      { upsert: true, new: true },
    );

    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.CONSULTATION_CREATED,
      entityType: 'Consultation',
      entityId: consultation._id.toString(),
    });

    return { message: 'Consultation created', data: consultation };
  }

  async findOne(id: string, actor: AuthUser) {
    const consultation = await this.consultationModel.findById(toObjectId(id));
    if (!consultation) throw new NotFoundException('Consultation not found');

    this.assertAccess(consultation, actor);

    // Patients shouldn't see internal doctor notes
    if (actor.role === Role.PATIENT) {
      const safe = consultation.toObject();
      delete (safe as { doctorNotes?: string }).doctorNotes;
      return { message: 'Consultation retrieved', data: safe };
    }

    return { message: 'Consultation retrieved', data: consultation };
  }

  async update(id: string, dto: UpdateConsultationDto, actor: AuthUser) {
    const consultation = await this.consultationModel.findById(toObjectId(id));
    if (!consultation) throw new NotFoundException('Consultation not found');

    if (actor.role === Role.DOCTOR && actor.userId !== consultation.doctorId.toString()) {
      throw new ForbiddenException('Only assigned doctor can modify consultation');
    }
    if (![Role.DOCTOR, Role.ADMIN].includes(actor.role)) {
      throw new ForbiddenException();
    }

    Object.assign(consultation, {
      ...dto,
      followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : consultation.followUpDate,
    });
    await consultation.save();

    if (dto.diagnosis) {
      await this.medicalRecordModel.updateOne(
        { appointmentId: consultation.appointmentId },
        { $set: { diagnosis: dto.diagnosis } },
      );
    }

    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.CONSULTATION_UPDATED,
      entityType: 'Consultation',
      entityId: id,
    });

    return { message: 'Consultation updated', data: consultation };
  }

  private assertAccess(
    consultation: ConsultationDocument,
    actor: AuthUser,
  ) {
    if (actor.role === Role.ADMIN) return;
    if (actor.role === Role.DOCTOR && actor.userId === consultation.doctorId.toString()) return;
    if (actor.role === Role.PATIENT && actor.userId === consultation.patientId.toString()) return;
    throw new ForbiddenException('Not authorized to view this consultation');
  }
}
