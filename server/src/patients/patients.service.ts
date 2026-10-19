import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  PatientProfile,
  PatientProfileDocument,
} from './schemas/patient-profile.schema';
import { UsersService } from '../users/users.service';
import { Role, AppointmentStatus } from '../common/enums';
import { toObjectId, normalizeMobileNumber } from '../common/utils';
import { RegisterPatientDto, UpdatePatientProfileDto } from './dto/patient.dto';
import { Appointment, AppointmentDocument } from '../appointments/schemas/appointment.schema';
import { Prescription, PrescriptionDocument } from '../prescriptions/schemas/prescription.schema';
import { MedicalRecord, MedicalRecordDocument } from '../medical-records/schemas/medical-record.schema';
import { MedicalReport, MedicalReportDocument } from '../medical-reports/schemas/medical-report.schema';
import { buildPagination, getSkip } from '../common/dto/pagination.dto';
import { AuthUser } from '../common/decorators';

@Injectable()
export class PatientsService {
  constructor(
    @InjectModel(PatientProfile.name)
    private readonly patientModel: Model<PatientProfileDocument>,
    @InjectModel(Appointment.name)
    private readonly appointmentModel: Model<AppointmentDocument>,
    @InjectModel(Prescription.name)
    private readonly prescriptionModel: Model<PrescriptionDocument>,
    @InjectModel(MedicalRecord.name)
    private readonly medicalRecordModel: Model<MedicalRecordDocument>,
    @InjectModel(MedicalReport.name)
    private readonly medicalReportModel: Model<MedicalReportDocument>,
    private readonly usersService: UsersService,
  ) {}

  async registerPatient(dto: RegisterPatientDto, actor: AuthUser) {
    if (![Role.ADMIN, Role.RECEPTIONIST].includes(actor.role)) {
      throw new ForbiddenException('Only admin or receptionist can register patients');
    }

    const mobile = normalizeMobileNumber(dto.mobileNumber);
    const existing = await this.usersService.findByMobile(mobile, Role.PATIENT);
    if (existing) throw new ConflictException('Mobile number already registered');

    const user = await this.usersService.create({
      mobileNumber: mobile,
      fullName: dto.fullName,
      role: Role.PATIENT,
      email: dto.email,
      gender: dto.gender,
      dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
    });

    const profile = await this.patientModel.create({
      userId: user._id,
      address: dto.address,
      emergencyContact: dto.emergencyContact,
    });

    return {
      message: 'Patient registered successfully',
      data: {
        user: this.usersService.toSafeUser(user),
        profile,
      },
    };
  }

  async getMe(userId: string) {
    const user = await this.usersService.findById(userId);
    let profile = await this.patientModel.findOne({ userId: user._id, isDeleted: false });
    if (!profile) {
      profile = await this.patientModel.create({ userId: user._id });
    }
    return {
      message: 'Patient profile',
      data: { user: this.usersService.toSafeUser(user), profile },
    };
  }

  async updateMe(userId: string, dto: UpdatePatientProfileDto) {
    const userUpdates: Record<string, unknown> = {};
    if (dto.fullName) userUpdates.fullName = dto.fullName;
    if (dto.email !== undefined) userUpdates.email = dto.email;
    if (dto.gender) userUpdates.gender = dto.gender;
    if (dto.dateOfBirth) userUpdates.dateOfBirth = new Date(dto.dateOfBirth);
    if (dto.profileImage) userUpdates.profileImage = dto.profileImage;

    if (Object.keys(userUpdates).length) {
      await this.usersService.updateProfile(userId, userUpdates as never);
    }

    const profileUpdates: Record<string, unknown> = {};
    if (dto.address) profileUpdates.address = dto.address;
    if (dto.emergencyContact) profileUpdates.emergencyContact = dto.emergencyContact;
    if (dto.bloodGroup) profileUpdates.bloodGroup = dto.bloodGroup;
    if (dto.medicalHistory !== undefined) profileUpdates.medicalHistory = dto.medicalHistory;

    const profile = await this.patientModel.findOneAndUpdate(
      { userId: toObjectId(userId) },
      { $set: profileUpdates },
      { new: true, upsert: true },
    );

    const user = await this.usersService.findById(userId);
    return {
      message: 'Profile updated',
      data: { user: this.usersService.toSafeUser(user), profile },
    };
  }

  async getMyAppointments(
    userId: string,
    query: { status?: string; page?: number; limit?: number; upcoming?: boolean },
  ) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const filter: Record<string, unknown> = {
      patientId: toObjectId(userId),
      isDeleted: false,
    };

