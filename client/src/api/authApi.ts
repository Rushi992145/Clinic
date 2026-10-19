import { baseApi } from './baseApi';
import type { AuthResponse, OtpSendResponse, User } from '@/types';

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    sendOtp: builder.mutation<OtpSendResponse, { mobileNumber: string }>({
      query: (body) => ({ url: '/auth/send-otp', method: 'POST', body }),
    }),
    sendStaffActivationOtp: builder.mutation<OtpSendResponse, { mobileNumber: string }>({
      query: (body) => ({ url: '/auth/staff/activation/send-otp', method: 'POST', body }),
    }),
    activateStaffAccount: builder.mutation<AuthResponse, {
      mobileNumber: string;
      otp: string;
      password: string;
    }>({
      query: (body) => ({ url: '/auth/staff/activation/complete', method: 'POST', body }),
    }),
    login: builder.mutation<AuthResponse, { identifier: string; password: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      invalidatesTags: ['Auth', 'User'],
    }),
    verifyOtp: builder.mutation<AuthResponse, {
      mobileNumber: string;
      otp: string;
      fullName?: string;
      username?: string;
      email?: string;
      password?: string;
    }>({
      query: (body) => ({ url: '/auth/verify-otp', method: 'POST', body }),
      invalidatesTags: ['Auth', 'User'],
    }),
    getMe: builder.query<User, void>({
      query: () => '/auth/me',
      providesTags: ['Auth', 'User'],
    }),
    refreshToken: builder.mutation<
      { accessToken: string; refreshToken: string },
      { refreshToken: string }
    >({
      query: (body) => ({ url: '/auth/refresh', method: 'POST', body }),
    }),
    logout: builder.mutation<{ message: string }, { refreshToken: string }>({
      query: (body) => ({ url: '/auth/logout', method: 'POST', body }),
      invalidatesTags: ['Auth'],
    }),
  }),
});

export const {
  useSendOtpMutation,
  useSendStaffActivationOtpMutation,
  useActivateStaffAccountMutation,
  useLoginMutation,
  useVerifyOtpMutation,
  useGetMeQuery,
  useLogoutMutation,
} = authApi;
