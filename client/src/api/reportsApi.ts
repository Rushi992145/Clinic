import { baseApi } from './baseApi';
import type { MedicalReport } from '@/types';

function normalizeMedicalReport(item: Record<string, any>): MedicalReport {
  return {
    ...item,
    id: item.id ?? item._id?.toString?.() ?? '',
    title: item.title ?? item.fileName ?? 'Medical report',
    fileUrl: item.signedUrl ?? item.fileUrl ?? '',
    fileType: item.fileType ?? item.mimeType ?? item.resourceType ?? '',
    uploadedAt: item.uploadedAt ?? item.createdAt ?? '',
  } as MedicalReport;
}

export const reportsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    uploadReport: builder.mutation<
      MedicalReport,
       { file: File; patientId?: string; appointmentId?: string; title: string; description?: string }
    >({
       query: ({ file, patientId, appointmentId, title, description }) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('title', title);
        if (patientId) formData.append('patientId', patientId);
          if (appointmentId) formData.append('appointmentId', appointmentId);
        if (description) formData.append('description', description);
        return { url: '/medical-reports/upload', method: 'POST', body: formData };
      },
      invalidatesTags: ['Report'],
    }),
    getReports: builder.query<MedicalReport[], { page?: number; limit?: number }>({
      query: (params) => ({ url: '/medical-reports', params }),
      transformResponse: (response: unknown): MedicalReport[] => {
        const payload = (response as { data?: { data?: Array<Record<string, any>> } })?.data;
        return (payload?.data ?? []).map(normalizeMedicalReport);
      },
      providesTags: ['Report'],
    }),
    getReportById: builder.query<MedicalReport, string>({
      query: (id) => `/medical-reports/${id}`,
      transformResponse: (response: unknown): MedicalReport => normalizeMedicalReport(
        (response as { data?: Record<string, any> })?.data ?? {},
      ),
      providesTags: (_r, _e, id) => [{ type: 'Report', id }],
    }),
    deleteReport: builder.mutation<void, string>({
      query: (id) => ({ url: `/medical-reports/${id}`, method: 'DELETE' }),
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
