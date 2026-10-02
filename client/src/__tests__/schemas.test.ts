import { describe, it, expect } from 'vitest';
import {
  mobileSchema,
  otpSchema,
  loginSchema,
  registerSchema,
  appointmentBookingSchema,
  consultationSchema,
  prescriptionSchema,
  patientProfileSchema,
  createDoctorSchema,
} from '@/schemas';

// ── Mobile ────────────────────────────────────────────────────────────────────
describe('mobileSchema', () => {
  it('accepts a valid Indian mobile number', () => {
    expect(mobileSchema.safeParse('9876543210').success).toBe(true);
    expect(mobileSchema.safeParse('6000000000').success).toBe(true);
  });

  it('rejects numbers starting with 0-5', () => {
    expect(mobileSchema.safeParse('1234567890').success).toBe(false);
    expect(mobileSchema.safeParse('5999999999').success).toBe(false);
  });

  it('rejects numbers that are too short or too long', () => {
    expect(mobileSchema.safeParse('987654321').success).toBe(false);
    expect(mobileSchema.safeParse('98765432100').success).toBe(false);
  });
});

// ── OTP ───────────────────────────────────────────────────────────────────────
describe('otpSchema', () => {
  it('accepts valid mobile + 6-digit numeric OTP', () => {
    expect(otpSchema.safeParse({ mobile: '9876543210', otp: '123456' }).success).toBe(true);
  });

  it('rejects non-numeric OTP', () => {
    expect(otpSchema.safeParse({ mobile: '9876543210', otp: '12345a' }).success).toBe(false);
  });

  it('rejects OTP shorter than 6 digits', () => {
    expect(otpSchema.safeParse({ mobile: '9876543210', otp: '12345' }).success).toBe(false);
  });

  it('rejects OTP longer than 6 digits', () => {
    expect(otpSchema.safeParse({ mobile: '9876543210', otp: '1234567' }).success).toBe(false);
  });
});

// ── Register ──────────────────────────────────────────────────────────────────
describe('loginSchema', () => {
  it('accepts username + password login', () => {
    expect(loginSchema.safeParse({ identifier: 'priya', password: 'StrongPass123' }).success).toBe(true);
  });

  it('accepts email + password login', () => {
    expect(loginSchema.safeParse({ identifier: 'priya@example.com', password: 'StrongPass123' }).success).toBe(true);
  });

  it('rejects short passwords', () => {
    expect(loginSchema.safeParse({ identifier: 'priya', password: 'abc' }).success).toBe(false);
  });
});

describe('registerSchema', () => {
  const base = {
    name: 'Priya Sharma',
    mobile: '9876543210',
    username: 'priya',
    password: 'StrongPass123',
    otp: '654321',
  };

  it('accepts valid data without optional email', () => {
    expect(registerSchema.safeParse(base).success).toBe(true);
  });

  it('accepts valid data with email', () => {
    expect(registerSchema.safeParse({ ...base, email: 'priya@example.com' }).success).toBe(true);
  });

  it('rejects name shorter than 2 characters', () => {
    expect(registerSchema.safeParse({ ...base, name: 'A' }).success).toBe(false);
  });

  it('rejects invalid email', () => {
    expect(registerSchema.safeParse({ ...base, email: 'not-an-email' }).success).toBe(false);
  });

  it('requires a username and password', () => {
    expect(registerSchema.safeParse({ ...base, username: '', password: '' }).success).toBe(false);
  });
});

// ── Appointment Booking ───────────────────────────────────────────────────────
describe('appointmentBookingSchema', () => {
  const base = {
    doctorId: 'doc-1',
    date: '2026-09-20',
    slotId: 'slot-1',
    reason: 'Fever and headache',
  };

  it('accepts valid booking data', () => {
    expect(appointmentBookingSchema.safeParse(base).success).toBe(true);
  });

  it('rejects missing doctorId', () => {
    const { doctorId: _, ...rest } = base;
    expect(appointmentBookingSchema.safeParse({ ...rest, doctorId: '' }).success).toBe(false);
  });

  it('rejects reason shorter than 5 characters', () => {
    expect(appointmentBookingSchema.safeParse({ ...base, reason: 'Ache' }).success).toBe(false);
  });
});

