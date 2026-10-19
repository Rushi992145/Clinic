import { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { toast } from 'sonner';
import { Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { FormField } from '@/components/common/FormField';
import { PageHeader } from '@/components/common/PageHeader';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetMyScheduleQuery, useUpsertScheduleMutation } from '@/api/doctorApi';
import type { DoctorScheduleConfig } from '@/types';

interface ScheduleItem {
  day: string;
  startTime: string;
  endTime: string;
  isWorking: boolean;
  breakStart?: string;
  breakEnd?: string;
}

interface ScheduleForm {
  slotDurationMinutes: number;
  schedules: ScheduleItem[];
}

const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const DAY_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function DoctorSchedule() {
  const { data: schedule, isLoading, isError } = useGetMyScheduleQuery();
  const [upsertSchedule, { isLoading: isSaving }] = useUpsertScheduleMutation();

  const { register, control, handleSubmit, setValue, watch, reset } = useForm<ScheduleForm>({
    defaultValues: {
      slotDurationMinutes: 15,
      schedules: DAYS.map((day, i) => ({
        day,
        startTime: '09:00',
        endTime: '17:00',
        isWorking: i >= 1 && i <= 5,
        breakStart: '',
        breakEnd: '',
      })),
    },
  });

  const { fields } = useFieldArray({ control, name: 'schedules' });

  useEffect(() => {
    if (schedule) {
      const mapped = DAYS.map((day, i) => {
        const existing = schedule.weeklySchedule.find((item) => item.day === day);
        const breakPeriod = existing?.breaks?.[0];
        return existing ? {
          day: existing.day,
          startTime: existing.startTime,
          endTime: existing.endTime,
          isWorking: existing.isWorking,
          breakStart: breakPeriod?.startTime ?? '',
          breakEnd: breakPeriod?.endTime ?? '',
        } : {
          day,
          startTime: '09:00',
          endTime: '17:00',
          isWorking: false,
          breakStart: '',
          breakEnd: '',
        };
      });
      reset({ slotDurationMinutes: schedule.slotDurationMinutes ?? 15, schedules: mapped });
    }
  }, [schedule, reset]);

  const onSubmit = async (data: ScheduleForm) => {
    try {
      const scheduleData: Omit<DoctorScheduleConfig, 'id'> = {
        slotDurationMinutes: Number(data.slotDurationMinutes),
        timezone: schedule?.timezone || 'Asia/Kolkata',
        isActive: true,
        weeklySchedule: data.schedules.map(({ breakStart, breakEnd, ...day }) => ({
          ...day,
          breaks: breakStart && breakEnd ? [{ startTime: breakStart, endTime: breakEnd }] : [],
        })),
      };
      await upsertSchedule(scheduleData).unwrap();
      toast.success('Schedule saved successfully');
    } catch {
      toast.error('Failed to save schedule');
    }
  };

  const watchSchedules = watch('schedules');

  if (isLoading) return <div className="space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="My Schedule" description="Manage your weekly availability and appointment slots" />

      {isError && <p className="text-sm text-destructive">Could not load your saved schedule. Refresh and try again.</p>}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Card>
          <CardContent className="pt-6">
            <FormField label="Slot duration (minutes)">
              <Input {...register('slotDurationMinutes', { valueAsNumber: true })} type="number" min={5} max={120} />
            </FormField>
          </CardContent>
        </Card>
        {fields.map((field, i) => {
          const isActive = watchSchedules?.[i]?.isWorking ?? false;
          return (
            <Card key={field.id} className={!isActive ? 'opacity-60' : ''}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    {DAY_LABELS[i]}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`active-${i}`} className="text-sm">Active</Label>
                    <Switch
                      id={`active-${i}`}
                      checked={isActive}
                      onCheckedChange={(v) => setValue(`schedules.${i}.isWorking`, v, { shouldDirty: true })}
                    />
                  </div>
                </div>
              </CardHeader>
              {isActive && (
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <FormField label="Start Time">
                      <Input {...register(`schedules.${i}.startTime`)} type="time" />
                    </FormField>
                    <FormField label="End Time">
                      <Input {...register(`schedules.${i}.endTime`)} type="time" />
                    </FormField>
                    <FormField label="Break Start">
                      <Input {...register(`schedules.${i}.breakStart`)} type="time" />
                    </FormField>
                    <FormField label="Break End">
                      <Input {...register(`schedules.${i}.breakEnd`)} type="time" />
                    </FormField>
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}

        <Button type="submit" loading={isSaving}>Save Schedule</Button>
      </form>
    </div>
  );
}
