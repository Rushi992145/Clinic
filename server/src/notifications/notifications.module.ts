import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Notification, NotificationSchema } from './schemas/notification.schema';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import {
  EMAIL_PROVIDER,
  WHATSAPP_PROVIDER,
} from './providers/notification.provider';
import { EmailJsProvider } from '../integrations/emailjs/emailjs.provider';
import { TwilioWhatsAppProvider } from '../integrations/twilio/twilio.provider';
import { UsersModule } from '../users/users.module';
import { AppointmentsModule } from '../appointments/appointments.module';

@Module({
  imports: [
    UsersModule,
    forwardRef(() => AppointmentsModule),
    MongooseModule.forFeature([
      { name: Notification.name, schema: NotificationSchema },
    ]),
  ],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    { provide: EMAIL_PROVIDER, useClass: EmailJsProvider },
    { provide: WHATSAPP_PROVIDER, useClass: TwilioWhatsAppProvider },
  ],
  exports: [NotificationsService, WHATSAPP_PROVIDER],
})
export class NotificationsModule {}
