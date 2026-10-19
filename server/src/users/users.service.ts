import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from './schemas/user.schema';
import { Role, Gender } from '../common/enums';
import { normalizeMobileNumber, toObjectId } from '../common/utils';
import { buildPagination, getSkip, PaginatedResult } from '../common/dto/pagination.dto';

export interface CreateUserInput {
  mobileNumber: string;
  fullName: string;
  role: Role;
  username?: string;
  email?: string;
  passwordHash?: string;
  gender?: Gender;
  dateOfBirth?: Date;
  profileImage?: string;
}

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly userModel: Model<UserDocument>) {}

  private normalizeUsername(username?: string): string | undefined {
    if (!username) return undefined;
    return username.trim().toLowerCase();
  }

  private async assertUsernameAvailable(username?: string, excludeUserId?: string): Promise<void> {
    const normalized = this.normalizeUsername(username);
    if (!normalized) return;

    const filter: Record<string, unknown> = {
      username: normalized,
      isDeleted: false,
    };

    if (excludeUserId) {
      filter._id = { $ne: toObjectId(excludeUserId) };
    }

    const existing = await this.userModel.findOne(filter);
    if (existing) {
      throw new ConflictException('Username already taken');
    }
  }

  async create(input: CreateUserInput): Promise<UserDocument> {
    const mobileNumber = normalizeMobileNumber(input.mobileNumber);
    const existing = await this.userModel.findOne({ mobileNumber, role: input.role, isDeleted: false });
    if (existing) {
      throw new ConflictException('Mobile number already registered');
    }

    await this.assertUsernameAvailable(input.username);

    if (input.email) {
      const emailTaken = await this.userModel.findOne({ email: input.email.toLowerCase(), isDeleted: false });
      if (emailTaken) {
        throw new ConflictException('Email already registered');
      }
    }

    return this.userModel.create({
      ...input,
      username: input.username?.toLowerCase(),
      email: input.email?.toLowerCase(),
      mobileNumber,
      passwordHash: input.passwordHash,
      isActive: true,
      isVerified: false,
      isDeleted: false,
    });
  }

  async findById(id: string): Promise<UserDocument> {
    const user = await this.userModel.findOne({
      _id: toObjectId(id, 'userId'),
      isDeleted: false,
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByMobile(mobileNumber: string, role?: Role): Promise<UserDocument | null> {
    const normalized = normalizeMobileNumber(mobileNumber);
    return this.userModel.findOne({
      mobileNumber: normalized,
      ...(role ? { role } : {}),
      isDeleted: false,
    });
  }

  async findPendingStaffActivation(mobileNumber: string): Promise<UserDocument | null> {
    const normalized = normalizeMobileNumber(mobileNumber);
    return this.userModel.findOne({
      mobileNumber: normalized,
      role: { $in: [Role.DOCTOR, Role.RECEPTIONIST] },
      isActive: true,
      isDeleted: false,
      $or: [{ passwordHash: { $exists: false } }, { passwordHash: null }],
    });
  }

  async setInitialStaffPassword(userId: string, passwordHash: string): Promise<UserDocument | null> {
    return this.userModel
      .findOneAndUpdate(
        {
          _id: toObjectId(userId, 'userId'),
          role: { $in: [Role.DOCTOR, Role.RECEPTIONIST] },
          isActive: true,
          isDeleted: false,
          $or: [{ passwordHash: { $exists: false } }, { passwordHash: null }],
        },
        { $set: { passwordHash, isVerified: true, lastLoginAt: new Date() } },
        { new: true },
      )
      .select('+passwordHash');
  }

  async findByUsername(username: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ username: username.toLowerCase(), isDeleted: false }).select('+passwordHash');
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase(), isDeleted: false }).select('+passwordHash');
  }

  async findByIdentifier(identifier: string): Promise<UserDocument | null> {
    const value = identifier.trim();
    if (!value) return null;

    const query: { isDeleted: boolean; $or: Array<Record<string, unknown>> } = {
      isDeleted: false,
      $or: [
        { username: value.toLowerCase() },
        { email: value.toLowerCase() },
      ],
    };

    if (/^\+?[0-9\s\-()]{10,15}$/.test(value)) {
      query.$or.push({ mobileNumber: normalizeMobileNumber(value) });
    }

    return this.userModel.findOne(query).select('+passwordHash');
  }

  async findOrCreatePatient(
    mobileNumber: string,
    fullName?: string,
    details?: { username?: string; email?: string; password?: string },
  ): Promise<{ user: UserDocument; isNew: boolean }> {
    const normalized = normalizeMobileNumber(mobileNumber);
    let user = await this.userModel.findOne({ mobileNumber: normalized, role: Role.PATIENT, isDeleted: false });
    if (user) {
      return { user, isNew: false };
    }

    const username = this.normalizeUsername(details?.username);
    const email = details?.email?.trim().toLowerCase();
    const passwordHash = details?.password ? await bcrypt.hash(details.password, 10) : undefined;

    if (username) {
      await this.assertUsernameAvailable(username);
    }

    user = await this.userModel.create({
      mobileNumber: normalized,
      fullName: fullName || `Patient ${normalized.slice(-4)}`,
      username,
      email,
      passwordHash,
      role: Role.PATIENT,
      isActive: true,
      isVerified: true,
      isDeleted: false,
    });
    return { user, isNew: true };
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.userModel.updateOne(
      { _id: toObjectId(userId) },
      { $set: { lastLoginAt: new Date(), isVerified: true } },
    );
  }

  async updateProfile(
    userId: string,
    updates: Partial<Pick<User, 'fullName' | 'email' | 'username' | 'passwordHash' | 'gender' | 'dateOfBirth' | 'profileImage'>>,
  ): Promise<UserDocument> {
    const normalizedUpdates = { ...updates };
    if (normalizedUpdates.username) {
      normalizedUpdates.username = this.normalizeUsername(normalizedUpdates.username);
      await this.assertUsernameAvailable(normalizedUpdates.username, userId);
    }
    if (normalizedUpdates.email) {
      normalizedUpdates.email = normalizedUpdates.email.toLowerCase();
      const emailTaken = await this.userModel.findOne({ email: normalizedUpdates.email, isDeleted: false, _id: { $ne: toObjectId(userId) } });
      if (emailTaken) {
        throw new ConflictException('Email already registered');
      }
    }

    const user = await this.userModel.findOneAndUpdate(
      { _id: toObjectId(userId), isDeleted: false },
      { $set: normalizedUpdates },
      { new: true },
    );
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async setActiveStatus(userId: string, isActive: boolean): Promise<UserDocument> {
    const user = await this.userModel.findOneAndUpdate(
      { _id: toObjectId(userId), isDeleted: false },
      { $set: { isActive } },
      { new: true },
    );
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async softDelete(userId: string): Promise<void> {
    await this.userModel.updateOne(
      { _id: toObjectId(userId) },
      { $set: { isDeleted: true, isActive: false, deletedAt: new Date() } },
    );
  }

  async searchUsers(params: {
    search?: string;
    role?: Role;
    page?: number;
    limit?: number;
    userIds?: string[];
  }): Promise<PaginatedResult<UserDocument>> {
    const page = params.page || 1;
    const limit = params.limit || 20;
    const filter: Record<string, unknown> = { isDeleted: false };

    if (params.role) filter.role = params.role;
    if (params.userIds) {
      if (!params.userIds.length) {
        return { data: [], pagination: buildPagination(page, limit, 0) };
      }
      filter._id = { $in: params.userIds.map((id) => toObjectId(id, 'userId')) };
    }
    if (params.search) {
      filter.$or = [
        { fullName: { $regex: params.search, $options: 'i' } },
        { mobileNumber: { $regex: params.search, $options: 'i' } },
        { email: { $regex: params.search, $options: 'i' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.userModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(getSkip(page, limit))
        .limit(Math.min(100, limit))
        .exec(),
      this.userModel.countDocuments(filter),
    ]);

    return { data, pagination: buildPagination(page, limit, total) };
  }

  toSafeUser(user: UserDocument) {
    return {
      id: user._id.toString(),
      name: user.fullName,
      fullName: user.fullName,
      mobile: user.mobileNumber,
      mobileNumber: user.mobileNumber,
      email: user.email,
      username: user.username,
      role: user.role,
      profileImage: user.profileImage,
      gender: user.gender,
      dateOfBirth: user.dateOfBirth,
      isActive: user.isActive,
      isVerified: user.isVerified,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
