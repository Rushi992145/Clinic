import { describe, it, expect } from 'vitest';
import { cn, getInitials, formatFileSize, getAppointmentStatusColor } from '@/utils';

describe('cn', () => {
  it('merges class names', () => {
    expect(cn('a', 'b')).toBe('a b');
  });

  it('handles conditional classes', () => {
    expect(cn('base', false && 'skip', 'keep')).toBe('base keep');
  });

  it('deduplicates conflicting Tailwind classes (last wins)', () => {
    const result = cn('p-2', 'p-4');
    expect(result).toBe('p-4');
  });
});

describe('getInitials', () => {
  it('returns initials from a full name', () => {
    expect(getInitials('Priya Sharma')).toBe('PS');
  });

  it('returns single initial for a single word name', () => {
    expect(getInitials('Priya')).toBe('P');
  });

  it('takes the first two words for names longer than two words', () => {
    expect(getInitials('Dr. Rajesh Kumar Singh')).toBe('DR');
  });

  it('returns empty string for empty input', () => {
    expect(getInitials('')).toBe('');
  });
});

describe('formatFileSize', () => {
  it('formats bytes', () => {
    expect(formatFileSize(500)).toBe('500 B');
  });

  it('formats kilobytes', () => {
    expect(formatFileSize(1024)).toBe('1.0 KB');
  });

  it('formats megabytes', () => {
    expect(formatFileSize(1024 * 1024)).toBe('1.0 MB');
  });

  it('formats large values as MB (no GB branch in implementation)', () => {
    expect(formatFileSize(1024 * 1024 * 1024)).toBe('1024.0 MB');
  });
});

describe('getAppointmentStatusColor', () => {
  it('returns a non-empty string for every known status', () => {
    const statuses = ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CONSULTATION_STARTED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED', 'NO_SHOW'] as const;
    statuses.forEach((status) => {
      const result = getAppointmentStatusColor(status);
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });
  });

  it('returns distinct colors for PENDING and COMPLETED', () => {
    expect(getAppointmentStatusColor('PENDING')).not.toBe(getAppointmentStatusColor('COMPLETED'));
  });

  it('returns distinct colors for CONFIRMED and CANCELLED', () => {
    expect(getAppointmentStatusColor('CONFIRMED')).not.toBe(getAppointmentStatusColor('CANCELLED'));
  });
});
