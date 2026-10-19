import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DoctorProfile, DoctorProfileDocument } from './schemas/doctor-profile.schema';
import { UsersService } from '../users/users.service';
import { Role, AuditAction } from '../common/enums';
import { toObjectId, normalizeMobileNumber } from '../common/utils';
import { CreateDoctorDto, UpdateDoctorDto } from './dto/doctor.dto';
import { buildPagination, getSkip } from '../common/dto/pagination.dto';
import { AuthUser } from '../common/decorators';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

@Injectable()
export class DoctorsService {
  constructor(
    @InjectModel(DoctorProfile.name)
    private readonly doctorModel: Model<DoctorProfileDocument>,
    private readonly usersService: UsersService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async create(dto: CreateDoctorDto, actor: AuthUser, meta?: { ip?: string; ua?: string }) {
    if (actor.role !== Role.ADMIN) {
      throw new ForbiddenException('Only admin can create doctors');
    }
    const mobile = normalizeMobileNumber(dto.mobileNumber);
    if (await this.usersService.findByMobile(mobile, Role.DOCTOR)) {
      throw new ConflictException('Mobile number already registered');
    }

    const user = await this.usersService.create({
      mobileNumber: mobile,
      fullName: dto.fullName,
      role: Role.DOCTOR,
      email: dto.email,
    });

    const profile = await this.doctorModel.create({
      userId: user._id,
      specializationIds: (dto.specializationIds || []).map((id) => toObjectId(id)),
      licenseNumber: dto.licenseNumber,
      qualification: dto.qualification,
      experienceYears: dto.experienceYears || 0,
      bio: dto.bio,
      consultationFee: dto.consultationFee || 0,
      clinicId: toObjectId(dto.clinicId),
      isAvailable: true,
    });

    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.DOCTOR_CREATED,
      entityType: 'Doctor',
      entityId: user._id.toString(),
      ipAddress: meta?.ip,
      userAgent: meta?.ua,
    });

