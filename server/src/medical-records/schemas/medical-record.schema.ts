import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type MedicalRecordDocument = HydratedDocument<MedicalRecord>;

/**
 * Aggregated medical record entry linking consultations, prescriptions, and reports
 * for a patient visit. Avoids duplicating large medical payloads.
 */
@Schema({ timestamps: true, collection: 'medical_records' })
export class MedicalRecord {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  patientId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  doctorId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Appointment', required: true, unique: true })
  appointmentId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Consultation' })
  consultationId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Prescription' })
  prescriptionId?: Types.ObjectId;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'MedicalReport' }], default: [] })
  reportIds!: Types.ObjectId[];

  @Prop()
  summary?: string;

  @Prop()
  diagnosis?: string;

  @Prop()
  visitDate?: Date;

  createdAt?: Date;
  updatedAt?: Date;
}

export const MedicalRecordSchema = SchemaFactory.createForClass(MedicalRecord);
MedicalRecordSchema.index({ patientId: 1, visitDate: -1 });