// ── Consultation ──────────────────────────────────────────────────────────────
describe('consultationSchema', () => {
  const base = { symptoms: 'Cough and cold', diagnosis: 'URTI' };

  it('accepts minimal valid consultation', () => {
    expect(consultationSchema.safeParse(base).success).toBe(true);
  });

  it('coerces numeric vitals from string inputs', () => {
    const result = consultationSchema.safeParse({
      ...base,
      vitals: { heartRate: '72', temperature: '37.2', weight: '68', height: '170', oxygenSaturation: '98' },
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.vitals?.heartRate).toBe(72);
      expect(result.data.vitals?.temperature).toBe(37.2);
    }
  });

  it('treats empty string vitals as undefined', () => {
    const result = consultationSchema.safeParse({ ...base, vitals: { heartRate: '', temperature: '' } });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.vitals?.heartRate).toBeUndefined();
    }
  });

  it('rejects symptoms shorter than 3 characters', () => {
    expect(consultationSchema.safeParse({ ...base, symptoms: 'ab' }).success).toBe(false);
  });
});

// ── Prescription ──────────────────────────────────────────────────────────────
describe('prescriptionSchema', () => {
  const validMedicine = {
    name: 'Paracetamol 500mg',
    dosage: '1 tablet',
    frequency: 'TDS',
    duration: '5 days',
    timing: 'AFTER_MEAL' as const,
  };

  it('accepts valid prescription', () => {
    expect(prescriptionSchema.safeParse({ medicines: [validMedicine] }).success).toBe(true);
  });

  it('rejects empty medicines array', () => {
    expect(prescriptionSchema.safeParse({ medicines: [] }).success).toBe(false);
  });

  it('rejects invalid timing value', () => {
    const bad = { ...validMedicine, timing: 'WRONG' };
    expect(prescriptionSchema.safeParse({ medicines: [bad] }).success).toBe(false);
  });

  it('rejects medicine without name', () => {
    const bad = { ...validMedicine, name: '' };
    expect(prescriptionSchema.safeParse({ medicines: [bad] }).success).toBe(false);
  });
});

// ── Patient Profile ───────────────────────────────────────────────────────────
describe('patientProfileSchema', () => {
  it('accepts minimal profile with just name', () => {
    expect(patientProfileSchema.safeParse({ name: 'Ravi Kumar' }).success).toBe(true);
  });

  it('rejects name shorter than 2 characters', () => {
    expect(patientProfileSchema.safeParse({ name: 'R' }).success).toBe(false);
  });

  it('accepts valid gender enum', () => {
    expect(patientProfileSchema.safeParse({ name: 'Test', gender: 'MALE' }).success).toBe(true);
    expect(patientProfileSchema.safeParse({ name: 'Test', gender: 'OTHER' }).success).toBe(true);
  });

  it('rejects invalid gender value', () => {
    expect(patientProfileSchema.safeParse({ name: 'Test', gender: 'UNKNOWN' }).success).toBe(false);
  });
});

// ── Create Doctor ─────────────────────────────────────────────────────────────
describe('createDoctorSchema', () => {
  const base = {
    name: 'Dr. Rajesh',
    mobile: '8888888888',
    specializationId: 'spec-1',
    qualification: 'MBBS',
    experience: 5,
    consultationFee: 500,
  };

  it('accepts valid doctor data', () => {
    expect(createDoctorSchema.safeParse(base).success).toBe(true);
  });

  it('coerces string experience to number', () => {
    const result = createDoctorSchema.safeParse({ ...base, experience: '10' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.experience).toBe(10);
  });

  it('rejects missing specializationId', () => {
    expect(createDoctorSchema.safeParse({ ...base, specializationId: '' }).success).toBe(false);
  });
});
