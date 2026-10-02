import { baseApi } from './baseApi';
import type {
  User,
  DoctorProfile,
  PatientProfile,
  PaginatedResponse,
  DashboardStats,
  AppointmentTrend,
  DoctorActivity,
  Clinic,
  Feedback,
  AuditLog,
} from '@/types';

export const adminApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDashboardStats: builder.query<DashboardStats, void>({
      query: () => '/admin/dashboard/stats',
      providesTags: ['DashboardStats'],
    }),
    getAppointmentTrends: builder.query<AppointmentTrend[], { days?: number }>({
      query: (params) => ({ url: '/admin/dashboard/appointment-trends', params }),
      providesTags: ['DashboardStats'],
    }),
    getDoctorActivity: builder.query<DoctorActivity[], void>({
      query: () => '/admin/dashboard/doctor-activity',
      providesTags: ['DashboardStats'],
    }),
    getUsers: builder.query<PaginatedResponse<User>, { page?: number; limit?: number; search?: string; role?: string; isActive?: boolean }>({
      query: (params) => ({ url: '/admin/users', params }),
      providesTags: ['User'],
    }),
    getUserById: builder.query<User, string>({
      query: (id) => `/admin/users/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'User', id }],
    }),
    toggleUserActive: builder.mutation<User, string>({
      query: (id) => ({ url: `/admin/users/${id}/toggle-active`, method: 'PATCH' }),
      invalidatesTags: ['User'],
    }),
    createDoctor: builder.mutation<
      DoctorProfile,
      { name: string; mobile: string; email?: string; specializationId: string; qualification: string; experience: number; consultationFee: number }
    >({
      query: (body) => ({ url: '/admin/doctors', method: 'POST', body }),
      invalidatesTags: ['Doctor', 'User'],
    }),
    createReceptionist: builder.mutation<
      User,
      { name: string; mobile: string; email?: string; clinicId?: string }
    >({
      query: (body) => ({ url: '/admin/receptionists', method: 'POST', body }),
      invalidatesTags: ['User'],
    }),
    getClinics: builder.query<Clinic[], void>({
      query: () => '/clinics',
      providesTags: ['Clinic'],
    }),
    createClinic: builder.mutation<Clinic, Partial<Clinic>>({
      query: (body) => ({ url: '/clinics', method: 'POST', body }),
      invalidatesTags: ['Clinic'],
    }),
    updateClinic: builder.mutation<Clinic, Partial<Clinic> & { id: string }>({
      query: ({ id, ...body }) => ({ url: `/clinics/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Clinic'],
    }),
    getFeedback: builder.query<PaginatedResponse<Feedback>, { page?: number; limit?: number; doctorId?: string }>({
      query: (params) => ({ url: '/feedback', params }),
      providesTags: ['Feedback'],
    }),
    getAuditLogs: builder.query<PaginatedResponse<AuditLog>, { page?: number; limit?: number; userId?: string; entity?: string }>({
      query: (params) => ({ url: '/admin/audit-logs', params }),
      providesTags: ['AuditLog'],
    }),
    sendAdminNotification: builder.mutation<void, { title: string; message: string; targetRole?: string; userId?: string }>({
      query: (body) => ({ url: '/admin/notifications/send', method: 'POST', body }),
    }),
  }),
});

export const {
  useGetDashboardStatsQuery,
  useGetAppointmentTrendsQuery,
  useGetDoctorActivityQuery,
  useGetUsersQuery,
  useGetUserByIdQuery,
  useToggleUserActiveMutation,
  useCreateDoctorMutation,
  useCreateReceptionistMutation,
  useGetClinicsQuery,
  useCreateClinicMutation,
  useUpdateClinicMutation,
  useGetFeedbackQuery,
  useGetAuditLogsQuery,
  useSendAdminNotificationMutation,
} = adminApi;
