import { baseApi } from './baseApi';
import type { ApiEnvelope, MedicalRecord, PatientProfile, PaginatedResponse, User } from '@/types';

function normalizeMedicalRecords(response: unknown): PaginatedResponse<MedicalRecord> {
  const payload = (response as {
    data?: {
      data?: Array<Record<string, any>>;
      pagination?: { page?: number; limit?: number; total?: number; totalPages?: number };
    };
  })?.data;
  const pagination = payload?.pagination ?? {};
  const items = Array.isArray(payload?.data) ? payload.data : [];

  return {
    data: items.map((item) => {
      const doctor = item.doctor ?? item.doctorId ?? {};
      const consultation = item.consultation ?? item.consultationId;
      return {
        ...item,
        id: item.id ?? item._id?.toString?.() ?? '',
        doctor: { name: doctor.name ?? doctor.fullName ?? '' },
        visitDate: item.visitDate ?? item.createdAt,
        consultation: consultation ? {
          symptoms: Array.isArray(consultation.symptoms) ? consultation.symptoms : [],
          diagnosis: consultation.diagnosis,
          treatmentPlan: consultation.treatmentPlan,
          followUpDate: consultation.followUpDate,
        } : undefined,
      } as MedicalRecord;
    }),
    total: pagination.total ?? items.length,
    page: pagination.page ?? 1,
    limit: pagination.limit ?? items.length,
    totalPages: pagination.totalPages ?? (items.length ? 1 : 0),
  };
}

export const patientApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPatients: builder.query<
      PaginatedResponse<PatientProfile>,
      { page?: number; limit?: number; search?: string }
    >({
      query: (params) => ({ url: '/patients/search', params }),
      transformResponse: (response: unknown): PaginatedResponse<PatientProfile> => {
        const payload = (response as {
          data?: {
            data?: Array<Record<string, any>>;
            pagination?: { page?: number; limit?: number; total?: number; totalPages?: number };
          };
        })?.data;
        const pagination = payload?.pagination ?? {};

        return {
          data: (Array.isArray(payload?.data) ? payload.data : []).map((item) => {
            const rawUser = item.user ?? item.userId ?? item;
            const user = {
              ...rawUser,
              id: rawUser.id ?? rawUser._id?.toString?.() ?? '',
              name: rawUser.name ?? rawUser.fullName ?? '',
              mobile: rawUser.mobile ?? rawUser.mobileNumber ?? '',
            };
            return {
              ...item,
              id: item.id ?? item._id?.toString?.() ?? user.id,
              user,
              gender: item.gender ?? user.gender,
              dateOfBirth: item.dateOfBirth ?? user.dateOfBirth,
            } as PatientProfile;
          }),
          total: pagination.total ?? 0,
          page: pagination.page ?? 1,
          limit: pagination.limit ?? 20,
          totalPages: pagination.totalPages ?? 0,
        };
      },
      providesTags: ['Patient'],
    }),
    getPatientById: builder.query<PatientProfile, string>({
      query: (id) => `/patients/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Patient', id }],
    }),
    getMyPatientProfile: builder.query<ApiEnvelope<{ user: User; profile: Partial<PatientProfile> }>, void>({
      query: () => '/patients/me',
      providesTags: ['Patient'],
    }),
    updateMyProfile: builder.mutation<
      any,
      {
        fullName?: string;
        email?: string;
        gender?: string;
        dateOfBirth?: string;
        bloodGroup?: string;
        address?: { line1?: string; line2?: string; city?: string; state?: string; pincode?: string; country?: string };
        emergencyContact?: { name?: string; relationship?: string; mobileNumber?: string };
        profileImage?: string;
      }
    >({
      query: (body) => ({ url: '/patients/me', method: 'PATCH', body }),
      invalidatesTags: ['Patient', 'User'],
    }),
    registerPatient: builder.mutation<
      PatientProfile,
      { fullName: string; mobileNumber: string; email?: string; dateOfBirth?: string; gender?: string; address?: string }
    >({
      query: ({ address, ...body }) => ({
        url: '/patients',
        method: 'POST',
        body: { ...body, address: address ? { line1: address } : undefined },
      }),
      invalidatesTags: ['Patient'],
    }),
    getPatientMedicalHistory: builder.query<PaginatedResponse<MedicalRecord>, string>({
      query: (id) => `/medical-records/patient/${id}`,
      transformResponse: normalizeMedicalRecords,
      providesTags: (_r, _e, id) => [{ type: 'Patient', id }],
    }),
    getMyMedicalRecords: builder.query<PaginatedResponse<MedicalRecord>, { page?: number; limit?: number }>({
      query: (params) => ({ url: '/patients/me/medical-records', params }),
      transformResponse: normalizeMedicalRecords,
      providesTags: ['Patient'],
    }),
  }),
});

export const {
  useGetPatientsQuery,
  useGetPatientByIdQuery,
  useGetMyPatientProfileQuery,
  useUpdateMyProfileMutation,
  useRegisterPatientMutation,
  useGetPatientMedicalHistoryQuery,
  useGetMyMedicalRecordsQuery,
} = patientApi;
