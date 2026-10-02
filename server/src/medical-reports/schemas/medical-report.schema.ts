import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type MedicalReportDocument = HydratedDocument<MedicalReport>;

@Schema({ timestamps: true, collection: 'medical_reports' })
export class MedicalReport {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  patientId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  uploadedBy!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Appointment' })
  appointmentId?: Types.ObjectId;

  @Prop({ required: true })
  fileName!: string;

  @Prop({ required: true })
  fileUrl!: string;

  @Prop({ required: true })
  publicId!: string;

  @Prop({ default: 'raw' })
  resourceType!: string;

  @Prop({ required: true })
  mimeType!: string;

  @Prop({ required: true })
  fileSize!: number;

  @Prop()
  title?: string;

  @Prop()
  description?: string;

  @Prop({ default: 'OTHER' })
  reportType!: string;

  @Prop({ default: false })
  isDeleted!: boolean;

  @Prop()
  deletedAt?: Date;

  createdAt?: Date;
  updatedAt?: Date;
}

export const MedicalReportSchema = SchemaFactory.createForClass(MedicalReport);
MedicalReportSchema.index({ patientId: 1, createdAt: -1 });
