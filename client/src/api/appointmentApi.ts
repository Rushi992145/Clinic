import { baseApi } from './baseApi';
import type { Appointment, PaginatedResponse, TimeSlot } from '@/types';

export const appointmentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAppointments: builder.query<
      PaginatedResponse<Appointment>,
      { page?: number; limit?: number; status?: string; doctorId?: string; patientId?: string; date?: string }
    >({
      query: (params) => ({ url: '/appointments', params }),
      providesTags: ['Appointment'],
    }),
    getAppointmentById: builder.query<Appointment, string>({
      query: (id) => `/appointments/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Appointment', id }],
    }),
    getAvailableSlots: builder.query<TimeSlot[], { doctorId: string; date: string; clinicId?: string }>({
      query: ({ doctorId, date, clinicId }) => ({
        url: '/appointments/available-slots',
        params: { doctorId, date, clinicId },
      }),
      providesTags: ['Appointment'],
    }),
    bookAppointment: builder.mutation<
      Appointment,
      { patientId: string; doctorId: string; clinicId: string; date: string; startTime: string; endTime: string; reason?: string; notes?: string }
    >({
      query: (body) => ({ url: '/appointments', method: 'POST', body }),
      invalidatesTags: ['Appointment', 'Queue'],
    }),
    updateAppointmentStatus: builder.mutation<
      Appointment,
      { id: string; status: string; notes?: string }
    >({
      query: ({ id, ...body }) => ({ url: `/appointments/${id}/status`, method: 'PATCH', body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Appointment', id }, 'Appointment', 'Queue'],
    }),
    rescheduleAppointment: builder.mutation<
      Appointment,
      { id: string; date: string; startTime: string; endTime: string; reason?: string }
    >({
      query: ({ id, ...body }) => ({ url: `/appointments/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Appointment', id }, 'Appointment'],
    }),
    cancelAppointment: builder.mutation<Appointment, { id: string; reason?: string }>({
      query: ({ id, ...body }) => ({ url: `/appointments/${id}/cancel`, method: 'PATCH', body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Appointment', id }, 'Appointment', 'Queue'],
    }),
    checkInAppointment: builder.mutation<Appointment, string>({
      query: (id) => ({ url: `/appointments/${id}/check-in`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => [{ type: 'Appointment', id }, 'Appointment', 'Queue'],
    }),
    getTodayAppointments: builder.query<Appointment[], void>({
      query: () => '/appointments/today',
      providesTags: ['Appointment'],
    }),
    getQueueAppointments: builder.query<Appointment[], { clinicId: string; doctorId?: string; date?: string }>({
      query: ({ clinicId, ...params }) => ({
        url: `/appointments/queue/${clinicId}`,
        params,
      }),
      providesTags: ['Queue'],
    }),
  }),
});

export const {
  useGetAppointmentsQuery,
  useGetAppointmentByIdQuery,
  useGetAvailableSlotsQuery,
  useBookAppointmentMutation,
  useUpdateAppointmentStatusMutation,
  useRescheduleAppointmentMutation,
  useCancelAppointmentMutation,
  useCheckInAppointmentMutation,
  useGetTodayAppointmentsQuery,
  useGetQueueAppointmentsQuery,
} = appointmentApi;
