import { baseApi } from './baseApi';
import type { Notification, PaginatedResponse } from '@/types';

export const notificationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query<
      PaginatedResponse<Notification>,
      { page?: number; limit?: number; isRead?: boolean }
    >({
      query: (params) => ({ url: '/notifications', params }),
      transformResponse: (response: unknown): PaginatedResponse<Notification> => {
        const payload = (response as {
          data?: {
            data?: Array<Record<string, any>>;
            pagination?: { page?: number; limit?: number; total?: number; totalPages?: number };
          };
        })?.data;
        const pagination = payload?.pagination ?? {};
        const items = Array.isArray(payload?.data) ? payload.data : [];

        return {
          data: items.map((item) => ({
            ...item,
            id: item.id ?? item._id?.toString?.() ?? '',
            isRead: item.isRead ?? item.status === 'READ',
          } as Notification)),
          total: pagination.total ?? items.length,
          page: pagination.page ?? 1,
          limit: pagination.limit ?? items.length,
          totalPages: pagination.totalPages ?? (items.length ? 1 : 0),
        };
      },
      providesTags: ['Notification'],
    }),
    getUnreadCount: builder.query<{ count: number }, void>({
      query: () => '/notifications/unread-count',
      providesTags: ['Notification'],
    }),
    markAsRead: builder.mutation<void, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),
    markAllAsRead: builder.mutation<void, void>({
      query: () => ({ url: '/notifications/read-all', method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkAsReadMutation,
  useMarkAllAsReadMutation,
} = notificationApi;
