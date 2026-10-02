import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Consultation, ConsultationSchema } from './schemas/consultation.schema';
import { MedicalRecord, MedicalRecordSchema } from '../medical-records/schemas/medical-record.schema';
import { ConsultationsService } from './consultations.service';
import { ConsultationsController } from './consultations.controller';
import { AppointmentsModule } from '../appointments/appointments.module';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';

@Module({
  imports: [
    AppointmentsModule,
    AuditLogsModule,
    MongooseModule.forFeature([
      { name: Consultation.name, schema: ConsultationSchema },
      { name: MedicalRecord.name, schema: MedicalRecordSchema },
    ]),
  ],
  controllers: [ConsultationsController],
  providers: [ConsultationsService],
  exports: [ConsultationsService, MongooseModule],
})
export class ConsultationsModule {}
