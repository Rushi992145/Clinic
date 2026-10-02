import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import { Appointment, AppointmentDocument } from '../appointments/schemas/appointment.schema';
import { AppointmentStatus, NotificationType } from '../common/enums';
import { NotificationsService } from '../notifications/notifications.service';
import { addHours, parseISO } from 'date-fns';
import { fromZonedTime } from 'date-fns-tz';

@Injectable()
export class AppointmentReminderService {
  private readonly logger = new Logger(AppointmentReminderService.name);

  constructor(
    @InjectModel(Appointment.name)
    private readonly appointmentModel: Model<AppointmentDocument>,
    private readonly notificationsService: NotificationsService,
    private readonly configService: ConfigService,
  ) {}

  @Cron(CronExpression.EVERY_10_MINUTES)
  async sendReminders() {
    const tz = this.configService.get<string>('app.timezone') || 'Asia/Kolkata';
    const hoursBefore =
      (this.configService.get('app.reminders') as { hoursBefore: number[] })
        ?.hoursBefore || [24, 1];

    const now = new Date();
    const statuses = [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED];

    for (const hours of hoursBefore) {
      const windowStart = addHours(now, hours - 0.1);
      const windowEnd = addHours(now, hours + 0.1);
      const flag = hours >= 12 ? 'reminder24hSent' : 'reminder1hSent';

      const candidates = await this.appointmentModel.find({
        status: { $in: statuses },
        isDeleted: false,
        [flag]: false,
      });

      for (const appt of candidates) {
        try {
          const apptUtc = fromZonedTime(
            parseISO(`${appt.date}T${appt.startTime}:00`),
            tz,
          );
          if (apptUtc >= windowStart && apptUtc <= windowEnd) {
            await this.notificationsService.notifyAppointmentEvent(
              appt,
              NotificationType.APPOINTMENT_REMINDER,
            );
            await this.appointmentModel.updateOne(
              { _id: appt._id },
              { $set: { [flag]: true } },
            );
            this.logger.log(
              `Sent ${hours}h reminder for appointment ${appt._id.toString()}`,
            );
          }
        } catch (err) {
          this.logger.error(
            `Reminder failed for ${appt._id.toString()}: ${err instanceof Error ? err.message : err}`,
          );
        }
      }
    }
  }
}
