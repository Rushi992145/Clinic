export type Role = 'PATIENT' | 'DOCTOR' | 'RECEPTIONIST' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email?: string;
  mobile: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  avatar?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface AuthResponseData {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export type AuthResponse = ApiEnvelope<AuthResponseData>;

export interface OtpSendResponseData {
  message: string;
  devOtp?: string;
  expiresIn?: number;
  expiresInMinutes?: number;
  resendAvailableInSeconds?: number;
}

export type OtpSendResponse = ApiEnvelope<OtpSendResponseData>;

export interface ApiError {
  message: string | string[];
  statusCode: number;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Specialization {
  id: string;
  code?: string;
  name: string;
  description?: string;
  isActive: boolean;
}

export interface DoctorProfile {
  id: string;
  /** Auth user id — use for appointments and schedules */
  userId?: string;
  user: User;
  specialization: Specialization;
  qualification: string;
  experience: number;
  bio?: string;
  consultationFee: number;
  availableFrom?: string;
  availableTo?: string;
  isAvailable: boolean;
  rating?: number;
  totalReviews?: number;
  clinicId?: string;
}

export interface PatientProfile {
  id: string;
  user: User;
  dateOfBirth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  bloodGroup?: string;
  address?: string;
  emergencyContact?: string;
  allergies?: string[];
  medicalHistory?: string;
}

export type AppointmentStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'WAITING'
  | 'IN_CONSULTATION'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export interface TimeSlot {
  id: string;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
  date: string;
}

export interface Appointment {
  id: string;
  patient: PatientProfile;
  doctor: DoctorProfile;
  slot: TimeSlot;
  status: AppointmentStatus;
  reason: string;
  notes?: string;
  followUpDate?: string;
  createdAt: string;
  updatedAt: string;
  queueNumber?: number;
  consultationId?: string;
}

export interface Vitals {
  bloodPressure?: string;
  heartRate?: number;
  temperature?: number;
  weight?: number;
  height?: number;
  oxygenSaturation?: number;
}

export interface Consultation {
  id: string;
  appointment: Appointment;
  symptoms: string;
  diagnosis: string;
  notes?: string;
  treatmentPlan?: string;
  vitals?: Vitals;
  followUpDate?: string;
  followUpNotes?: string;
  startedAt: string;
  completedAt?: string;
  status: 'IN_PROGRESS' | 'COMPLETED';
}

export interface Medicine {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  timing: 'BEFORE_MEAL' | 'AFTER_MEAL' | 'WITH_MEAL' | 'ANY_TIME';
  instructions?: string;
}

export interface Prescription {
  id: string;
  consultation: Consultation;
  patient: PatientProfile;
  doctor: DoctorProfile;
  medicines: Medicine[];
  notes?: string;
  issuedAt: string;
}

export interface MedicalReport {
  id: string;
  patient: PatientProfile;
  doctor?: DoctorProfile;
  consultation?: Consultation;
  title: string;
  description?: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
}

export interface MedicalRecord {
  id: string;
  doctor?: { name: string };
  summary?: string;
  diagnosis?: string;
  visitDate?: string;
  createdAt?: string;
  consultation?: {
    symptoms?: string[];
    diagnosis?: string;
    treatmentPlan?: string;
    followUpDate?: string;
  };
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'APPOINTMENT' | 'CONSULTATION' | 'PRESCRIPTION' | 'SYSTEM' | 'QUEUE';
  isRead: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface Schedule {
  id: string;
  doctor: DoctorProfile;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDuration: number;
  isActive: boolean;
  breakStart?: string;
  breakEnd?: string;
}

export interface DoctorScheduleConfig {
  id: string;
  weeklySchedule: Array<{
    day: string;
    startTime: string;
    endTime: string;
    isWorking: boolean;
    breaks: Array<{ startTime: string; endTime: string }>;
  }>;
  slotDurationMinutes: number;
  timezone: string;
  isActive: boolean;
}

export interface Clinic {
  id: string;
  name: string;
  address: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  pincode?: string;
  phone: string;
  email?: string;
  isActive: boolean;
}

export interface QueueEntry {
  id: string;
  appointment: Appointment;
  queueNumber: number;
  status: AppointmentStatus;
  estimatedWaitTime?: number;
  checkedInAt?: string;
}

export interface Feedback {
  id: string;
  patient: PatientProfile;
  doctor: DoctorProfile;
  appointment: Appointment;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  user: User;
  action: string;
  entity: string;
  entityId: string;
  changes?: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
}

export interface DashboardStats {
  totalPatients: number;
  totalDoctors: number;
  totalUsers: number;
  todayAppointments: number;
  pendingAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  monthlyRevenue?: number;
}

export interface AppointmentTrend {
  date: string;
  count: number;
  completed: number;
  cancelled: number;
}

export interface DoctorActivity {
  doctor: DoctorProfile;
  appointmentsToday: number;
  completedToday: number;
  avgConsultationTime?: number;
}
