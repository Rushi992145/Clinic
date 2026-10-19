import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import PublicLayout from '@/layouts/PublicLayout';
import AppLayout from '@/layouts/AppLayout';
import { Skeleton } from '@/components/ui/skeleton';

// Auth
const LoginPage = lazy(() => import('@/features/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/features/auth/RegisterPage'));
const StaffActivationPage = lazy(() => import('@/features/auth/StaffActivationPage'));

// Public
const HomePage = lazy(() => import('@/pages/public/HomePage'));
const AboutPage = lazy(() => import('@/pages/public/AboutPage'));
const DoctorsPage = lazy(() => import('@/pages/public/DoctorsPage'));
const ServicesPage = lazy(() => import('@/pages/public/ServicesPage'));
const ContactPage = lazy(() => import('@/pages/public/ContactPage'));

// Patient
const PatientDashboard = lazy(() => import('@/pages/patient/Dashboard'));
const PatientDoctors = lazy(() => import('@/pages/patient/Doctors'));
const PatientAppointments = lazy(() => import('@/pages/patient/Appointments'));
const PatientPrescriptions = lazy(() => import('@/pages/patient/Prescriptions'));
const PatientRecords = lazy(() => import('@/pages/patient/Records'));
const PatientReports = lazy(() => import('@/pages/patient/Reports'));
const PatientProfile = lazy(() => import('@/pages/patient/Profile'));
const PatientNotifications = lazy(() => import('@/pages/shared/Notifications'));

// Doctor
const DoctorDashboard = lazy(() => import('@/pages/doctor/Dashboard'));
const DoctorCalendar = lazy(() => import('@/pages/doctor/CalendarPage'));
const DoctorAppointments = lazy(() => import('@/pages/doctor/Appointments'));
const DoctorPatients = lazy(() => import('@/pages/doctor/Patients'));
const DoctorConsultations = lazy(() => import('@/pages/doctor/Consultations'));
const DoctorPrescriptions = lazy(() => import('@/pages/doctor/Prescriptions'));
const DoctorSchedule = lazy(() => import('@/pages/doctor/Schedule'));
const DoctorProfile = lazy(() => import('@/pages/doctor/Profile'));
const DoctorNotifications = lazy(() => import('@/pages/shared/Notifications'));

// Receptionist
const ReceptionistDashboard = lazy(() => import('@/pages/receptionist/Dashboard'));
const ReceptionistPatients = lazy(() => import('@/pages/receptionist/Patients'));
const ReceptionistAppointments = lazy(() => import('@/pages/receptionist/Appointments'));
const ReceptionistQueue = lazy(() => import('@/pages/receptionist/Queue'));
const ReceptionistDoctors = lazy(() => import('@/pages/receptionist/Doctors'));
const ReceptionistNotifications = lazy(() => import('@/pages/shared/Notifications'));

// Admin
const AdminDashboard = lazy(() => import('@/pages/admin/Dashboard'));
const AdminUsers = lazy(() => import('@/pages/admin/Users'));
const AdminDoctors = lazy(() => import('@/pages/admin/Doctors'));
const AdminReceptionists = lazy(() => import('@/pages/admin/Receptionists'));
const AdminPatients = lazy(() => import('@/pages/admin/Patients'));
const AdminSpecializations = lazy(() => import('@/pages/admin/Specializations'));
const AdminClinics = lazy(() => import('@/pages/admin/Clinics'));
const AdminAppointments = lazy(() => import('@/pages/admin/Appointments'));
const AdminFeedback = lazy(() => import('@/pages/admin/Feedback'));
const AdminAuditLogs = lazy(() => import('@/pages/admin/AuditLogs'));
const AdminNotifications = lazy(() => import('@/pages/shared/Notifications'));
const AdminSettings = lazy(() => import('@/pages/admin/Settings'));

const NotFoundPage = lazy(() => import('@/pages/public/NotFoundPage'));

