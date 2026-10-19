import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import type { AppointmentStatus } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const TZ = 'Asia/Kolkata';

export function toIST(date: string | Date): Date {
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return toZonedTime(d, TZ);
  } catch {
    return new Date();
  }
}

export function formatDate(date: string | Date, fmt = 'dd MMM yyyy'): string {
  try {
    return format(toIST(date), fmt);
  } catch {
    return '';
  }
}

export function formatDateTime(date: string | Date): string {
  return formatDate(date, 'dd MMM yyyy, hh:mm a');
}

export function formatTime(date: string | Date): string {
  return formatDate(date, 'hh:mm a');
}

export function timeAgo(date: string | Date): string {
  try {
    return formatDistanceToNow(toIST(date), { addSuffix: true });
  } catch {
    return '';
  }
}

export function getAppointmentStatusColor(status: AppointmentStatus): string {
  const map: Record<AppointmentStatus, string> = {
    PENDING: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    CONFIRMED: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    CHECKED_IN: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
    WAITING: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
    IN_CONSULTATION: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400',
    COMPLETED: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    CANCELLED: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    NO_SHOW: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
  };
  return map[status] ?? 'bg-gray-100 text-gray-800';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Normalize MongoDB id fields (string, ObjectId, or populated doc) to a string id. */
export function resolveRefId(value: unknown): string | undefined {
  if (value == null || value === '') return undefined;
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    const obj = value as { id?: string; _id?: { toString?: () => string } | string };
    if (typeof obj.id === 'string' && obj.id) return obj.id;
    if (obj._id != null) {
      return typeof obj._id === 'string' ? obj._id : obj._id.toString?.();
    }
  }
  return undefined;
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function maskMobile(mobile: string): string {
  return mobile.replace(/(\d{2})\d{6}(\d{2})/, '$1xxxxxx$2');
}

export function debounce<T extends (...args: unknown[]) => unknown>(fn: T, delay: number) {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MEDICINE_TIMINGS = [
  { value: 'BEFORE_MEAL', label: 'Before Meal' },
  { value: 'AFTER_MEAL', label: 'After Meal' },
  { value: 'WITH_MEAL', label: 'With Meal' },
  { value: 'ANY_TIME', label: 'Any Time' },
];
export const MEDICINE_FREQUENCIES = [
  'Once daily',
  'Twice daily',
  'Thrice daily',
  'Four times daily',
  'Every 6 hours',
  'Every 8 hours',
  'Every 12 hours',
  'As needed',
  'Weekly',
];
