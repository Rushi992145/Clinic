import {
  generateTimeSlots,
  normalizeMobileNumber,
  hashToken,
} from '../common/utils';
import { BadRequestException } from '@nestjs/common';

describe('common utils', () => {
  describe('normalizeMobileNumber', () => {
    it('accepts 10-digit Indian mobile', () => {
      expect(normalizeMobileNumber('9876543210')).toBe('9876543210');
    });

    it('strips +91 prefix', () => {
      expect(normalizeMobileNumber('+919876543210')).toBe('9876543210');
    });

    it('rejects invalid mobile', () => {
      expect(() => normalizeMobileNumber('12345')).toThrow(BadRequestException);
    });
  });

  describe('generateTimeSlots', () => {
    it('generates 30-min slots excluding breaks', () => {
      const slots = generateTimeSlots('09:00', '13:00', 30, [
        { startTime: '11:00', endTime: '11:30' },
      ]);
      expect(slots.find((s) => s.startTime === '11:00')).toBeUndefined();
      expect(slots.find((s) => s.startTime === '09:00')).toBeDefined();
      expect(slots.find((s) => s.startTime === '12:30')).toBeDefined();
    });
  });

  describe('hashToken', () => {
    it('hashes consistently', () => {
      expect(hashToken('abc')).toBe(hashToken('abc'));
      expect(hashToken('abc')).not.toBe(hashToken('abcd'));
    });
  });
});