    if (query.status) filter.status = query.status;
    if (query.upcoming) {
      filter.status = {
        $in: [
          AppointmentStatus.PENDING,
          AppointmentStatus.CONFIRMED,
          AppointmentStatus.CHECKED_IN,
          AppointmentStatus.WAITING,
        ],
      };
      filter.date = { $gte: new Date().toISOString().slice(0, 10) };
    }

    const [data, total] = await Promise.all([
      this.appointmentModel
        .find(filter)
        .sort({ date: -1, startTime: -1 })
        .skip(getSkip(page, limit))
        .limit(limit)
        .populate('doctorId', 'fullName mobileNumber')
        .exec(),
      this.appointmentModel.countDocuments(filter),
    ]);

    return {
      message: 'Appointments retrieved',
      data: { data, pagination: buildPagination(page, limit, total) },
    };
  }

  async getMyPrescriptions(userId: string, page = 1, limit = 20) {
    const filter = { patientId: toObjectId(userId) };
    const [data, total] = await Promise.all([
      this.prescriptionModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(getSkip(page, limit))
        .limit(limit)
        .populate('doctorId', 'fullName')
        .exec(),
      this.prescriptionModel.countDocuments(filter),
    ]);
    return {
      message: 'Prescriptions retrieved',
      data: { data, pagination: buildPagination(page, limit, total) },
    };
  }

  async getMyMedicalRecords(userId: string, page = 1, limit = 20) {
    const filter = { patientId: toObjectId(userId) };
    const [data, total] = await Promise.all([
      this.medicalRecordModel
        .find(filter)
        .sort({ visitDate: -1 })
        .skip(getSkip(page, limit))
        .limit(limit)
        .populate('doctorId', 'fullName')
        .populate('consultationId')
        .populate('prescriptionId')
        .exec(),
      this.medicalRecordModel.countDocuments(filter),
    ]);
    const sanitized = data.map((record) => {
      const value = record.toObject();
      if (value.consultationId && typeof value.consultationId === 'object') {
        delete (value.consultationId as { doctorNotes?: string }).doctorNotes;
      }
      return value;
    });
    return {
      message: 'Medical records retrieved',
      data: { data: sanitized, pagination: buildPagination(page, limit, total) },
    };
  }

  async getMyReports(userId: string, page = 1, limit = 20) {
    const filter = { patientId: toObjectId(userId), isDeleted: false };
    const [data, total] = await Promise.all([
      this.medicalReportModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(getSkip(page, limit))
        .limit(limit)
        .exec(),
      this.medicalReportModel.countDocuments(filter),
    ]);
    return {
      message: 'Medical reports retrieved',
      data: { data, pagination: buildPagination(page, limit, total) },
    };
  }

  async searchPatients(search: string, page = 1, limit = 20, actor?: AuthUser) {
    const userIds = actor?.role === Role.DOCTOR
      ? (await this.appointmentModel.distinct('patientId', {
          doctorId: toObjectId(actor.userId),
          isDeleted: false,
        })).map((id) => id.toString())
      : undefined;
    const users = await this.usersService.searchUsers({
      search,
      role: Role.PATIENT,
      page,
      limit,
      userIds,
    });
    return {
      message: 'Patients found',
      data: {
        data: users.data.map((user) => this.usersService.toSafeUser(user)),
        pagination: users.pagination,
      },
    };
  }

  async getPatientBasicInfo(patientId: string, actor: AuthUser) {
    if (actor.role === Role.PATIENT && actor.userId !== patientId) {
      throw new ForbiddenException('Cannot access another patient');
    }
    const user = await this.usersService.findById(patientId);
    if (user.role !== Role.PATIENT) throw new NotFoundException('Patient not found');
    const profile = await this.patientModel.findOne({ userId: user._id });

    // Receptionists get limited fields
    if (actor.role === Role.RECEPTIONIST) {
      return {
        message: 'Patient basic info',
        data: {
          user: {
            id: user._id.toString(),
            fullName: user.fullName,
            mobileNumber: user.mobileNumber,
            email: user.email,
            gender: user.gender,
            dateOfBirth: user.dateOfBirth,
          },
          address: profile?.address,
          emergencyContact: profile?.emergencyContact,
        },
      };
    }

    return {
      message: 'Patient info',
      data: { user: this.usersService.toSafeUser(user), profile },
    };
  }

  async assertPatientAccess(patientId: string, actor: AuthUser) {
    if (actor.role === Role.ADMIN) return;
    if (actor.role === Role.PATIENT && actor.userId === patientId) return;
    if (actor.role === Role.DOCTOR) {
      const treated = await this.appointmentModel.exists({
        doctorId: toObjectId(actor.userId),
        patientId: toObjectId(patientId),
        isDeleted: false,
      });
      if (treated) return;
    }
    throw new ForbiddenException('Not authorized to access this patient data');
  }
}
