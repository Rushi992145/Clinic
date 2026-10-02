import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type DoctorProfileDocument = HydratedDocument<DoctorProfile>;

@Schema({ timestamps: true, collection: 'doctor_profiles' })
export class DoctorProfile {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true, index: true })
  userId!: Types.ObjectId;

  @Prop({
    type: [{ type: Types.ObjectId, ref: 'Specialization' }],
    default: [],
  })
  specializationIds!: Types.ObjectId[];

  @Prop()
  licenseNumber?: string;

  @Prop()
  qualification?: string;

  @Prop({ default: 0 })
  experienceYears!: number;

  @Prop()
  bio?: string;

  /** Stored for future payment integration; not charged yet */
  @Prop({ default: 0 })
  consultationFee!: number;

  @Prop({ type: Types.ObjectId, ref: 'Clinic' })
  clinicId?: Types.ObjectId;

  @Prop({ default: true })
  isAvailable!: boolean;

  @Prop({ type: [String], default: [] })
  unavailableDates!: string[];

  @Prop({ default: false })
  isDeleted!: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const DoctorProfileSchema = SchemaFactory.createForClass(DoctorProfile);
DoctorProfileSchema.index({ clinicId: 1, isAvailable: 1 });
DoctorProfileSchema.index({ specializationIds: 1 });
