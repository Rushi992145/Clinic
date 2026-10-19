import { baseApi } from './baseApi';
import type { ApiEnvelope, DoctorProfile, DoctorScheduleConfig, PaginatedResponse, Schedule, Specialization } from '@/types';
import { resolveRefId } from '@/utils';

function mapDoctorProfile(doctor: Record<string, any>): DoctorProfile {
  const rawUser = doctor.user ?? doctor.userId;
  const rawSpecialization = doctor.specialization ?? doctor.specializationIds?.[0];
  const specialization = rawSpecialization && typeof rawSpecialization === 'object'
    ? {
        ...rawSpecialization,
        id: rawSpecialization.id ?? rawSpecialization._id?.toString?.() ?? '',
      }
    : undefined;
  const user = rawUser && typeof rawUser === 'object'
    ? {
        ...rawUser,
        id: rawUser.id ?? rawUser._id?.toString?.() ?? '',
        name: rawUser.name ?? rawUser.fullName ?? '',
        mobile: rawUser.mobile ?? rawUser.mobileNumber ?? '',
        avatar: rawUser.avatar ?? rawUser.profileImage,
      }
    : undefined;

  const userId = resolveRefId(doctor.userId) ?? user?.id;

  return {
    ...doctor,
    id: doctor.id ?? doctor._id?.toString?.() ?? '',
    userId,
    user: user ? { ...user, id: user.id || userId || '' } : user,
    specialization,
    experience: doctor.experience ?? doctor.experienceYears ?? 0,
    clinicId: resolveRefId(doctor.clinicId),
  } as DoctorProfile;
}

