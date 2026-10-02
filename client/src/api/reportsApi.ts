import { baseApi } from './baseApi';
import type { MedicalReport } from '@/types';

export const reportsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    uploadReport: builder.mutation<
      MedicalReport,
      { file: File; patientId?: string; consultationId?: string; title: string; description?: string }
    >({
      query: ({ file, patientId, consultationId, title, description }) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('title', title);
        if (patientId) formData.append('patientId', patientId);
        if (consultationId) formData.append('consultationId', consultationId);
        if (description) formData.append('description', description);
        return { url: '/reports/upload', method: 'POST', body: formData };
      },
      invalidatesTags: ['Report'],
    }),
    getReports: builder.query<MedicalReport[], { patientId?: string; consultationId?: string }>({
      query: (params) => ({ url: '/reports', params }),
      providesTags: ['Report'],
    }),
    getReportById: builder.query<MedicalReport, string>({
      query: (id) => `/reports/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Report', id }],
    }),
    deleteReport: builder.mutation<void, string>({
      query: (id) => ({ url: `/reports/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Report'],
    }),
  }),
});

export const {
  useUploadReportMutation,
  useGetReportsQuery,
  useGetReportByIdQuery,
  useDeleteReportMutation,
} = reportsApi;
