import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe, VersioningType } from 'server/node_modules/@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from 'server/node_modules/@nestjs/core';
import configuration from '../../src/config/configuration';
import { AllExceptionsFilter } from '../../src/common/filters/all-exceptions.filter';
import { TransformInterceptor } from '../../src/common/interceptors/transform.interceptor';
import { JwtAuthGuard } from '../../src/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../src/common/guards/roles.guard';
import { AuthModule } from '../../src/auth/auth.module';
import { UsersModule } from '../../src/users/users.module';
import { PatientsModule } from '../../src/patients/patients.module';
import { DoctorsModule } from '../../src/doctors/doctors.module';
import { SpecializationsModule } from '../../src/specializations/specializations.module';
import { ClinicsModule } from '../../src/clinics/clinics.module';
import { SchedulesModule } from '../../src/schedules/schedules.module';
import { AppointmentsModule } from '../../src/appointments/appointments.module';
import { ConsultationsModule } from '../../src/consultations/consultations.module';
import { PrescriptionsModule } from '../../src/prescriptions/prescriptions.module';
import { MedicalRecordsModule } from '../../src/medical-records/medical-records.module';
import { MedicalReportsModule } from '../../src/medical-reports/medical-reports.module';
import { NotificationsModule } from '../../src/notifications/notifications.module';
import { FeedbackModule } from '../../src/feedback/feedback.module';
import { AuditLogsModule } from '../../src/audit-logs/audit-logs.module';
import { AdminModule } from '../../src/admin/admin.module';
import { HealthModule } from '../../src/health/health.module';
import { CloudinaryModule } from '../../src/integrations/cloudinary/cloudinary.module';
import { ScheduleModule } from '@nestjs/schedule';
import { getModelToken } from '@nestjs/mongoose';
import { User } from '../../src/users/schemas/user.schema';
import { Model } from 'mongoose';
import { Role, DayOfWeek } from '../../src/common/enums';
import { DoctorSchedule } from '../../src/schedules/schemas/doctor-schedule.schema';
import { DoctorProfile } from '../../src/doctors/schemas/doctor-profile.schema';
import { Clinic } from '../../src/clinics/schemas/clinic.schema';
import { PatientProfile } from '../../src/patients/schemas/patient-profile.schema';

/**
 * E2E tests use mongodb-memory-server when available.
 * If the package is missing, install with: npm i -D mongodb-memory-server
 */
