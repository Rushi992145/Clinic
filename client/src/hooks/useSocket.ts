import { useEffect, useRef, useCallback } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { addNotification, setUnreadCount } from '@/features/notifications/notificationsSlice';
import { baseApi } from '@/api/baseApi';
import type { Notification } from '@/types';

const SOCKET_URL = import.meta.env.VITE_WS_URL ?? import.meta.env.VITE_API_URL?.replace('/api', '') ?? 'http://localhost:3000';

type SocketEvent =
  | 'appointment:created'
  | 'appointment:confirmed'
  | 'appointment:cancelled'
  | 'appointment:rescheduled'
  | 'appointment:checked-in'
  | 'consultation:started'
  | 'consultation:completed'
  | 'queue:updated'
  | 'notification:new'
  | 'notification:unread-count';

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const dispatch = useAppDispatch();
  const { accessToken, user } = useAppSelector((s) => s.auth);

  useEffect(() => {
    if (!accessToken || !user) return;

    const socket = io(SOCKET_URL, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join:user', { userId: user.id, role: user.role });
    });

    socket.on('notification:new', (notification: Notification) => {
      dispatch(addNotification(notification));
      dispatch(baseApi.util.invalidateTags(['Notification']));
    });

    socket.on('notification:unread-count', (data: { count: number }) => {
      dispatch(setUnreadCount(data.count));
    });

    const appointmentEvents: SocketEvent[] = [
      'appointment:created',
      'appointment:confirmed',
      'appointment:cancelled',
      'appointment:rescheduled',
      'appointment:checked-in',
    ];

    appointmentEvents.forEach((event) => {
      socket.on(event, () => {
        dispatch(baseApi.util.invalidateTags(['Appointment', 'Queue']));
      });
    });

    socket.on('consultation:started', () => {
      dispatch(baseApi.util.invalidateTags(['Appointment', 'Consultation']));
    });

    socket.on('consultation:completed', () => {
      dispatch(baseApi.util.invalidateTags(['Appointment', 'Consultation', 'Prescription']));
    });

    socket.on('queue:updated', () => {
      dispatch(baseApi.util.invalidateTags(['Queue', 'Appointment']));
    });

    return () => {
      socket.disconnect();
    };
  }, [accessToken, user?.id, dispatch]);

  const emit = useCallback((event: string, data?: unknown) => {
    socketRef.current?.emit(event, data);
  }, []);

  return { emit, socket: socketRef.current };
}
