import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { DayOfWeek } from '../../common/enums';

export type DoctorScheduleDocument = HydratedDocument<DoctorSchedule>;

@Schema({ _id: false })
export class BreakPeriod {
  @Prop({ required: true })
  startTime!: string;

  @Prop({ required: true })
  endTime!: string;
}

@Schema({ _id: false })
export class DaySchedule {
  @Prop({ required: true, enum: DayOfWeek })
  day!: DayOfWeek;

  @Prop({ required: true })
  startTime!: string;

  @Prop({ required: true })
  endTime!: string;

  @Prop({ type: [BreakPeriod], default: [] })
  breaks!: BreakPeriod[];

  @Prop({ default: true })
  isWorking!: boolean;
}

@Schema({ timestamps: true, collection: 'doctor_schedules' })
export class DoctorSchedule {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true, index: true })
  doctorId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Clinic' })
  clinicId?: Types.ObjectId;

  @Prop({ type: [DaySchedule], default: [] })
  weeklySchedule!: DaySchedule[];

  @Prop({ default: 30, min: 5, max: 120 })
  slotDurationMinutes!: number;

  @Prop({ default: 'Asia/Kolkata' })
  timezone!: string;

  @Prop({ default: true })
  isActive!: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const DoctorScheduleSchema = SchemaFactory.createForClass(DoctorSchedule);
