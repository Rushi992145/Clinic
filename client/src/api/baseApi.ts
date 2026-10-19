import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '@/app/store';
import { setTokens, logout } from '@/features/auth/authSlice';

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';

const baseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.accessToken;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithReauth: typeof baseQuery = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);
  const requestUrl = typeof args === 'string' ? args : args.url;
  const isPublicAuthRequest = /^\/auth\/(?:send-otp|verify-otp|login|staff\/activation\/(?:send-otp|complete))(?:[?#]|$)/.test(requestUrl);

  if (result.error?.status === 401 && !isPublicAuthRequest) {
    const refreshToken = (api.getState() as RootState).auth.refreshToken;
    if (refreshToken) {
      const refreshResult = await baseQuery(
        {
          url: '/auth/refresh',
          method: 'POST',
          body: { refreshToken },
        },
        api,
        extraOptions,
      );

      if (refreshResult.data) {
        const data = refreshResult.data as { accessToken: string; refreshToken: string };
        api.dispatch(setTokens(data));
        result = await baseQuery(args, api, extraOptions);
      } else {
        api.dispatch(logout());
      }
    } else {
      api.dispatch(logout());
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'User',
    'Auth',
    'Patient',
    'Doctor',
    'Appointment',
    'Consultation',
    'Prescription',
    'Report',
    'Notification',
    'Schedule',
    'Specialization',
    'Clinic',
    'Queue',
    'Feedback',
    'AuditLog',
    'DashboardStats',
  ],
  endpoints: () => ({}),
});
