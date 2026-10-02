import { Injectable, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MedicalRecord, MedicalRecordDocument } from './schemas/medical-record.schema';
import { Appointment, AppointmentDocument } from '../appointments/schemas/appointment.schema';
import { AuthUser } from '../common/decorators';
import { Role } from '../common/enums';
import { toObjectId } from '../common/utils';
import { buildPagination, getSkip } from '../common/dto/pagination.dto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MedicalRecordsService {
  constructor(
    @InjectModel(MedicalRecord.name)
    private readonly recordModel: Model<MedicalRecordDocument>,
    @InjectModel(Appointment.name)
    private readonly appointmentModel: Model<AppointmentDocument>,
    private readonly configService: ConfigService,
  ) {}

  async getByPatient(patientId: string, actor: AuthUser, page = 1, limit = 20) {
    await this.assertAccess(patientId, actor);

    const filter = { patientId: toObjectId(patientId) };
    const [data, total] = await Promise.all([
      this.recordModel
        .find(filter)
        .sort({ visitDate: -1 })
        .skip(getSkip(page, limit))
        .limit(limit)
        .populate('doctorId', 'fullName')
        .populate('consultationId')
        .populate('prescriptionId')
        .populate('reportIds')
        .exec(),
      this.recordModel.countDocuments(filter),
    ]);

    // Strip doctor notes for patients
    const sanitized =
      actor.role === Role.PATIENT
        ? data.map((r) => {
            const obj = r.toObject();
            if (obj.consultationId && typeof obj.consultationId === 'object') {
              delete (obj.consultationId as { doctorNotes?: string }).doctorNotes;
            }
            return obj;
          })
        : data;

    return {
      message: 'Medical records retrieved',
      data: { data: sanitized, pagination: buildPagination(page, limit, total) },
    };
  }

  private async assertAccess(patientId: string, actor: AuthUser) {
    if (actor.role === Role.PATIENT && actor.userId === patientId) return;

    if (actor.role === Role.ADMIN) {
      // Admin access is allowed but should be audited by caller if needed
      return;
    }

    if (actor.role === Role.DOCTOR) {
      const treated = await this.appointmentModel.exists({
        doctorId: toObjectId(actor.userId),
        patientId: toObjectId(patientId),
        isDeleted: false,
      });
      if (treated) return;
    }

    if (actor.role === Role.RECEPTIONIST) {
      throw new ForbiddenException('Receptionists cannot access medical records');
    }

    throw new ForbiddenException('Not authorized to access medical records');
  }
}