function PageLoader() {
  return (
    <div className="p-6 space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-72" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
      </div>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/doctors" element={<DoctorsPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>

        {/* Auth */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/activate-staff" element={<StaffActivationPage />} />

        {/* App */}
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          {/* Patient */}
          <Route path="patient">
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<ProtectedRoute allowedRoles={['PATIENT']}><PatientDashboard /></ProtectedRoute>} />
            <Route path="doctors" element={<ProtectedRoute allowedRoles={['PATIENT']}><PatientDoctors /></ProtectedRoute>} />
            <Route path="appointments" element={<ProtectedRoute allowedRoles={['PATIENT']}><PatientAppointments /></ProtectedRoute>} />
            <Route path="prescriptions" element={<ProtectedRoute allowedRoles={['PATIENT']}><PatientPrescriptions /></ProtectedRoute>} />
            <Route path="records" element={<ProtectedRoute allowedRoles={['PATIENT']}><PatientRecords /></ProtectedRoute>} />
            <Route path="reports" element={<ProtectedRoute allowedRoles={['PATIENT']}><PatientReports /></ProtectedRoute>} />
            <Route path="notifications" element={<ProtectedRoute allowedRoles={['PATIENT']}><PatientNotifications /></ProtectedRoute>} />
            <Route path="profile" element={<ProtectedRoute allowedRoles={['PATIENT']}><PatientProfile /></ProtectedRoute>} />
          </Route>

          {/* Doctor */}
          <Route path="doctor">
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorDashboard /></ProtectedRoute>} />
            <Route path="calendar" element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorCalendar /></ProtectedRoute>} />
            <Route path="appointments" element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorAppointments /></ProtectedRoute>} />
            <Route path="patients" element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorPatients /></ProtectedRoute>} />
            <Route path="consultations" element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorConsultations /></ProtectedRoute>} />
            <Route path="prescriptions" element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorPrescriptions /></ProtectedRoute>} />
            <Route path="schedule" element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorSchedule /></ProtectedRoute>} />
            <Route path="notifications" element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorNotifications /></ProtectedRoute>} />
            <Route path="profile" element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorProfile /></ProtectedRoute>} />
          </Route>

          {/* Receptionist */}
          <Route path="receptionist">
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<ProtectedRoute allowedRoles={['RECEPTIONIST']}><ReceptionistDashboard /></ProtectedRoute>} />
            <Route path="patients" element={<ProtectedRoute allowedRoles={['RECEPTIONIST']}><ReceptionistPatients /></ProtectedRoute>} />
            <Route path="appointments" element={<ProtectedRoute allowedRoles={['RECEPTIONIST']}><ReceptionistAppointments /></ProtectedRoute>} />
            <Route path="queue" element={<ProtectedRoute allowedRoles={['RECEPTIONIST']}><ReceptionistQueue /></ProtectedRoute>} />
            <Route path="doctors" element={<ProtectedRoute allowedRoles={['RECEPTIONIST']}><ReceptionistDoctors /></ProtectedRoute>} />
            <Route path="notifications" element={<ProtectedRoute allowedRoles={['RECEPTIONIST']}><ReceptionistNotifications /></ProtectedRoute>} />
          </Route>

          {/* Admin */}
          <Route path="admin">
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="users" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminUsers /></ProtectedRoute>} />
            <Route path="doctors" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDoctors /></ProtectedRoute>} />
            <Route path="receptionists" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminReceptionists /></ProtectedRoute>} />
            <Route path="patients" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminPatients /></ProtectedRoute>} />
            <Route path="specializations" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminSpecializations /></ProtectedRoute>} />
            <Route path="clinics" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminClinics /></ProtectedRoute>} />
            <Route path="appointments" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminAppointments /></ProtectedRoute>} />
            <Route path="feedback" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminFeedback /></ProtectedRoute>} />
            <Route path="audit-logs" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminAuditLogs /></ProtectedRoute>} />
            <Route path="notifications" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminNotifications /></ProtectedRoute>} />
            <Route path="settings" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminSettings /></ProtectedRoute>} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
