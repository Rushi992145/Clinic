import { baseApi } from './baseApi';
import type { Consultation, Prescription } from '@/types';

export const consultationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    startConsultation: builder.mutation<Consultation, { appointmentId: string }>({
      query: (body) => ({ url: '/consultations/start', method: 'POST', body }),
      transformResponse: (response: unknown): Consultation => {
        const consultation = (response as { data?: Record<string, any> })?.data ?? {};
        return { ...consultation, id: consultation.id ?? consultation._id?.toString?.() ?? '' } as Consultation;
      },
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
      query: ({ id, symptoms, notes, vitals, ...body }) => {
        const { oxygenSaturation, ...otherVitals } = vitals ?? {};
        return {
          url: `/consultations/${id}`,
          method: 'PATCH',
          body: {
            ...body,
            symptoms: symptoms ? symptoms.split(/[\n,;]+/).map((item) => item.trim()).filter(Boolean) : undefined,
            doctorNotes: notes,
            vitals: vitals ? { ...otherVitals, ...(oxygenSaturation !== undefined ? { spo2: oxygenSaturation } : {}) } : undefined,
          },
        };
      },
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
      query: ({ medicines, notes, ...body }) => ({
        url: '/prescriptions',
        method: 'POST',
        body: {
          ...body,
          medicines: medicines.map(({ name, ...medicine }) => ({ medicineName: name, ...medicine })),
          instructions: notes,
        },
      }),
      invalidatesTags: ['Prescription'],
    }),
    getPrescriptions: builder.query<Prescription[], { page?: number; limit?: number }>({
      query: (params) => ({ url: '/prescriptions', params }),
      transformResponse: (response: unknown): Prescription[] => {
        const items = (response as { data?: Array<Record<string, any>> })?.data;
        return (Array.isArray(items) ? items : []).map((item) => {
          const rawPatient = item.patient ?? item.patientId ?? {};
          const rawDoctor = item.doctor ?? item.doctorId ?? {};
          const patientUser = rawPatient.user ?? rawPatient;
          const doctorUser = rawDoctor.user ?? rawDoctor;
          return {
            ...item,
            id: item.id ?? item._id?.toString?.() ?? '',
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
            medicines: (item.medicines ?? []).map((medicine: Record<string, any>) => ({
              ...medicine,
              name: medicine.name ?? medicine.medicineName ?? '',
            })),
            notes: item.notes ?? item.instructions ?? item.generalAdvice,
            issuedAt: item.issuedAt ?? item.createdAt,
          } as Prescription;
        });
      },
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
