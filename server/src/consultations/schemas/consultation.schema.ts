import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ConsultationDocument = HydratedDocument<Consultation>;

@Schema({ _id: false })
export class Vitals {
  @Prop()
  bloodPressure?: string;

  @Prop()
  heartRate?: number;

  @Prop()
  temperature?: number;

  @Prop()
  weight?: number;

  @Prop()
  height?: number;

  @Prop()
  spo2?: number;
}

@Schema({ timestamps: true, collection: 'consultations' })
export class Consultation {
  @Prop({ type: Types.ObjectId, ref: 'Appointment', required: true, unique: true, index: true })
  appointmentId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  patientId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  doctorId!: Types.ObjectId;

  @Prop()
  chiefComplaint?: string;

  @Prop({ type: [String], default: [] })
  symptoms!: string[];

  @Prop({ type: Vitals })
  vitals?: Vitals;

  @Prop()
  diagnosis?: string;

  @Prop()
  doctorNotes?: string;

  @Prop()
  treatmentPlan?: string;

  @Prop()
  followUpDate?: Date;

  @Prop()
  followUpNotes?: string;

  @Prop({ default: false })
  isCompleted!: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ConsultationSchema = SchemaFactory.createForClass(Consultation);
