import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PatientsService } from './patients.service';
import { PatientsController } from './patients.controller';
import { PatientProfile, PatientProfileSchema } from './schemas/patient-profile.schema';
import { UsersModule } from '../users/users.module';
import { Appointment, AppointmentSchema } from '../appointments/schemas/appointment.schema';
import { Prescription, PrescriptionSchema } from '../prescriptions/schemas/prescription.schema';
import { MedicalRecord, MedicalRecordSchema } from '../medical-records/schemas/medical-record.schema';
import { MedicalReport, MedicalReportSchema } from '../medical-reports/schemas/medical-report.schema';

@Module({
  imports: [
    UsersModule,
    MongooseModule.forFeature([
      { name: PatientProfile.name, schema: PatientProfileSchema },
      { name: Appointment.name, schema: AppointmentSchema },
      { name: Prescription.name, schema: PrescriptionSchema },
      { name: MedicalRecord.name, schema: MedicalRecordSchema },
      { name: MedicalReport.name, schema: MedicalReportSchema },
    ]),
  ],
  controllers: [PatientsController],
  providers: [PatientsService],
  exports: [PatientsService, MongooseModule],
})
export class PatientsModule {}
