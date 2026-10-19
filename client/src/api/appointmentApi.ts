import { baseApi } from './baseApi';
import type { Appointment, PaginatedResponse, TimeSlot } from '@/types';

function normalizeAppointment(value: Record<string, any>): Appointment {
  const rawPatient = value.patient ?? value.patientId ?? {};
  const rawDoctor = value.doctor ?? value.doctorId ?? {};
  const patientUser = rawPatient.user ?? rawPatient;
  const doctorUser = rawDoctor.user ?? rawDoctor;
  const date = typeof value.date === 'string' ? value.date.slice(0, 10) : '';
  const startTime = value.startTime ?? value.slot?.startTime ?? '';
  const endTime = value.endTime ?? value.slot?.endTime ?? '';
  const timestamp = (time: string) => time.includes('T') ? time : `${date}T${time}:00`;

  return {
    ...value,
    id: value.id ?? value._id?.toString?.() ?? '',
    patient: {
      ...rawPatient,
      id: rawPatient.id ?? rawPatient._id?.toString?.() ?? '',
      user: {
        ...patientUser,
        id: patientUser.id ?? patientUser._id?.toString?.() ?? '',
        name: patientUser.name ?? patientUser.fullName ?? '',
        mobile: patientUser.mobile ?? patientUser.mobileNumber ?? '',
      },
    },
    doctor: {
      ...rawDoctor,
      id: rawDoctor.id ?? rawDoctor._id?.toString?.() ?? '',
      user: {
        ...doctorUser,
        id: doctorUser.id ?? doctorUser._id?.toString?.() ?? '',
        name: doctorUser.name ?? doctorUser.fullName ?? '',
        mobile: doctorUser.mobile ?? doctorUser.mobileNumber ?? '',
      },
    },
    slot: {
      ...value.slot,
      id: value.slot?.id ?? `${value._id ?? value.id}-slot`,
      date,
      startTime: timestamp(startTime),
      endTime: timestamp(endTime),
      isAvailable: false,
    },
  } as Appointment;
}

function normalizeAppointmentList(response: unknown): PaginatedResponse<Appointment> {
  const payload = (response as {
    data?: {
      data?: Array<Record<string, any>>;
      pagination?: { page?: number; limit?: number; total?: number; totalPages?: number };
    };
  })?.data;
  const pagination = payload?.pagination ?? {};
  const items = Array.isArray(payload?.data) ? payload.data : [];

  return {
    data: items.map(normalizeAppointment),
    total: pagination.total ?? items.length,
    page: pagination.page ?? 1,
    limit: pagination.limit ?? items.length,
    totalPages: pagination.totalPages ?? (items.length ? 1 : 0),
  };
}

export const appointmentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAppointments: builder.query<
      PaginatedResponse<Appointment>,
      { page?: number; limit?: number; status?: string; doctorId?: string; patientId?: string; date?: string }
    >({
      query: (params) => ({ url: '/appointments', params }),
      transformResponse: normalizeAppointmentList,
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
      transformResponse: (response: unknown): TimeSlot[] => {
        const result = (response as { data?: { date?: string; slots?: Array<{ startTime: string; endTime: string }> } })?.data;
        return (result?.slots ?? []).map((slot) => ({
          startTime: `${result?.date ?? ''}T${slot.startTime}:00`,
          endTime: `${result?.date ?? ''}T${slot.endTime}:00`,
          id: `${result?.date ?? ''}-${slot.startTime}`,
          date: result?.date ?? '',
          isAvailable: true,
        }));
      },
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
    startAppointment: builder.mutation<Appointment, string>({
      query: (id) => ({ url: `/appointments/${id}/start`, method: 'POST' }),
      invalidatesTags: ['Appointment'],
    }),
    completeAppointment: builder.mutation<Appointment, string>({
      query: (id) => ({ url: `/appointments/${id}/complete`, method: 'POST' }),
      invalidatesTags: ['Appointment'],
    }),
    rescheduleAppointment: builder.mutation<
      Appointment,
      { id: string; date: string; startTime: string; endTime: string; reason?: string }
    >({
      query: ({ id, ...body }) => ({ url: `/appointments/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Appointment', id }, 'Appointment'],
    }),
    cancelAppointment: builder.mutation<Appointment, { id: string; reason?: string }>({
      query: ({ id, ...body }) => ({ url: `/appointments/${id}/cancel`, method: 'POST', body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Appointment', id }, 'Appointment', 'Queue'],
    }),
    checkInAppointment: builder.mutation<Appointment, string>({
      query: (id) => ({ url: `/appointments/${id}/check-in`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => [{ type: 'Appointment', id }, 'Appointment', 'Queue'],
    }),
    getTodayAppointments: builder.query<Appointment[], void>({
      query: () => '/appointments/today',
      transformResponse: (response: unknown): Appointment[] => {
        const payload = (response as { data?: { data?: Array<Record<string, any>> } })?.data;
        const items = Array.isArray(payload?.data) ? payload.data : [];
        return items.map(normalizeAppointment);
      },
      providesTags: ['Appointment'],
    }),
    getQueueAppointments: builder.query<Appointment[], { clinicId?: string; doctorId?: string; date?: string }>({
      query: ({ clinicId, ...params }) => ({
        url: clinicId ? `/appointments/queue/${clinicId}` : '/appointments/queue',
        params,
      }),
      transformResponse: (response: unknown): Appointment[] => {
        const payload = (response as { data?: Array<Record<string, any>> | { data?: Array<Record<string, any>> } })?.data;
        const items = Array.isArray(payload) ? payload : payload?.data ?? [];
        return items.map(normalizeAppointment);
      },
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
  useStartAppointmentMutation,
  useCompleteAppointmentMutation,
  useRescheduleAppointmentMutation,
  useCancelAppointmentMutation,
  useCheckInAppointmentMutation,
  useGetTodayAppointmentsQuery,
  useGetQueueAppointmentsQuery,
} = appointmentApi;
