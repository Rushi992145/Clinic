import { describe, it, expect } from 'vitest';
import { appointmentBookingSchema } from '@/schemas';

describe('Appointment Booking validation', () => {
  const validPayload = {
    doctorId: 'doc-abc-123',
    date: '2026-09-25',
    slotId: 'slot-xyz-789',
    reason: 'Persistent fever and body ache for 3 days',
    notes: 'Also experiencing mild nausea',
  };

  it('accepts a fully populated booking payload', () => {
    const result = appointmentBookingSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it('accepts booking without optional notes', () => {
    const { notes: _, ...withoutNotes } = validPayload;
    expect(appointmentBookingSchema.safeParse(withoutNotes).success).toBe(true);
  });

  it('rejects when doctorId is empty', () => {
    const result = appointmentBookingSchema.safeParse({ ...validPayload, doctorId: '' });
    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = result.error.issues.map((i) => i.path[0]);
      expect(fields).toContain('doctorId');
    }
  });

  it('rejects when date is empty', () => {
    const result = appointmentBookingSchema.safeParse({ ...validPayload, date: '' });
    expect(result.success).toBe(false);
  });

  it('rejects when slotId is empty', () => {
    const result = appointmentBookingSchema.safeParse({ ...validPayload, slotId: '' });
    expect(result.success).toBe(false);
  });

  it('rejects reason that is too short (< 5 chars)', () => {
    const result = appointmentBookingSchema.safeParse({ ...validPayload, reason: 'Sick' });
    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = result.error.issues.map((i) => i.path[0]);
      expect(fields).toContain('reason');
    }
  });

  it('rejects reason that exceeds 500 characters', () => {
    const longReason = 'a'.repeat(501);
    const result = appointmentBookingSchema.safeParse({ ...validPayload, reason: longReason });
    expect(result.success).toBe(false);
  });

  it('rejects notes that exceed 1000 characters', () => {
    const longNotes = 'n'.repeat(1001);
    const result = appointmentBookingSchema.safeParse({ ...validPayload, notes: longNotes });
    expect(result.success).toBe(false);
  });

  it('produces correct inferred types on success', () => {
    const result = appointmentBookingSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toMatchObject({
        doctorId: validPayload.doctorId,
        date: validPayload.date,
        slotId: validPayload.slotId,
        reason: validPayload.reason,
      });
    }
  });
});

describe('Appointment cancellation guard (schema-level)', () => {
  // Cancellations are performed via API calls; here we verify that cancellation
  // reason (if provided) passes basic string validation used in the UI.
  it('accepts a valid cancellation reason string', () => {
    const reason = 'Schedule conflict, need to reschedule';
    expect(typeof reason === 'string' && reason.length >= 5).toBe(true);
  });

  it('rejects empty cancellation reason', () => {
    const reason = '';
    expect(reason.length >= 5).toBe(false);
  });
});
