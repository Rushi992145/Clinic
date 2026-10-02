import { baseApi } from './baseApi';
import type { ApiEnvelope, PatientProfile, PaginatedResponse, User } from '@/types';

export const patientApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPatients: builder.query<
      PaginatedResponse<PatientProfile>,
      { page?: number; limit?: number; search?: string }
    >({
      query: (params) => ({ url: '/patients', params }),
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
      query: (body) => ({ url: '/patients', method: 'POST', body }),
      invalidatesTags: ['Patient'],
    }),
    getPatientMedicalHistory: builder.query<PatientProfile, string>({
      query: (id) => `/patients/${id}/medical-history`,
      providesTags: (_r, _e, id) => [{ type: 'Patient', id }],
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
} = patientApi;
