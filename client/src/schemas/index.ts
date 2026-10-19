import { z } from 'zod/v4';

export const mobileSchema = z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number');

export const otpSchema = z.object({
  mobile: mobileSchema,
  otp: z.string().length(6, 'OTP must be 6 digits').regex(/^\d{6}$/, 'OTP must be numeric'),
});

export const sendOtpSchema = z.object({ mobile: mobileSchema });

export const staffActivationSchema = z
  .object({
    otp: z.string().length(6, 'OTP must be 6 digits').regex(/^\d{6}$/, 'OTP must be numeric'),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  identifier: z.string().min(3, 'Enter your username or email').max(100),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  mobile: mobileSchema,
  username: z.string().min(3, 'Username must be at least 3 characters').max(30).regex(/^[a-zA-Z0-9_.-]+$/, 'Username can only include letters, numbers, dots, underscores, and hyphens'),
  email: z.email('Invalid email').optional().or(z.literal('')),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  otp: z.string().length(6, 'OTP must be 6 digits').regex(/^\d{6}$/),
});

export const appointmentBookingSchema = z.object({
  doctorId: z.string().min(1, 'Select a doctor'),
  date: z.string().min(1, 'Select a date'),
  slotId: z.string().min(1, 'Select a time slot'),
  reason: z.string().min(5, 'Reason must be at least 5 characters').max(500),
  notes: z.string().max(1000).optional(),
});

export const consultationSchema = z.object({
  symptoms: z.string().min(3, 'Enter symptoms').max(2000),
  diagnosis: z.string().min(3, 'Enter diagnosis').max(2000),
  notes: z.string().max(2000).optional(),
  treatmentPlan: z.string().max(2000).optional(),
  followUpDate: z.string().optional(),
  followUpNotes: z.string().max(500).optional(),
  vitals: z
    .object({
      bloodPressure: z.string().optional(),
      heartRate: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().positive().optional()),
      temperature: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().positive().optional()),
      weight: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().positive().optional()),
      height: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().positive().optional()),
      oxygenSaturation: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().min(0).max(100).optional()),
    })
    .optional(),
});

export const medicineSchema = z.object({
  name: z.string().min(1, 'Medicine name is required'),
  dosage: z.string().min(1, 'Dosage is required'),
  frequency: z.string().min(1, 'Frequency is required'),
  duration: z.string().min(1, 'Duration is required'),
  timing: z.enum(['BEFORE_MEAL', 'AFTER_MEAL', 'WITH_MEAL', 'ANY_TIME']),
  instructions: z.string().max(500).optional(),
});

export const prescriptionSchema = z.object({
  medicines: z.array(medicineSchema).min(1, 'Add at least one medicine'),
  notes: z.string().max(1000).optional(),
});

export const patientProfileSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.email().optional().or(z.literal('')),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  bloodGroup: z.string().optional(),
  address: z.string().max(500).optional(),
  emergencyContact: z.string().optional(),
  medicalHistory: z.string().max(2000).optional(),
});

export const doctorProfileSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.email().optional().or(z.literal('')),
  qualification: z.string().min(2).max(200),
  experience: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().min(0).max(60)),
  bio: z.string().max(1000).optional(),
  consultationFee: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().min(0)),
  isAvailable: z.boolean().optional(),
});

export const patientRegistrationSchema = z.object({
  name: z.string().min(2, 'Name required').max(100),
  mobile: mobileSchema,
  email: z.email().optional().or(z.literal('')),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  address: z.string().max(500).optional(),
});

export const createDoctorSchema = z.object({
  name: z.string().min(2).max(100),
  mobile: mobileSchema,
  email: z.email().optional().or(z.literal('')),
  clinicId: z.string().min(1, 'Select clinic'),
  specializationId: z.string().min(1, 'Select specialization'),
  qualification: z.string().min(2),
  experience: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().min(0).max(60)),
  consultationFee: z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().min(0)),
});

export const scheduleSchema = z.object({
  schedules: z.array(
    z.object({
      dayOfWeek: z.number().min(0).max(6),
      startTime: z.string().min(1),
      endTime: z.string().min(1),
      slotDuration: z.preprocess((v) => Number(v), z.number().min(5).max(120)),
      isActive: z.boolean(),
      breakStart: z.string().optional(),
      breakEnd: z.string().optional(),
    }),
  ),
});

export type OtpFormData = z.infer<typeof otpSchema>;
export type SendOtpFormData = z.infer<typeof sendOtpSchema>;
export type StaffActivationFormData = z.infer<typeof staffActivationSchema>;
export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type AppointmentBookingFormData = z.infer<typeof appointmentBookingSchema>;
export type ConsultationFormData = z.infer<typeof consultationSchema>;
export type PrescriptionFormData = z.infer<typeof prescriptionSchema>;
export type PatientProfileFormData = z.infer<typeof patientProfileSchema>;
export type DoctorProfileFormData = z.infer<typeof doctorProfileSchema>;
export type PatientRegistrationFormData = z.infer<typeof patientRegistrationSchema>;
export type CreateDoctorFormData = z.infer<typeof createDoctorSchema>;
