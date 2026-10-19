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
      transformResponse: (response: unknown) => (response as { data?: DashboardStats })?.data ?? {} as DashboardStats,
      providesTags: ['DashboardStats'],
    }),
    getAppointmentTrends: builder.query<AppointmentTrend[], { days?: number }>({
      query: (params) => ({ url: '/admin/dashboard/appointment-trends', params }),
      transformResponse: (response: unknown): AppointmentTrend[] => {
        const data = (response as { data?: AppointmentTrend[] })?.data;
        return Array.isArray(data) ? data : [];
      },
      providesTags: ['DashboardStats'],
    }),
    getDoctorActivity: builder.query<DoctorActivity[], void>({
      query: () => '/admin/dashboard/doctor-activity',
      transformResponse: (response: unknown): DoctorActivity[] => {
        const data = (response as { data?: DoctorActivity[] })?.data;
        return Array.isArray(data) ? data : [];
      },
      providesTags: ['DashboardStats'],
    }),
    getUsers: builder.query<PaginatedResponse<User>, { page?: number; limit?: number; search?: string; role?: string; isActive?: boolean }>({
      query: (params) => ({ url: '/admin/users', params }),
      transformResponse: (response: unknown): PaginatedResponse<User> => {
        const payload = (response as {
          data?: {
            data?: User[];
            pagination?: { page?: number; limit?: number; total?: number; totalPages?: number };
          };
        })?.data;
        const pagination = payload?.pagination ?? {};

        return {
          data: (Array.isArray(payload?.data) ? payload.data : []).map((user: Record<string, any>) => ({
            ...user,
            id: user.id ?? user._id?.toString?.() ?? '',
            name: user.name ?? user.fullName ?? '',
            mobile: user.mobile ?? user.mobileNumber ?? '',
          })) as User[],
          total: pagination.total ?? 0,
          page: pagination.page ?? 1,
          limit: pagination.limit ?? 20,
          totalPages: pagination.totalPages ?? 0,
        };
      },
      providesTags: ['User'],
    }),
    getUserById: builder.query<User, string>({
      query: (id) => `/admin/users/${id}`,
      transformResponse: (response: unknown) => (response as { data?: User })?.data as User,
      providesTags: (_r, _e, id) => [{ type: 'User', id }],
    }),
    toggleUserActive: builder.mutation<User, { id: string; isActive: boolean }>({
      query: ({ id, isActive }) => ({ url: `/admin/users/${id}/status`, method: 'PATCH', body: { isActive } }),
      transformResponse: (response: unknown) => (response as { data?: User })?.data as User,
      invalidatesTags: ['User'],
    }),
    createDoctor: builder.mutation<
      DoctorProfile,
      {
        fullName: string;
        mobileNumber: string;
        email?: string;
        specializationIds: string[];
        qualification: string;
        experienceYears: number;
        consultationFee: number;
        clinicId: string;
      }
    >({
      query: (body) => ({ url: '/doctors', method: 'POST', body }),
      invalidatesTags: ['Doctor', 'User'],
    }),
    updateDoctor: builder.mutation<DoctorProfile, {
      id: string;
      fullName?: string;
      email?: string;
      specializationIds?: string[];
      qualification?: string;
      experienceYears?: number;
      consultationFee?: number;
      clinicId?: string;
    }>({
      query: ({ id, ...body }) => ({ url: `/doctors/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Doctor', 'User'],
    }),
    removeDoctor: builder.mutation<void, string>({
      query: (id) => ({ url: `/doctors/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Doctor', 'User'],
    }),
    createReceptionist: builder.mutation<
      User,
      { fullName: string; mobileNumber: string; email?: string }
    >({
      query: (body) => ({ url: '/admin/receptionists', method: 'POST', body }),
      invalidatesTags: ['User'],
    }),
    updateReceptionist: builder.mutation<
      User,
      { id: string; fullName?: string; email?: string }
    >({
      query: ({ id, ...body }) => ({ url: `/admin/users/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['User'],
    }),
    removeReceptionist: builder.mutation<void, string>({
      query: (id) => ({ url: `/admin/users/${id}`, method: 'DELETE' }),
      invalidatesTags: ['User'],
    }),
    getClinics: builder.query<Clinic[], void>({
      query: () => '/clinics',
      transformResponse: (response: unknown): Clinic[] => {
        const items = (response as { data?: Array<Record<string, any>> })?.data;
        return (Array.isArray(items) ? items : []).map((clinic) => {
          const addr = typeof clinic.address === 'object' && clinic.address ? clinic.address : {};
          return {
            ...clinic,
            id: clinic.id ?? clinic._id?.toString?.() ?? '',
            addressLine1: addr.line1 ?? '',
            city: addr.city ?? '',
            state: addr.state ?? '',
            pincode: addr.pincode ?? '',
            address: typeof clinic.address === 'string'
              ? clinic.address
              : [addr.line1, addr.line2, addr.city, addr.state, addr.pincode].filter(Boolean).join(', '),
            phone: clinic.phone ?? '',
          } as Clinic;
        });
      },
      providesTags: ['Clinic'],
    }),
    createClinic: builder.mutation<Clinic, { name: string; address: string; city: string; state: string; pincode: string; phone?: string; email?: string }>({
      query: ({ address, city, state, pincode, ...body }) => ({
        url: '/clinics',
        method: 'POST',
        body: { ...body, address: { line1: address, city, state, pincode } },
      }),
      invalidatesTags: ['Clinic'],
    }),
    updateClinic: builder.mutation<
      Clinic,
      {
        id: string;
        name?: string;
        phone?: string;
        email?: string;
        address?: { line1: string; city: string; state: string; pincode: string; line2?: string };
        isActive?: boolean;
      }
    >({
      query: ({ id, ...body }) => ({ url: `/clinics/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Clinic'],
    }),
    removeClinic: builder.mutation<void, string>({
      query: (id) => ({ url: `/clinics/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Clinic'],
    }),
    getFeedback: builder.query<PaginatedResponse<Feedback>, { page?: number; limit?: number; doctorId?: string }>({
      query: (params) => ({ url: '/feedback', params }),
      transformResponse: (response: unknown): PaginatedResponse<Feedback> => {
        const payload = (response as { data?: { data?: Array<Record<string, any>>; pagination?: PaginatedResponse<Feedback> } })?.data;
        const items = payload?.data ?? [];
        const pagination = payload?.pagination;
        return {
          data: items.map((item) => {
            const patient = item.patient ?? item.patientId ?? {};
            const doctor = item.doctor ?? item.doctorId ?? {};
            return {
              ...item,
              id: item.id ?? item._id?.toString?.() ?? '',
              patient: { ...patient, user: { name: patient.user?.name ?? patient.name ?? patient.fullName ?? '' } },
              doctor: { ...doctor, user: { name: doctor.user?.name ?? doctor.name ?? doctor.fullName ?? '' } },
              createdAt: item.createdAt ?? item.updatedAt ?? '',
            } as Feedback;
          }),
          total: pagination?.total ?? items.length,
          page: pagination?.page ?? 1,
          limit: pagination?.limit ?? items.length,
          totalPages: pagination?.totalPages ?? (items.length ? 1 : 0),
        };
      },
      providesTags: ['Feedback'],
    }),
    getAuditLogs: builder.query<PaginatedResponse<AuditLog>, { page?: number; limit?: number; userId?: string; entity?: string }>({
      query: (params) => ({ url: '/admin/audit-logs', params }),
      transformResponse: (response: unknown): PaginatedResponse<AuditLog> => {
        const payload = (response as { data?: { data?: Array<Record<string, any>>; pagination?: PaginatedResponse<AuditLog> } })?.data;
        const items = payload?.data ?? [];
        const pagination = payload?.pagination;
        return {
          data: items.map((item) => {
            const actor = item.user ?? item.actorId ?? {};
            return {
              ...item,
              id: item.id ?? item._id?.toString?.() ?? '',
              user: { name: actor.name ?? actor.fullName ?? 'System' },
              entity: item.entity ?? item.entityType ?? '',
              createdAt: item.createdAt ?? '',
            } as AuditLog;
          }),
          total: pagination?.total ?? items.length,
          page: pagination?.page ?? 1,
          limit: pagination?.limit ?? items.length,
          totalPages: pagination?.totalPages ?? (items.length ? 1 : 0),
        };
      },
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
  useUpdateDoctorMutation,
  useRemoveDoctorMutation,
  useCreateReceptionistMutation,
  useUpdateReceptionistMutation,
  useRemoveReceptionistMutation,
  useGetClinicsQuery,
  useCreateClinicMutation,
  useUpdateClinicMutation,
  useRemoveClinicMutation,
  useGetFeedbackQuery,
  useGetAuditLogsQuery,
  useSendAdminNotificationMutation,
} = adminApi;
