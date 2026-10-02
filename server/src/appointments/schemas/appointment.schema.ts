import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { AppointmentStatus, AppointmentType } from '../../common/enums';

export type AppointmentDocument = HydratedDocument<Appointment>;

@Schema({ timestamps: true, collection: 'appointments' })
export class Appointment {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  patientId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  doctorId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Clinic', required: true, index: true })
  clinicId!: Types.ObjectId;

  /** yyyy-MM-dd in clinic timezone */
  @Prop({ required: true, index: true })
  date!: string;

  @Prop({ required: true })
  startTime!: string;

  @Prop({ required: true })
  endTime!: string;

  @Prop({
    required: true,
    enum: AppointmentStatus,
    default: AppointmentStatus.PENDING,
    index: true,
  })
  status!: AppointmentStatus;

  @Prop({
    required: true,
    enum: AppointmentType,
    default: AppointmentType.IN_CLINIC,
  })
  type!: AppointmentType;

  @Prop()
  reason?: string;

  @Prop()
  notes?: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy!: Types.ObjectId;

  @Prop()
  cancelledAt?: Date;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  cancelledBy?: Types.ObjectId;

  @Prop()
  cancellationReason?: string;

  @Prop()
  checkedInAt?: Date;

  @Prop()
  consultationStartedAt?: Date;

  @Prop()
  completedAt?: Date;

  @Prop({ type: Number })
  queuePosition?: number;

  @Prop({ default: false })
  reminder24hSent!: boolean;

  @Prop({ default: false })
  reminder1hSent!: boolean;

  @Prop({ default: false })
  isDeleted!: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const AppointmentSchema = SchemaFactory.createForClass(Appointment);

AppointmentSchema.index({ doctorId: 1, date: 1 });
AppointmentSchema.index({ patientId: 1, date: 1 });
AppointmentSchema.index({ clinicId: 1, date: 1, status: 1 });
AppointmentSchema.index(
  { doctorId: 1, date: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: {
        $in: [
          AppointmentStatus.PENDING,
          AppointmentStatus.CONFIRMED,
          AppointmentStatus.CHECKED_IN,
          AppointmentStatus.WAITING,
          AppointmentStatus.IN_CONSULTATION,
        ],
      },
      isDeleted: false,
    },
  },
);
