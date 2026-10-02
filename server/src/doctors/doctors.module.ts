import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DoctorsService } from './doctors.service';
import { DoctorsController } from './doctors.controller';
import { DoctorProfile, DoctorProfileSchema } from './schemas/doctor-profile.schema';
import { UsersModule } from '../users/users.module';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { SchedulesModule } from '../schedules/schedules.module';

@Module({
  imports: [
    UsersModule,
    AuditLogsModule,
    forwardRef(() => SchedulesModule),
    MongooseModule.forFeature([
      { name: DoctorProfile.name, schema: DoctorProfileSchema },
    ]),
  ],
  controllers: [DoctorsController],
  providers: [DoctorsService],
  exports: [DoctorsService, MongooseModule],
})
export class DoctorsModule {}
