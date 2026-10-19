import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MedicalReport, MedicalReportDocument } from './schemas/medical-report.schema';
import { MedicalRecord, MedicalRecordDocument } from '../medical-records/schemas/medical-record.schema';
import { CloudinaryService } from '../integrations/cloudinary/cloudinary.service';
import { AuthUser } from '../common/decorators';
import { Role, AuditAction, NotificationType, NotificationChannel } from '../common/enums';
import { toObjectId } from '../common/utils';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { UsersService } from '../users/users.service';
import { Appointment, AppointmentDocument } from '../appointments/schemas/appointment.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { buildPagination, getSkip } from '../common/dto/pagination.dto';

@Injectable()
export class MedicalReportsService {
  constructor(
    @InjectModel(MedicalReport.name)
    private readonly reportModel: Model<MedicalReportDocument>,
    @InjectModel(MedicalRecord.name)
    private readonly medicalRecordModel: Model<MedicalRecordDocument>,
    @InjectModel(Appointment.name)
    private readonly appointmentModel: Model<AppointmentDocument>,
    private readonly cloudinaryService: CloudinaryService,
    private readonly auditLogsService: AuditLogsService,
    private readonly usersService: UsersService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async upload(
    file: Express.Multer.File,
    body: {
      patientId?: string;
      appointmentId?: string;
      title?: string;
      description?: string;
      reportType?: string;
    },
    actor: AuthUser,
  ) {
    if (!file) throw new BadRequestException('File is required');
    this.cloudinaryService.validateFile(file);

    const patientId = actor.role === Role.PATIENT ? actor.userId : body.patientId;
    if (!patientId) throw new BadRequestException('Patient ID is required');

    const patient = await this.usersService.findById(patientId);
    if (patient.role !== Role.PATIENT) {
      throw new BadRequestException('Medical files must belong to a valid patient');
    }

    if (actor.role === Role.DOCTOR) {
      const treated = await this.appointmentModel.exists({
        doctorId: toObjectId(actor.userId),
        patientId: toObjectId(patientId),
      });
      if (!treated) throw new ForbiddenException('Not authorized for this patient');
    }

    if (![Role.ADMIN, Role.DOCTOR, Role.PATIENT].includes(actor.role)) {
      throw new ForbiddenException();
    }

    const uploaded = await this.cloudinaryService.uploadPrivate(file);

    const report = await this.reportModel.create({
      patientId: toObjectId(patientId),
      uploadedBy: toObjectId(actor.userId),
      appointmentId: body.appointmentId ? toObjectId(body.appointmentId) : undefined,
      fileName: file.originalname,
      fileUrl: uploaded.secure_url,
      publicId: uploaded.public_id,
      resourceType: uploaded.resource_type,
      mimeType: file.mimetype,
      fileSize: file.size,
      title: body.title,
      description: body.description,
      reportType: body.reportType || 'OTHER',
    });

    if (body.appointmentId) {
      await this.medicalRecordModel.findOneAndUpdate(
        { appointmentId: toObjectId(body.appointmentId) },
        { $addToSet: { reportIds: report._id } },
        { upsert: true },
      );
    }

    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.MEDICAL_REPORT_UPLOADED,
      entityType: 'MedicalReport',
      entityId: report._id.toString(),
      metadata: { fileName: file.originalname, mimeType: file.mimetype },
    });

    void this.notificationsService.createAndSend({
      userId: patientId,
      type: NotificationType.MEDICAL_REPORT_AVAILABLE,
      channel: NotificationChannel.IN_APP,
      title: 'Medical Report Available',
      message: 'A new medical report has been uploaded.',
      metadata: { reportId: report._id.toString() },
    });

    return { message: 'Medical report uploaded', data: report };
  }

  async findMine(actor: AuthUser, page = 1, limit = 20) {
    const filter: Record<string, unknown> = { isDeleted: false };
    if (actor.role === Role.PATIENT) filter.patientId = toObjectId(actor.userId);
    if (actor.role === Role.DOCTOR) filter.uploadedBy = toObjectId(actor.userId);

    const [reports, total] = await Promise.all([
      this.reportModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(getSkip(page, limit))
        .limit(limit)
        .exec(),
      this.reportModel.countDocuments(filter),
    ]);

    return {
      message: 'Medical reports retrieved',
      data: {
        data: reports.map((report) => ({
          ...report.toObject(),
          signedUrl: this.cloudinaryService.getSignedUrl(
            report.publicId,
            report.resourceType,
            report.fileName,
          ),
        })),
        pagination: buildPagination(page, limit, total),
      },
    };
  }

  async findOne(id: string, actor: AuthUser) {
    const report = await this.reportModel.findOne({
      _id: toObjectId(id),
      isDeleted: false,
    });
    if (!report) throw new NotFoundException('Report not found');
    await this.assertAccess(report.patientId.toString(), actor);

    const signedUrl = this.cloudinaryService.getSignedUrl(
      report.publicId,
      report.resourceType,
      report.fileName,
    );

    return {
      message: 'Report retrieved',
      data: { ...report.toObject(), signedUrl },
    };
  }

  async softDelete(id: string, actor: AuthUser) {
    const report = await this.reportModel.findOne({
      _id: toObjectId(id),
      isDeleted: false,
    });
    if (!report) throw new NotFoundException('Report not found');

    if (
      actor.role !== Role.ADMIN &&
      actor.userId !== report.uploadedBy.toString() &&
      !(actor.role === Role.PATIENT && actor.userId === report.patientId.toString())
    ) {
      throw new ForbiddenException();
    }

    report.isDeleted = true;
    report.deletedAt = new Date();
    await report.save();

    try {
      await this.cloudinaryService.delete(report.publicId, report.resourceType);
    } catch {
      // continue
    }

    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.MEDICAL_REPORT_DELETED,
      entityType: 'MedicalReport',
      entityId: id,
    });

    return { message: 'Report deleted', data: null };
  }

  private async assertAccess(patientId: string, actor: AuthUser) {
    if (actor.role === Role.ADMIN) return;
    if (actor.role === Role.PATIENT && actor.userId === patientId) return;
    if (actor.role === Role.DOCTOR) {
      const treated = await this.appointmentModel.exists({
        doctorId: toObjectId(actor.userId),
        patientId: toObjectId(patientId),
      });
      if (treated) return;
    }
    throw new ForbiddenException('Not authorized to access this report');
  }
}
