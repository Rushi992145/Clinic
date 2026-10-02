import { Injectable, Logger, Inject, forwardRef, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Notification, NotificationDocument } from './schemas/notification.schema';
import {
  EMAIL_PROVIDER,
  WHATSAPP_PROVIDER,
} from './providers/notification.provider';
import type {
  EmailNotificationProvider,
  WhatsAppNotificationProvider,
} from './providers/notification.provider';
import {
  NotificationChannel,
  NotificationStatus,
  NotificationType,
} from '../common/enums';
import { toObjectId } from '../common/utils';
import { UsersService } from '../users/users.service';
import { AppointmentDocument } from '../appointments/schemas/appointment.schema';
import { buildPagination, getSkip } from '../common/dto/pagination.dto';
import { AppointmentsGateway } from '../appointments/gateways/appointments.gateway';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<NotificationDocument>,
    @Inject(EMAIL_PROVIDER)
    private readonly emailProvider: EmailNotificationProvider,
    @Inject(WHATSAPP_PROVIDER)
    private readonly whatsappProvider: WhatsAppNotificationProvider,
    private readonly usersService: UsersService,
    @Optional()
    @Inject(forwardRef(() => AppointmentsGateway))
    private readonly gateway?: AppointmentsGateway,
  ) {}

  async createAndSend(input: {
    userId: string;
    type: NotificationType;
    channel: NotificationChannel;
    title: string;
    message: string;
    metadata?: Record<string, unknown>;
    email?: string;
    mobileNumber?: string;
  }) {
    const notification = await this.notificationModel.create({
      userId: toObjectId(input.userId),
      type: input.type,
      channel: input.channel,
      title: input.title,
      message: input.message,
      status: NotificationStatus.PENDING,
      metadata: input.metadata,
    });

    try {
      if (input.channel === NotificationChannel.EMAIL && input.email) {
        await this.emailProvider.send({
          to: input.email,
          subject: input.title,
          message: input.message,
        });
      } else if (input.channel === NotificationChannel.WHATSAPP && input.mobileNumber) {
        await this.whatsappProvider.send({
          to: input.mobileNumber,
          message: `${input.title}\n${input.message}`,
        });
      }

      notification.status = NotificationStatus.SENT;
      notification.sentAt = new Date();
      await notification.save();

      this.gateway?.emitNotification(input.userId, {
        id: notification._id.toString(),
        type: notification.type,
        title: notification.title,
        message: notification.message,
        channel: notification.channel,
      });
    } catch (err) {
      notification.status = NotificationStatus.FAILED;
      notification.errorMessage = err instanceof Error ? err.message : 'Send failed';
      notification.retryCount += 1;
      await notification.save();
      this.logger.error(`Notification failed: ${notification.errorMessage}`);
    }

    return notification;
  }

  async notifyAppointmentEvent(
    appointment: AppointmentDocument,
    type: NotificationType,
  ) {
    try {
      const patient = await this.usersService.findById(appointment.patientId.toString());
      const titleMap: Partial<Record<NotificationType, string>> = {
        [NotificationType.APPOINTMENT_CONFIRMED]: 'Appointment Confirmed',
        [NotificationType.APPOINTMENT_CANCELLED]: 'Appointment Cancelled',
        [NotificationType.APPOINTMENT_RESCHEDULED]: 'Appointment Rescheduled',
        [NotificationType.APPOINTMENT_REMINDER]: 'Appointment Reminder',
        [NotificationType.APPOINTMENT_BOOKED]: 'Appointment Booked',
      };

      const title = titleMap[type] || 'Appointment Update';
      const message = `Your appointment on ${appointment.date} at ${appointment.startTime} has been updated (${appointment.status}).`;

      // In-app
      await this.createAndSend({
        userId: patient._id.toString(),
        type,
        channel: NotificationChannel.IN_APP,
        title,
        message,
        metadata: { appointmentId: appointment._id.toString() },
      });

      // WhatsApp (minimal info)
      await this.createAndSend({
        userId: patient._id.toString(),
        type,
        channel: NotificationChannel.WHATSAPP,
        title,
        message,
        mobileNumber: patient.mobileNumber,
        metadata: { appointmentId: appointment._id.toString() },
      });

      // Email if available
      if (patient.email) {
        await this.createAndSend({
          userId: patient._id.toString(),
          type,
          channel: NotificationChannel.EMAIL,
          title,
          message,
          email: patient.email,
          metadata: { appointmentId: appointment._id.toString() },
        });
      }
    } catch (err) {
      this.logger.error(
        `Failed to notify appointment event: ${err instanceof Error ? err.message : err}`,
      );
    }
  }

  async getForUser(userId: string, page = 1, limit = 20) {
    const filter = { userId: toObjectId(userId) };
    const [data, total] = await Promise.all([
      this.notificationModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(getSkip(page, limit))
        .limit(limit)
        .exec(),
      this.notificationModel.countDocuments(filter),
    ]);
    return {
      message: 'Notifications retrieved',
      data: { data, pagination: buildPagination(page, limit, total) },
    };
  }

  async getUnreadCount(userId: string) {
    const count = await this.notificationModel.countDocuments({
      userId: toObjectId(userId),
      status: { $ne: NotificationStatus.READ },
    });

    return {
      message: 'Unread notification count retrieved',
      data: { count },
    };
  }

  async markRead(id: string, userId: string) {
    const notification = await this.notificationModel.findOneAndUpdate(
      { _id: toObjectId(id), userId: toObjectId(userId) },
      { $set: { status: NotificationStatus.READ, readAt: new Date() } },
      { new: true },
    );
    return { message: 'Notification marked as read', data: notification };
  }

  async markAllRead(userId: string) {
    await this.notificationModel.updateMany(
      { userId: toObjectId(userId), status: { $ne: NotificationStatus.READ } },
      { $set: { status: NotificationStatus.READ, readAt: new Date() } },
    );

    return {
      message: 'All notifications marked as read',
      data: null,
    };
  }
}
