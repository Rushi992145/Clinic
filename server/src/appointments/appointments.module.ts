import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Appointment, AppointmentSchema } from './schemas/appointment.schema';
import { AppointmentsService } from './appointments.service';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsGateway } from './gateways/appointments.gateway';
import { AppointmentReminderService } from './appointment-reminder.service';
import { UsersModule } from '../users/users.module';
import { DoctorsModule } from '../doctors/doctors.module';
import { ClinicsModule } from '../clinics/clinics.module';
import { SchedulesModule } from '../schedules/schedules.module';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    UsersModule,
    DoctorsModule,
    ClinicsModule,
    SchedulesModule,
    AuditLogsModule,
    forwardRef(() => NotificationsModule),
    AuthModule,
    MongooseModule.forFeature([
      { name: Appointment.name, schema: AppointmentSchema },
    ]),
  ],
  controllers: [AppointmentsController],
  providers: [AppointmentsService, AppointmentsGateway, AppointmentReminderService],
  exports: [AppointmentsService, AppointmentsGateway, MongooseModule],
})
export class AppointmentsModule {}
