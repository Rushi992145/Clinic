import {
  Injectable,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Feedback, FeedbackDocument } from './schemas/feedback.schema';
import { Appointment, AppointmentDocument } from '../appointments/schemas/appointment.schema';
import { CreateFeedbackDto } from './dto/feedback.dto';
import { AuthUser } from '../common/decorators';
import { Role, AppointmentStatus, AuditAction } from '../common/enums';
import { toObjectId } from '../common/utils';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { buildPagination, getSkip } from '../common/dto/pagination.dto';

@Injectable()
export class FeedbackService {
  constructor(
    @InjectModel(Feedback.name)
    private readonly feedbackModel: Model<FeedbackDocument>,
    @InjectModel(Appointment.name)
    private readonly appointmentModel: Model<AppointmentDocument>,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async create(dto: CreateFeedbackDto, actor: AuthUser) {
    if (actor.role !== Role.PATIENT) {
      throw new ForbiddenException('Only patients can submit feedback');
    }

    const appointment = await this.appointmentModel.findById(
      toObjectId(dto.appointmentId),
    );
    if (!appointment) throw new NotFoundException('Appointment not found');

    if (appointment.patientId.toString() !== actor.userId) {
      throw new ForbiddenException('Not your appointment');
    }

    if (appointment.status !== AppointmentStatus.COMPLETED) {
      throw new BadRequestException('Feedback only allowed after completed appointments');
    }

    const existing = await this.feedbackModel.findOne({
      appointmentId: appointment._id,
    });
    if (existing) {
      throw new ConflictException('Feedback already submitted for this appointment');
    }

    const feedback = await this.feedbackModel.create({
      patientId: appointment.patientId,
      doctorId: appointment.doctorId,
      appointmentId: appointment._id,
      rating: dto.rating,
      comment: dto.comment,
    });

    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.FEEDBACK_SUBMITTED,
      entityType: 'Feedback',
      entityId: feedback._id.toString(),
      metadata: { rating: dto.rating },
    });

    return { message: 'Feedback submitted', data: feedback };
  }

  async findAll(actor: AuthUser, page = 1, limit = 20, doctorId?: string) {
    const filter: Record<string, unknown> = {};

    if (actor.role === Role.DOCTOR) {
      filter.doctorId = toObjectId(actor.userId);
    } else if (actor.role === Role.ADMIN) {
      if (doctorId) filter.doctorId = toObjectId(doctorId);
    } else {
      throw new ForbiddenException();
    }

    const [data, total] = await Promise.all([
      this.feedbackModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(getSkip(page, limit))
        .limit(limit)
        .populate('patientId', 'fullName')
        .populate('doctorId', 'fullName')
        .exec(),
      this.feedbackModel.countDocuments(filter),
    ]);

    return {
      message: 'Feedback retrieved',
      data: { data, pagination: buildPagination(page, limit, total) },
    };
  }
}
