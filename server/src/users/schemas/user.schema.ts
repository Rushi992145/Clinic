import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Gender, Role } from '../../common/enums';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({ required: true })
  mobileNumber!: string;

  @Prop({ sparse: true, unique: true, lowercase: true, trim: true })
  username?: string;

  @Prop({ sparse: true, lowercase: true, trim: true })
  email?: string;

  @Prop({ required: true, trim: true })
  fullName!: string;

  @Prop({ select: false })
  passwordHash?: string;

  @Prop({ required: true, enum: Role, index: true })
  role!: Role;

  @Prop()
  profileImage?: string;

  @Prop({ enum: Gender })
  gender?: Gender;

  @Prop()
  dateOfBirth?: Date;

  @Prop({ default: true, index: true })
  isActive!: boolean;

  @Prop({ default: false })
  isVerified!: boolean;

  @Prop({ default: false })
  isDeleted!: boolean;

  @Prop()
  deletedAt?: Date;

  @Prop()
  lastLoginAt?: Date;

  createdAt?: Date;
  updatedAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ role: 1, isActive: 1 });
UserSchema.index({ mobileNumber: 1, role: 1 }, { unique: true, name: 'mobileNumber_role_unique' });
UserSchema.index({ fullName: 'text', mobileNumber: 'text', email: 'text' });
