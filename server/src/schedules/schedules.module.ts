import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DoctorSchedule, DoctorScheduleSchema } from './schemas/doctor-schedule.schema';
import { Appointment, AppointmentSchema } from '../appointments/schemas/appointment.schema';
import { SchedulesService } from './schedules.service';
import { DoctorsModule } from '../doctors/doctors.module';
import { ClinicsModule } from '../clinics/clinics.module';

@Module({
  imports: [
    forwardRef(() => DoctorsModule),
    ClinicsModule,
    MongooseModule.forFeature([
      { name: DoctorSchedule.name, schema: DoctorScheduleSchema },
      { name: Appointment.name, schema: AppointmentSchema },
    ]),
  ],
  providers: [SchedulesService],
  exports: [SchedulesService],
})
export class SchedulesModule {}
