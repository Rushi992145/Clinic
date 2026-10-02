import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ClinicDocument = HydratedDocument<Clinic>;

@Schema({ _id: false })
export class ClinicAddress {
  @Prop({ required: true })
  line1!: string;

  @Prop()
  line2?: string;

  @Prop({ required: true })
  city!: string;

  @Prop({ required: true })
  state!: string;

  @Prop({ required: true })
  pincode!: string;

  @Prop({ default: 'India' })
  country!: string;
}

@Schema({ _id: false })
export class WorkingHours {
  @Prop({ required: true })
  day!: string;

  @Prop({ required: true })
  openTime!: string;

  @Prop({ required: true })
  closeTime!: string;

  @Prop({ default: false })
  isClosed!: boolean;
}

@Schema({ timestamps: true, collection: 'clinics' })
export class Clinic {
  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ type: ClinicAddress, required: true })
  address!: ClinicAddress;

  @Prop()
  phone?: string;

  @Prop()
  email?: string;

  @Prop({ default: 'Asia/Kolkata' })
  timezone!: string;

  @Prop({ type: [WorkingHours], default: [] })
  workingHours!: WorkingHours[];

  /** ISO date strings yyyy-MM-dd */
  @Prop({ type: [String], default: [] })
  holidays!: string[];

  @Prop({ default: true })
  isActive!: boolean;

  @Prop({ default: false })
  isDeleted!: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ClinicSchema = SchemaFactory.createForClass(Clinic);
