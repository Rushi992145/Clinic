import { baseApi } from './baseApi';
import type { ApiEnvelope, DoctorProfile, PaginatedResponse, Schedule, Specialization } from '@/types';

export const doctorApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDoctors: builder.query<
      PaginatedResponse<DoctorProfile>,
      { page?: number; limit?: number; search?: string; specializationId?: string; isAvailable?: boolean }
    >({
      query: (params) => ({ url: '/doctors', params }),
      providesTags: ['Doctor'],
    }),
    getDoctorById: builder.query<DoctorProfile, string>({
      query: (id) => `/doctors/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Doctor', id }],
    }),
    getMyDoctorProfile: builder.query<DoctorProfile, void>({
      query: () => '/doctors/me',
      providesTags: ['Doctor'],
    }),
    updateDoctorProfile: builder.mutation<DoctorProfile, Partial<DoctorProfile>>({
      query: (body) => ({ url: '/doctors/me', method: 'PATCH', body }),
      invalidatesTags: ['Doctor'],
    }),
    getSpecializations: builder.query<ApiEnvelope<Specialization[]>, void>({
      query: () => '/specializations',
      providesTags: ['Specialization'],
    }),
    createSpecialization: builder.mutation<Specialization, { name: string; description?: string }>({
      query: (body) => ({ url: '/specializations', method: 'POST', body }),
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
    getDoctorSchedule: builder.query<Schedule[], string>({
      query: (doctorId) => `/doctors/${doctorId}/schedule`,
      providesTags: ['Schedule'],
    }),
    getMySchedule: builder.query<Schedule[], void>({
      query: () => '/doctors/me/schedule',
      providesTags: ['Schedule'],
    }),
    upsertSchedule: builder.mutation<Schedule[], Schedule[]>({
      query: (body) => ({ url: '/doctors/me/schedule', method: 'PUT', body }),
      invalidatesTags: ['Schedule'],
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