export const doctorApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDoctors: builder.query<
      PaginatedResponse<DoctorProfile>,
      { page?: number; limit?: number; search?: string; specializationId?: string; isAvailable?: boolean }
    >({
      query: ({ specializationId, ...params }) => ({
        url: '/doctors',
        params: { ...params, specialization: specializationId },
      }),
      transformResponse: (response: unknown): PaginatedResponse<DoctorProfile> => {
        const envelope = response as {
          data?: {
            data?: Array<Record<string, any>>;
            pagination?: { page?: number; limit?: number; total?: number; totalPages?: number };
          };
        };
        const payload = envelope?.data ?? {};
        const doctors = Array.isArray(payload.data) ? payload.data : [];
        const pagination = payload.pagination ?? {};

        return {
          data: doctors.map((doctor) => mapDoctorProfile(doctor)),
          total: pagination.total ?? 0,
          page: pagination.page ?? 1,
          limit: pagination.limit ?? 20,
          totalPages: pagination.totalPages ?? 0,
        };
      },
      providesTags: ['Doctor'],
    }),
    getDoctorById: builder.query<DoctorProfile, string>({
      query: (id) => `/doctors/${id}`,
      transformResponse: (response: unknown): DoctorProfile => {
        const profile = (response as { data?: Record<string, any> })?.data ?? {};
        return mapDoctorProfile(profile);
      },
      providesTags: (_r, _e, id) => [{ type: 'Doctor', id }],
    }),
    getMyDoctorProfile: builder.query<DoctorProfile, void>({
      query: () => '/doctors/me',
      transformResponse: (response: unknown): DoctorProfile => {
        const profile = (response as { data?: Record<string, any> })?.data ?? {};
        return mapDoctorProfile(profile);
      },
      providesTags: ['Doctor'],
    }),
    updateDoctorProfile: builder.mutation<DoctorProfile, {
      name: string;
      email?: string;
      qualification: string;
      experience: number;
      bio?: string;
      consultationFee: number;
      isAvailable?: boolean;
    }>({
      query: ({ name, experience, ...body }) => ({
        url: '/doctors/me',
        method: 'PATCH',
        body: { ...body, fullName: name, experienceYears: experience },
      }),
      transformResponse: (response: unknown): DoctorProfile => {
        const profile = (response as { data?: Record<string, any> })?.data ?? {};
        return {
          ...profile,
          id: profile.id ?? profile._id?.toString?.() ?? '',
          experience: profile.experience ?? profile.experienceYears ?? 0,
        } as DoctorProfile;
      },
      invalidatesTags: ['Doctor'],
    }),
    getSpecializations: builder.query<Specialization[], void>({
      query: () => '/specializations',
      transformResponse: (response: ApiEnvelope<Specialization[]> | Specialization[] | { data?: Specialization[] } | null | undefined) => {
        const items = Array.isArray(response)
          ? response
          : Array.isArray(response?.data)
            ? response.data
            : [];

        return items
          .map((item: any) => ({
            ...item,
            id: item.id ?? item._id?.toString?.() ?? '',
          }))
          .filter((item: any) => item.id);
      },
      providesTags: ['Specialization'],
    }),
    createSpecialization: builder.mutation<Specialization, { code?: string; name: string; description?: string }>({
      query: (body) => ({
        url: '/specializations',
        method: 'POST',
        body: {
          code: (body.code ?? body.name).trim().toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 20),
          name: body.name,
          description: body.description,
        },
      }),
      invalidatesTags: ['Specialization'],
    }),
    updateSpecialization: builder.mutation<Specialization, { id: string; name: string; description?: string; isActive: boolean }>({
      query: ({ id, ...body }) => ({ url: `/specializations/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Specialization'],
    }),
    deleteSpecialization: builder.mutation<void, string>({
      query: (id) => ({ url: `/specializations/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Specialization'],
    }),
    getDoctorSchedule: builder.query<DoctorScheduleConfig | null, string>({
      query: (doctorId) => `/doctors/${doctorId}/schedule`,
      transformResponse: (response: unknown): DoctorScheduleConfig | null => {
        const schedule = (response as { data?: Record<string, any> | null })?.data;
        if (!schedule) return null;
        return {
          ...schedule,
          id: schedule.id ?? schedule._id?.toString?.() ?? '',
          weeklySchedule: schedule.weeklySchedule ?? [],
        } as DoctorScheduleConfig;
      },
      providesTags: ['Schedule'],
    }),
    getMySchedule: builder.query<DoctorScheduleConfig | null, void>({
      query: () => '/doctors/me/schedule',
      transformResponse: (response: unknown): DoctorScheduleConfig | null => {
        const schedule = (response as { data?: Record<string, any> | null })?.data;
        if (!schedule) return null;
        return {
          ...schedule,
          id: schedule.id ?? schedule._id?.toString?.() ?? '',
          weeklySchedule: schedule.weeklySchedule ?? [],
        } as DoctorScheduleConfig;
      },
      providesTags: ['Schedule'],
    }),
    upsertSchedule: builder.mutation<DoctorScheduleConfig, Omit<DoctorScheduleConfig, 'id'>>({
      query: (body) => ({ url: '/doctors/me/schedule', method: 'PATCH', body }),
      transformResponse: (response: unknown): DoctorScheduleConfig => {
        const schedule = (response as { data?: Record<string, any> })?.data ?? {};
        return {
          ...schedule,
          id: schedule.id ?? schedule._id?.toString?.() ?? '',
          weeklySchedule: schedule.weeklySchedule ?? [],
        } as DoctorScheduleConfig;
      },
      invalidatesTags: ['Schedule', 'Appointment'],
    }),
  }),
});

export const {
  useGetDoctorsQuery,
  useGetDoctorByIdQuery,
  useGetMyDoctorProfileQuery,
  useUpdateDoctorProfileMutation,
  useGetSpecializationsQuery,
  useCreateSpecializationMutation,
  useUpdateSpecializationMutation,
  useDeleteSpecializationMutation,
  useGetDoctorScheduleQuery,
  useGetMyScheduleQuery,
  useUpsertScheduleMutation,
} = doctorApi;
