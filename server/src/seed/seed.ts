/**
 * Development seed script.
 * Usage: npm run seed
 * Requires MONGODB_URI in .env
 *
 * Creates clearly labeled DEV seed data — not real medical information.
 */
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from '../app.module';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../users/schemas/user.schema';
import { PatientProfile } from '../patients/schemas/patient-profile.schema';
import { DoctorProfile } from '../doctors/schemas/doctor-profile.schema';
import { Specialization } from '../specializations/schemas/specialization.schema';
import { Clinic } from '../clinics/schemas/clinic.schema';
import { DoctorSchedule } from '../schedules/schemas/doctor-schedule.schema';
import { Appointment } from '../appointments/schemas/appointment.schema';
import {
  Role,
  DayOfWeek,
  Gender,
  AppointmentStatus,
  AppointmentType,
} from '../common/enums';
import { ConfigService } from '@nestjs/config';

async function seed() {
  const logger = new Logger('Seed');
  const app = await NestFactory.createApplicationContext(AppModule);
  const config = app.get(ConfigService);

  const userModel = app.get<Model<User>>(getModelToken(User.name));
  const patientModel = app.get<Model<PatientProfile>>(getModelToken(PatientProfile.name));
  const doctorModel = app.get<Model<DoctorProfile>>(getModelToken(DoctorProfile.name));
  const specModel = app.get<Model<Specialization>>(getModelToken(Specialization.name));
  const clinicModel = app.get<Model<Clinic>>(getModelToken(Clinic.name));
  const scheduleModel = app.get<Model<DoctorSchedule>>(getModelToken(DoctorSchedule.name));
  const appointmentModel = app.get<Model<Appointment>>(getModelToken(Appointment.name));

  logger.log('Seeding development data...');

  // Clear previous seed mobiles only (safe for local dev)
  const seedMobiles = [
    '9999999999',
    '9888888881',
    '9888888882',
    '9777777771',
    '9666666661',
    '9666666662',
  ];
  await userModel.deleteMany({ mobileNumber: { $in: seedMobiles } });

  const adminMobile = config.get<string>('app.seed.adminMobile') || '9999999999';
  const admin = await userModel.create({
    mobileNumber: adminMobile,
    fullName: config.get<string>('app.seed.adminName') || 'DEV System Admin',
    role: Role.ADMIN,
    email: 'admin.dev@clinic.local',
    isActive: true,
    isVerified: true,
  });

  const specs = await Promise.all(
    [
      { code: 'CARDIOLOGY', name: 'Cardiology', description: 'Heart care' },
      { code: 'DERMATOLOGY', name: 'Dermatology', description: 'Skin care' },
      { code: 'GENERAL_MEDICINE', name: 'General Medicine', description: 'General care' },
      { code: 'ORTHOPEDICS', name: 'Orthopedics', description: 'Bone & joint' },
      { code: 'PEDIATRICS', name: 'Pediatrics', description: 'Child care' },
    ].map(async (s) => {
      const existing = await specModel.findOne({ code: s.code });
      if (existing) return existing;
      return specModel.create({ ...s, isActive: true });
    }),
  );

  const clinic = await clinicModel.create({
    name: 'DEV Sunrise Health Clinic',
    address: {
      line1: '123 Demo Street',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
      country: 'India',
    },
    phone: '02012345678',
    email: 'clinic.dev@clinic.local',
    timezone: 'Asia/Kolkata',
    workingHours: [
      { day: 'MONDAY', openTime: '09:00', closeTime: '18:00', isClosed: false },
      { day: 'TUESDAY', openTime: '09:00', closeTime: '18:00', isClosed: false },
      { day: 'WEDNESDAY', openTime: '09:00', closeTime: '18:00', isClosed: false },
      { day: 'THURSDAY', openTime: '09:00', closeTime: '18:00', isClosed: false },
      { day: 'FRIDAY', openTime: '09:00', closeTime: '18:00', isClosed: false },
      { day: 'SATURDAY', openTime: '09:00', closeTime: '13:00', isClosed: false },
      { day: 'SUNDAY', openTime: '00:00', closeTime: '00:00', isClosed: true },
    ],
    holidays: [],
    isActive: true,
  });

  const doctorUser1 = await userModel.create({
    mobileNumber: '9888888881',
    fullName: 'DEV Dr. Anita Sharma',
    role: Role.DOCTOR,
    email: 'anita.dev@clinic.local',
    gender: Gender.FEMALE,
    isActive: true,
    isVerified: true,
  });
  const doctorUser2 = await userModel.create({
    mobileNumber: '9888888882',
    fullName: 'DEV Dr. Rajesh Patel',
    role: Role.DOCTOR,
    email: 'rajesh.dev@clinic.local',
    gender: Gender.MALE,
    isActive: true,
    isVerified: true,
  });

  await doctorModel.create({
    userId: doctorUser1._id,
    specializationIds: [specs[0]._id, specs[2]._id],
    licenseNumber: 'DEV-LIC-001',
    qualification: 'MBBS, MD',
    experienceYears: 10,
    bio: 'DEV seed cardiologist',
    consultationFee: 500,
    clinicId: clinic._id,
    isAvailable: true,
  });
  await doctorModel.create({
    userId: doctorUser2._id,
    specializationIds: [specs[3]._id],
    licenseNumber: 'DEV-LIC-002',
    qualification: 'MBBS, MS Ortho',
    experienceYears: 8,
    bio: 'DEV seed orthopedist',
    consultationFee: 600,
    clinicId: clinic._id,
    isAvailable: true,
  });

  const weekdays = [
    DayOfWeek.MONDAY,
    DayOfWeek.TUESDAY,
    DayOfWeek.WEDNESDAY,
    DayOfWeek.THURSDAY,
    DayOfWeek.FRIDAY,
  ];
  const weeklySchedule = weekdays.map((day) => ({
    day,
    startTime: '09:00',
    endTime: '18:00',
    breaks: [{ startTime: '13:00', endTime: '14:00' }],
    isWorking: true,
  }));

  await scheduleModel.create({
    doctorId: doctorUser1._id,
    clinicId: clinic._id,
    weeklySchedule,
    slotDurationMinutes: 30,
    timezone: 'Asia/Kolkata',
    isActive: true,
  });
  await scheduleModel.create({
    doctorId: doctorUser2._id,
    clinicId: clinic._id,
    weeklySchedule,
    slotDurationMinutes: 30,
    timezone: 'Asia/Kolkata',
    isActive: true,
  });

  const receptionist = await userModel.create({
    mobileNumber: '9777777771',
    fullName: 'DEV Receptionist Meera',
    role: Role.RECEPTIONIST,
    email: 'meera.dev@clinic.local',
    isActive: true,
    isVerified: true,
  });

  const patient1 = await userModel.create({
    mobileNumber: '9666666661',
    fullName: 'DEV Patient Amit',
    role: Role.PATIENT,
    email: 'amit.dev@clinic.local',
    gender: Gender.MALE,
    isActive: true,
    isVerified: true,
  });
  const patient2 = await userModel.create({
    mobileNumber: '9666666662',
    fullName: 'DEV Patient Sneha',
    role: Role.PATIENT,
    email: 'sneha.dev@clinic.local',
    gender: Gender.FEMALE,
    isActive: true,
    isVerified: true,
  });

  await patientModel.create({
    userId: patient1._id,
    address: { line1: 'Demo Lane 1', city: 'Pune', state: 'MH', pincode: '411001' },
    emergencyContact: { name: 'DEV Contact', relationship: 'Spouse', mobileNumber: '9666666669' },
  });
  await patientModel.create({
    userId: patient2._id,
    address: { line1: 'Demo Lane 2', city: 'Pune', state: 'MH', pincode: '411002' },
  });

  // Sample future appointment (next Monday-ish)
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  // Find next weekday
  while (tomorrow.getDay() === 0) tomorrow.setDate(tomorrow.getDate() + 1);
  const dateStr = tomorrow.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

  await appointmentModel.create({
    patientId: patient1._id,
    doctorId: doctorUser1._id,
    clinicId: clinic._id,
    date: dateStr,
    startTime: '10:00',
    endTime: '10:30',
    status: AppointmentStatus.CONFIRMED,
    type: AppointmentType.IN_CLINIC,
    reason: 'DEV sample checkup',
    createdBy: receptionist._id,
  });

  logger.log('Seed complete.');
  logger.log(`Admin mobile: ${admin.mobileNumber}`);
  logger.log(`Doctor1 mobile: ${doctorUser1.mobileNumber}`);
  logger.log(`Doctor2 mobile: ${doctorUser2.mobileNumber}`);
  logger.log(`Receptionist mobile: ${receptionist.mobileNumber}`);
  logger.log(`Patient1 mobile: ${patient1.mobileNumber}`);
  logger.log(`Patient2 mobile: ${patient2.mobileNumber}`);
  logger.log('Use POST /api/v1/auth/send-otp then verify-otp with these mobiles.');
  logger.log('In development, OTP is returned as devOtp in the send-otp response.');

  await app.close();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
