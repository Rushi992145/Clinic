import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { ChevronRight, Check, Calendar, Clock, User, FileText } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/components/common/FormField';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useGetAvailableSlotsQuery, useBookAppointmentMutation } from '@/api/appointmentApi';
import AvailableSlotsPicker, { slotApiTime, slotDisplayTime } from '@/features/appointments/AvailableSlotsPicker';
import type { DoctorProfile } from '@/types';
import { appointmentBookingSchema, type AppointmentBookingFormData } from '@/schemas';
import { formatDate, getInitials } from '@/utils';
import { format, addDays } from 'date-fns';

interface BookingFlowProps {
  doctor: DoctorProfile;
  onClose: () => void;
}

const STEPS = ['Doctor', 'Date', 'Slot', 'Reason', 'Confirm'];

export default function BookingFlow({ doctor, onClose }: BookingFlowProps) {
  const [step, setStep] = useState(0);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const { user } = useAuth();
  const doctorUserId = doctor.userId ?? doctor.user?.id ?? '';

  const [bookAppointment, { isLoading: isBooking }] = useBookAppointmentMutation();

  const { data: slots, isLoading: slotsLoading } = useGetAvailableSlotsQuery(
    { doctorId: doctorUserId, date: selectedDate, clinicId: doctor.clinicId },
    { skip: !selectedDate || !doctorUserId },
  );

  const form = useForm<AppointmentBookingFormData>({
    resolver: zodResolver(appointmentBookingSchema),
    defaultValues: { doctorId: doctorUserId, date: '', slotId: '', reason: '' },
  });

  const dates = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(new Date(), i + 1);
    return { value: format(d, 'yyyy-MM-dd'), label: format(d, 'EEE, d MMM') };
  });

  const handleSubmit = async () => {
    if (!selectedSlotId) {
      toast.error('Please select a slot first');
      return;
    }

    if (!user?.id) {
      toast.error('Please sign in to book an appointment');
      return;
    }

    if (!doctorUserId) {
      toast.error('Doctor account information is missing. Please refresh and try again.');
      return;
    }

    if (!doctor.clinicId) {
      toast.error('This doctor is not linked to a clinic. Ask an admin to assign a clinic before booking.');
      return;
    }

    const selectedSlot = slots?.find((s) => s.id === selectedSlotId);
    if (!selectedSlot) {
      toast.error('Selected slot is no longer available');
      return;
    }

    try {
      await bookAppointment({
        patientId: user.id,
        doctorId: doctorUserId,
        clinicId: doctor.clinicId,
        date: selectedSlot.date || selectedDate,
        startTime: slotApiTime(selectedSlot.startTime, selectedDate),
        endTime: slotApiTime(selectedSlot.endTime, selectedDate),
        reason: form.getValues('reason'),
        notes: form.getValues('notes'),
      }).unwrap();
      toast.success('Appointment booked successfully!');
      onClose();
    } catch (err: unknown) {
      const e = err as { data?: { message?: string }; status?: number };
      if (e?.status === 409) {
        toast.error('Slot already taken. Please choose another.');
      } else {
        toast.error(e?.data?.message ?? 'Failed to book appointment');
      }
    }
  };

  const selectedSlot = slots?.find((s) => s.id === selectedSlotId);

  return (
    <div className="space-y-6">
      {/* Progress */}
      <div className="flex items-center gap-1">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-1">
            <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-medium ${
              i < step ? 'bg-primary text-primary-foreground' :
              i === step ? 'bg-primary/20 text-primary border-2 border-primary' :
              'bg-muted text-muted-foreground'
            }`}>
              {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </div>
            {i < STEPS.length - 1 && (
              <div className={`h-0.5 flex-1 min-w-[24px] ${i < step ? 'bg-primary' : 'bg-muted'}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step 0: Doctor info */}
      {step === 0 && (
        <div className="space-y-4">
          <h3 className="font-medium">Selected Doctor</h3>
          <div className="flex items-center gap-4 p-4 rounded-xl border border-border bg-muted/30">
            <Avatar className="h-14 w-14">
              <AvatarFallback className="bg-primary/10 text-primary">{getInitials(doctor.user?.name ?? '')}</AvatarFallback>
            </Avatar>
            <div>
              <h4 className="font-semibold">Dr. {doctor.user?.name}</h4>
              <Badge variant="secondary" className="text-xs mt-1">{doctor.specialization?.name}</Badge>
              <p className="text-sm text-muted-foreground mt-1">{doctor.experience} yrs experience</p>
            </div>
          </div>
          <Button onClick={() => setStep(1)} className="w-full gap-2">
            Choose Date <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Step 1: Date */}
      {step === 1 && (
        <div className="space-y-4">
          <h3 className="font-medium flex items-center gap-2"><Calendar className="h-4 w-4" /> Select Date</h3>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {dates.map((d) => (
              <button
                key={d.value}
                onClick={() => { setSelectedDate(d.value); form.setValue('date', d.value); setSelectedSlotId(''); }}
                className={`p-2 rounded-lg border text-sm text-center transition-colors ${
                  selectedDate === d.value
                    ? 'border-primary bg-primary/10 text-primary font-medium'
                    : 'border-border hover:border-primary hover:bg-muted'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep(0)} className="flex-1">Back</Button>
            <Button onClick={() => setStep(2)} disabled={!selectedDate} className="flex-1 gap-2">
              Choose Slot <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 2: Slot */}
      {step === 2 && (
        <div className="space-y-4">
          <div>
            <h3 className="font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Pick a time
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose an available slot with Dr. {doctor.user?.name?.split(' ')[0] ?? 'your doctor'}.
            </p>
          </div>
          <AvailableSlotsPicker
            selectedDate={selectedDate}
            slots={slots}
            isLoading={slotsLoading}
            selectedSlotId={selectedSlotId}
            onSelectSlot={(id) => {
              setSelectedSlotId(id);
              form.setValue('slotId', id);
            }}
            onPickAnotherDate={() => setStep(1)}
          />
          <div className="flex gap-2 pt-1">
            <Button variant="outline" onClick={() => setStep(1)} className="flex-1">Back</Button>
            <Button onClick={() => setStep(3)} disabled={!selectedSlotId} className="flex-1 gap-2">
              Continue <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Reason */}
      {step === 3 && (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (form.getValues('reason')) setStep(4); }}>
          <h3 className="font-medium flex items-center gap-2"><FileText className="h-4 w-4" /> Reason for Visit</h3>
          <FormField label="Reason" error={form.formState.errors.reason?.message} required>
            <Textarea
              {...form.register('reason')}
              placeholder="Describe your symptoms or reason for visit..."
              rows={3}
            />
          </FormField>
          <FormField label="Additional Notes (optional)">
            <Textarea
              {...form.register('notes')}
              placeholder="Any other information for the doctor..."
              rows={2}
            />
          </FormField>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setStep(2)} className="flex-1">Back</Button>
            <Button type="submit" className="flex-1 gap-2">
              Review <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      )}

      {/* Step 4: Confirm */}
      {step === 4 && (
        <div className="space-y-4">
          <h3 className="font-medium">Review & Confirm</h3>
          <div className="space-y-3 bg-muted/30 rounded-xl p-4">
            <div className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Doctor:</span>
              <span className="font-medium">Dr. {doctor.user?.name}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Date:</span>
              <span className="font-medium">{formatDate(selectedDate)}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Time:</span>
              <span className="font-medium">
                {selectedSlot
                  ? `${slotDisplayTime(selectedSlot.startTime, selectedDate)} – ${slotDisplayTime(selectedSlot.endTime, selectedDate)}`
                  : '—'}
              </span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <FileText className="h-4 w-4 text-muted-foreground mt-0.5" />
              <span className="text-muted-foreground">Reason:</span>
              <span className="font-medium">{form.getValues('reason')}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep(3)} className="flex-1">Back</Button>
            <Button onClick={handleSubmit} loading={isBooking} className="flex-1">
              Confirm Booking
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
