import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PatientProfileDocument = HydratedDocument<PatientProfile>;

@Schema({ _id: false })
export class Address {
  @Prop()
  line1?: string;

  @Prop()
  line2?: string;

  @Prop()
  city?: string;

  @Prop()
  state?: string;

  @Prop()
  pincode?: string;

  @Prop({ default: 'India' })
  country?: string;
}

@Schema({ _id: false })
export class EmergencyContact {
  @Prop()
  name?: string;

  @Prop()
  relationship?: string;

  @Prop()
  mobileNumber?: string;
}

@Schema({ timestamps: true, collection: 'patient_profiles' })
export class PatientProfile {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ type: Address })
  address?: Address;

  @Prop({ type: EmergencyContact })
  emergencyContact?: EmergencyContact;

  @Prop({ type: [String], default: [] })
  allergies?: string[];

  @Prop({ type: [String], default: [] })
  chronicConditions?: string[];

  @Prop()
  bloodGroup?: string;

  @Prop()
  medicalHistory?: string;

  @Prop({ default: false })
  isDeleted!: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PatientProfileSchema = SchemaFactory.createForClass(PatientProfile);
