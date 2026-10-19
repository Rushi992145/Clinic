import { Types } from 'mongoose';
import { BadRequestException } from '@nestjs/common';
import { fromZonedTime, toZonedTime, formatInTimeZone } from 'date-fns-tz';
import { parse, format, addMinutes, isBefore, isEqual } from 'date-fns';
import { createHash } from 'crypto';

const DEFAULT_TZ = 'Asia/Kolkata';

export function toObjectId(id: string, field = 'id'): Types.ObjectId {
  if (!Types.ObjectId.isValid(id)) {
    throw new BadRequestException(`Invalid ${field}`);
  }
  return new Types.ObjectId(id);
}

export function isValidObjectId(id: string): boolean {
  return Types.ObjectId.isValid(id);
}

/** Extract a MongoDB id string from an ObjectId, populated document, or raw string. */
export function refIdToString(value: unknown): string | undefined {
  if (value == null) return undefined;
  if (value instanceof Types.ObjectId) return value.toString();
  if (typeof value === 'string') {
    return value && Types.ObjectId.isValid(value) ? value : undefined;
  }
  if (typeof value === 'object' && '_id' in value) {
    const nested = (value as { _id?: unknown })._id;
    if (nested instanceof Types.ObjectId) return nested.toString();
    if (typeof nested === 'string' && Types.ObjectId.isValid(nested)) return nested;
  }
  return undefined;
}

/** Validate Indian mobile: 10 digits starting with 6-9, optional +91 */
export function normalizeMobileNumber(mobile: string): string {
  const cleaned = mobile.replace(/[\s\-()]/g, '');
  let digits = cleaned;
  if (digits.startsWith('+91')) {
    digits = digits.slice(3);
  } else if (digits.startsWith('91') && digits.length === 12) {
    digits = digits.slice(2);
  }
  if (!/^[6-9]\d{9}$/.test(digits)) {
    throw new BadRequestException(
      'Invalid mobile number. Expected 10-digit Indian mobile starting with 6-9',
    );
  }
  return digits;
}

export function getTimezone(tz?: string): string {
  return tz || process.env.TIMEZONE || DEFAULT_TZ;
}

export function nowInTimezone(tz?: string): Date {
  return toZonedTime(new Date(), getTimezone(tz));
}

export function formatDateInTz(date: Date, pattern: string, tz?: string): string {
  return formatInTimeZone(date, getTimezone(tz), pattern);
}

export function combineDateAndTime(
  dateStr: string,
  timeStr: string,
  tz?: string,
): Date {
  const timezone = getTimezone(tz);
  const local = parse(`${dateStr} ${timeStr}`, 'yyyy-MM-dd HH:mm', new Date());
  return fromZonedTime(local, timezone);
}

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function generateTimeSlots(
  startTime: string,
  endTime: string,
  slotDurationMinutes: number,
  breaks: Array<{ startTime: string; endTime: string }> = [],
): Array<{ startTime: string; endTime: string }> {
  const slots: Array<{ startTime: string; endTime: string }> = [];
  let cursor = toMinutes(startTime);
  const end = toMinutes(endTime);

  while (cursor + slotDurationMinutes <= end) {
    const slotStart = cursor;
    const slotEnd = cursor + slotDurationMinutes;

    const overlapsBreak = breaks.some((b) => {
      const bStart = toMinutes(b.startTime);
      const bEnd = toMinutes(b.endTime);
      return slotStart < bEnd && bStart < slotEnd;
    });

    if (!overlapsBreak) {
      const startH = String(Math.floor(slotStart / 60)).padStart(2, '0');
      const startM = String(slotStart % 60).padStart(2, '0');
      const endH = String(Math.floor(slotEnd / 60)).padStart(2, '0');
      const endM = String(slotEnd % 60).padStart(2, '0');
      slots.push({
        startTime: `${startH}:${startM}`,
        endTime: `${endH}:${endM}`,
      });
    }

    cursor = slotEnd;
  }

  return slots;
}

export function dayOfWeekFromDate(dateStr: string, tz?: string): string {
  const timezone = getTimezone(tz);
  const utc = fromZonedTime(parse(dateStr, 'yyyy-MM-dd', new Date()), timezone);
  const zoned = toZonedTime(utc, timezone);
  const days = [
    'SUNDAY',
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
  ];
  return days[zoned.getDay()];
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function minutesToTime(total: number): string {
  const h = String(Math.floor(total / 60)).padStart(2, '0');
  const m = String(total % 60).padStart(2, '0');
  return `${h}:${m}`;
}

// Re-export date helpers used by services
export { parse, format, addMinutes, isBefore, isEqual, formatInTimeZone };