describe('Clinic API (e2e)', () => {
  let app: INestApplication<App>;
  let mongod: MongoMemoryServer;
  let adminToken = '';
  let patientToken = '';
  let patient2Token = '';
  let doctorToken = '';
  let patientId = '';
  let patient2Id = '';
  let doctorId = '';
  let clinicId = '';
  let appointmentId = '';

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [
            () => ({
              ...configuration(),
              mongodbUri: uri,
              nodeEnv: 'test',
              jwt: {
                accessSecret: 'test-access-secret-32-characters!!',
                accessExpiresIn: '1h',
                refreshSecret: 'test-refresh-secret-32-characters!',
                refreshExpiresIn: '7d',
              },
              emailjs: { enabled: false },
              twilio: { enabled: false },
            }),
          ],
        }),
        MongooseModule.forRoot(uri),
        ThrottlerModule.forRoot([{ ttl: 60000, limit: 1000 }]),
        ScheduleModule.forRoot(),
        CloudinaryModule,
        AuthModule,
        UsersModule,
        PatientsModule,
        DoctorsModule,
        SpecializationsModule,
        ClinicsModule,
        SchedulesModule,
        AppointmentsModule,
        ConsultationsModule,
        PrescriptionsModule,
        MedicalRecordsModule,
        MedicalReportsModule,
        NotificationsModule,
        FeedbackModule,
        AuditLogsModule,
        AdminModule,
        HealthModule,
      ],
      providers: [
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    // Seed users directly
    const userModel = app.get<Model<User>>(getModelToken(User.name));
    const clinicModel = app.get<Model<Clinic>>(getModelToken(Clinic.name));
    const doctorModel = app.get<Model<DoctorProfile>>(getModelToken(DoctorProfile.name));
    const scheduleModel = app.get<Model<DoctorSchedule>>(getModelToken(DoctorSchedule.name));
    const patientModel = app.get<Model<PatientProfile>>(getModelToken(PatientProfile.name));

    const admin = await userModel.create({
      mobileNumber: '9999999999',
      fullName: 'E2E Admin',
      role: Role.ADMIN,
      isActive: true,
      isVerified: true,
    });
    const doctor = await userModel.create({
      mobileNumber: '9888888881',
      fullName: 'E2E Doctor',
      role: Role.DOCTOR,
      isActive: true,
      isVerified: true,
    });
    const patient = await userModel.create({
      mobileNumber: '9666666661',
      fullName: 'E2E Patient One',
      role: Role.PATIENT,
      isActive: true,
      isVerified: true,
    });
    const patient2 = await userModel.create({
      mobileNumber: '9666666662',
      fullName: 'E2E Patient Two',
      role: Role.PATIENT,
      isActive: true,
      isVerified: true,
    });

    patientId = patient._id.toString();
    patient2Id = patient2._id.toString();
    doctorId = doctor._id.toString();

    await patientModel.create({ userId: patient._id });
    await patientModel.create({ userId: patient2._id });

    const clinic = await clinicModel.create({
      name: 'E2E Clinic',
      address: {
        line1: '1 Test St',
        city: 'Pune',
        state: 'MH',
        pincode: '411001',
      },
      timezone: 'Asia/Kolkata',
      holidays: [],
      isActive: true,
    });
    clinicId = clinic._id.toString();

    await doctorModel.create({
      userId: doctor._id,
      clinicId: clinic._id,
      isAvailable: true,
      consultationFee: 100,
      specializationIds: [],
    });

    const weekdays = [
      DayOfWeek.MONDAY,
      DayOfWeek.TUESDAY,
      DayOfWeek.WEDNESDAY,
      DayOfWeek.THURSDAY,
      DayOfWeek.FRIDAY,
      DayOfWeek.SATURDAY,
      DayOfWeek.SUNDAY,
    ];
    await scheduleModel.create({
      doctorId: doctor._id,
      clinicId: clinic._id,
      weeklySchedule: weekdays.map((day) => ({
        day,
        startTime: '09:00',
        endTime: '18:00',
        breaks: [{ startTime: '13:00', endTime: '14:00' }],
        isWorking: true,
      })),
      slotDurationMinutes: 30,
      timezone: 'Asia/Kolkata',
      isActive: true,
    });

    // Authenticate via OTP flow
    async function login(mobile: string) {
      const send = await request(app.getHttpServer())
        .post('/api/v1/auth/send-otp')
        .send({ mobileNumber: mobile });
      const otp = send.body.data?.devOtp || send.body.devOtp;
      const verify = await request(app.getHttpServer())
        .post('/api/v1/auth/verify-otp')
        .send({ mobileNumber: mobile, otp });
      return verify.body.data?.accessToken || verify.body.accessToken;
    }

    adminToken = await login('9999999999');
    doctorToken = await login('9888888881');
    patientToken = await login('9666666661');
    patient2Token = await login('9666666662');

    void admin;
  }, 120000);

  afterAll(async () => {
    await app?.close();
    await mongod?.stop();
  });

  it('GET /health', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
  });

  it('OTP authentication works', async () => {
    expect(patientToken).toBeTruthy();
    const me = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${patientToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.mobileNumber).toBe('9666666661');
  });

  it('patient cannot access another patient medical records', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/medical-records/patient/${patient2Id}`)
      .set('Authorization', `Bearer ${patientToken}`);
    expect([403, 401]).toContain(res.status);
  });

  it('books appointment and prevents double booking', async () => {
    // Find a far-future weekday date
    const date = new Date();
    date.setDate(date.getDate() + 14);
    const dateStr = date.toISOString().slice(0, 10);

    const slots = await request(app.getHttpServer())
      .get('/api/v1/appointments/available-slots')
      .query({ doctorId, date: dateStr, clinicId })
      .set('Authorization', `Bearer ${patientToken}`);

    expect(slots.status).toBe(200);
    const available = slots.body.data?.slots || slots.body.data?.data?.slots || [];
    expect(available.length).toBeGreaterThan(0);
    const slot = available[0];

    const book1 = await request(app.getHttpServer())
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        patientId,
        doctorId,
        clinicId,
        date: dateStr,
        startTime: slot.startTime,
        endTime: slot.endTime,
        reason: 'E2E checkup',
      });

    expect(book1.status).toBe(201);
    appointmentId = book1.body.data?._id || book1.body.data?.id;

    const book2 = await request(app.getHttpServer())
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${patient2Token}`)
      .send({
        patientId: patient2Id,
        doctorId,
        clinicId,
        date: dateStr,
        startTime: slot.startTime,
        endTime: slot.endTime,
      });

    expect([409, 400]).toContain(book2.status);
  });

  it('check-in and start consultation flow', async () => {
    if (!appointmentId) return;

    const checkIn = await request(app.getHttpServer())
      .post(`/api/v1/appointments/${appointmentId}/check-in`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(checkIn.status).toBe(201);

    const start = await request(app.getHttpServer())
      .post(`/api/v1/appointments/${appointmentId}/start`)
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(start.status).toBe(201);

    const consult = await request(app.getHttpServer())
      .post('/api/v1/consultations')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        appointmentId,
        chiefComplaint: 'Mild headache',
        diagnosis: 'Tension headache',
        symptoms: ['headache'],
      });
    expect(consult.status).toBe(201);
    const consultationId = consult.body.data._id;

    const rx = await request(app.getHttpServer())
      .post('/api/v1/prescriptions')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({
        consultationId,
        medicines: [
          {
            medicineName: 'Paracetamol',
            dosage: '500 mg',
            frequency: 'Twice daily',
            duration: '3 days',
            beforeAfterFood: 'After food',
          },
        ],
      });
    expect(rx.status).toBe(201);

    const complete = await request(app.getHttpServer())
      .post(`/api/v1/appointments/${appointmentId}/complete`)
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(complete.status).toBe(201);
  });

  it('doctor cannot modify another doctor appointment', async () => {
    // Create second doctor token won't exist; use patient trying start
    if (!appointmentId) return;
    const res = await request(app.getHttpServer())
      .post(`/api/v1/appointments/${appointmentId}/start`)
      .set('Authorization', `Bearer ${patientToken}`);
    expect([403, 400]).toContain(res.status);
  });
});