    return {
      message: 'Doctor created successfully',
      data: { user: this.usersService.toSafeUser(user), profile },
    };
  }

  async findAll(params: {
    specialization?: string;
    search?: string;
    isAvailable?: boolean;
    page?: number;
    limit?: number;
  }) {
    const page = params.page || 1;
    const limit = params.limit || 20;
    const filter: Record<string, unknown> = { isDeleted: false };

    if (params.specialization) {
      filter.specializationIds = toObjectId(params.specialization);
    }
    if (params.isAvailable !== undefined) {
      filter.isAvailable = params.isAvailable;
    }

    let doctorIds: string[] | undefined;
    if (params.search) {
      const users = await this.usersService.searchUsers({
        search: params.search,
        role: Role.DOCTOR,
        page: 1,
        limit: 100,
      });
      doctorIds = users.data.map((u) => u._id.toString());
      filter.userId = { $in: doctorIds.map((id) => toObjectId(id)) };
    }

    const [profiles, total] = await Promise.all([
      this.doctorModel
        .find(filter)
        .populate('userId', 'fullName mobileNumber email profileImage isActive')
        .populate('specializationIds')
        .skip(getSkip(page, limit))
        .limit(limit)
        .exec(),
      this.doctorModel.countDocuments(filter),
    ]);

    return {
      message: 'Doctors retrieved',
      data: { data: profiles, pagination: buildPagination(page, limit, total) },
    };
  }

  async findOne(id: string) {
    const profile = await this.doctorModel
      .findOne({
        $or: [{ _id: toObjectId(id, 'doctorId') }, { userId: toObjectId(id, 'doctorId') }],
        isDeleted: false,
      })
      .populate('userId', 'fullName mobileNumber email profileImage isActive')
      .populate('specializationIds')
      .populate('clinicId');

    if (!profile) throw new NotFoundException('Doctor not found');
    return { message: 'Doctor retrieved', data: profile };
  }

  /** Resolve doctor profile by user id or doctor profile document id. */
  async getByUserId(doctorId: string) {
    const profile = await this.doctorModel
      .findOne({
        $or: [
          { userId: toObjectId(doctorId, 'doctorId') },
          { _id: toObjectId(doctorId, 'doctorId') },
        ],
        isDeleted: false,
      })
      .populate('specializationIds')
      .populate('clinicId');
    if (!profile) throw new NotFoundException('Doctor profile not found');
    return profile;
  }

  async update(id: string, dto: UpdateDoctorDto, actor: AuthUser) {
    const profile = await this.doctorModel.findOne({
      $or: [{ _id: toObjectId(id) }, { userId: toObjectId(id) }],
      isDeleted: false,
    });
    if (!profile) throw new NotFoundException('Doctor not found');

    if (actor.role === Role.DOCTOR && actor.userId !== profile.userId.toString()) {
      throw new ForbiddenException('Cannot update another doctor');
    }

    const userUpdates: Record<string, unknown> = {};
    if (dto.fullName) userUpdates.fullName = dto.fullName;
    if (dto.email !== undefined) userUpdates.email = dto.email;

    // Doctors cannot change consultation fee / specializations (admin only)
    if (actor.role === Role.DOCTOR) {
      delete (dto as Partial<UpdateDoctorDto>).consultationFee;
      delete (dto as Partial<UpdateDoctorDto>).specializationIds;
      delete (dto as Partial<UpdateDoctorDto>).clinicId;
    }

    if (Object.keys(userUpdates).length) {
      await this.usersService.updateProfile(profile.userId.toString(), userUpdates as never);
    }

    if (dto.specializationIds) {
      profile.specializationIds = dto.specializationIds.map((sid) => toObjectId(sid));
    }
    if (dto.licenseNumber !== undefined) profile.licenseNumber = dto.licenseNumber;
    if (dto.qualification !== undefined) profile.qualification = dto.qualification;
    if (dto.experienceYears !== undefined) profile.experienceYears = dto.experienceYears;
    if (dto.bio !== undefined) profile.bio = dto.bio;
    if (dto.consultationFee !== undefined && actor.role === Role.ADMIN) {
      profile.consultationFee = dto.consultationFee;
    }
    if (dto.clinicId && actor.role === Role.ADMIN) {
      profile.clinicId = toObjectId(dto.clinicId);
    }
    if (dto.isAvailable !== undefined) profile.isAvailable = dto.isAvailable;
    if (dto.unavailableDates) profile.unavailableDates = dto.unavailableDates;

    await profile.save();

    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.DOCTOR_UPDATED,
      entityType: 'Doctor',
      entityId: profile.userId.toString(),
    });

    return { message: 'Doctor updated', data: profile };
  }

  async setStatus(id: string, isActive: boolean, actor: AuthUser) {
    if (actor.role !== Role.ADMIN) throw new ForbiddenException();
    const profile = await this.doctorModel.findOne({
      $or: [{ _id: toObjectId(id) }, { userId: toObjectId(id) }],
    });
    if (!profile) throw new NotFoundException('Doctor not found');
    await this.usersService.setActiveStatus(profile.userId.toString(), isActive);
    if (!isActive) profile.isAvailable = false;
    await profile.save();
    return { message: `Doctor ${isActive ? 'activated' : 'deactivated'}`, data: profile };
  }

  async remove(id: string, actor: AuthUser) {
    if (actor.role !== Role.ADMIN) throw new ForbiddenException();
    const profile = await this.doctorModel.findOne({
      $or: [{ _id: toObjectId(id) }, { userId: toObjectId(id) }],
      isDeleted: false,
    });
    if (!profile) throw new NotFoundException('Doctor not found');

    profile.isDeleted = true;
    profile.isAvailable = false;
    await profile.save();
    await this.usersService.setActiveStatus(profile.userId.toString(), false);
    await this.auditLogsService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: AuditAction.DOCTOR_DELETED,
      entityType: 'Doctor',
      entityId: profile.userId.toString(),
    });

    return { message: 'Doctor removed', data: null };
  }
}
