import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PrescriptionDocument = HydratedDocument<Prescription>;

@Schema({ _id: false })
export class PrescriptionMedicine {
  @Prop({ required: true })
  medicineName!: string;

  @Prop()
  dosage?: string;

  @Prop()
  frequency?: string;

  @Prop()
  duration?: string;

  @Prop()
  timing?: string;

  @Prop()
  beforeAfterFood?: string;

  @Prop()
  instructions?: string;
}

@Schema({ timestamps: true, collection: 'prescriptions' })
export class Prescription {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  patientId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  doctorId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Consultation', required: true, index: true })
  consultationId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Appointment', required: true, index: true })
  appointmentId!: Types.ObjectId;

  @Prop({ type: [PrescriptionMedicine], default: [] })
  medicines!: PrescriptionMedicine[];

  @Prop()
  instructions?: string;

  @Prop()
  generalAdvice?: string;

  @Prop()
  followUpDate?: Date;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PrescriptionSchema = SchemaFactory.createForClass(Prescription);
