import { baseApi } from './baseApi';
import type { Consultation, Prescription } from '@/types';

export const consultationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    startConsultation: builder.mutation<Consultation, { appointmentId: string }>({
      query: (body) => ({ url: '/consultations/start', method: 'POST', body }),
      invalidatesTags: ['Consultation', 'Appointment'],
    }),
    updateConsultation: builder.mutation<
      Consultation,
      {
        id: string;
        symptoms?: string;
        diagnosis?: string;
        notes?: string;
        treatmentPlan?: string;
        vitals?: Record<string, unknown>;
        followUpDate?: string;
        followUpNotes?: string;
      }
    >({
      query: ({ id, ...body }) => ({ url: `/consultations/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Consultation', id }, 'Consultation'],
    }),
    completeConsultation: builder.mutation<Consultation, { id: string }>({
      query: ({ id }) => ({ url: `/consultations/${id}/complete`, method: 'POST' }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Consultation', id }, 'Consultation', 'Appointment'],
    }),
    getConsultationById: builder.query<Consultation, string>({
      query: (id) => `/consultations/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Consultation', id }],
    }),
    getConsultationByAppointment: builder.query<Consultation, string>({
      query: (appointmentId) => `/consultations/appointment/${appointmentId}`,
      providesTags: ['Consultation'],
    }),
    getPatientConsultations: builder.query<Consultation[], string>({
      query: (patientId) => `/consultations/patient/${patientId}`,
      providesTags: ['Consultation'],
    }),
    createPrescription: builder.mutation<
      Prescription,
      {
        consultationId: string;
        medicines: Array<{
          name: string;
          dosage: string;
          frequency: string;
          duration: string;
          timing: string;
          instructions?: string;
        }>;
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/prescriptions', method: 'POST', body }),
      invalidatesTags: ['Prescription'],
    }),
    getPrescriptions: builder.query<Prescription[], { patientId?: string; consultationId?: string }>({
      query: (params) => ({ url: '/prescriptions', params }),
      providesTags: ['Prescription'],
    }),
    getPrescriptionById: builder.query<Prescription, string>({
      query: (id) => `/prescriptions/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Prescription', id }],
    }),
  }),
});

export const {
  useStartConsultationMutation,
  useUpdateConsultationMutation,
  useCompleteConsultationMutation,
  useGetConsultationByIdQuery,
  useGetConsultationByAppointmentQuery,
  useGetPatientConsultationsQuery,
  useCreatePrescriptionMutation,
  useGetPrescriptionsQuery,
  useGetPrescriptionByIdQuery,
} = consultationApi;
