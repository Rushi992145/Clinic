import { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { toast } from 'sonner';
import { Clock, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { FormField } from '@/components/common/FormField';
import { PageHeader } from '@/components/common/PageHeader';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetMyScheduleQuery, useUpsertScheduleMutation } from '@/api/doctorApi';
import { DAYS_OF_WEEK } from '@/utils';

interface ScheduleItem {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDuration: number;
  isActive: boolean;
  breakStart?: string;
  breakEnd?: string;
}

export default function DoctorSchedule() {
  const { data: schedule, isLoading } = useGetMyScheduleQuery();
  const [upsertSchedule, { isLoading: isSaving }] = useUpsertScheduleMutation();

  const { register, control, handleSubmit, setValue, watch, reset } = useForm<{ schedules: ScheduleItem[] }>({
    defaultValues: {
      schedules: DAYS_OF_WEEK.map((_, i) => ({
        dayOfWeek: i,
        startTime: '09:00',
        endTime: '17:00',
        slotDuration: 15,
        isActive: i >= 1 && i <= 5,
      })),
    },
  });

  const { fields } = useFieldArray({ control, name: 'schedules' });

  useEffect(() => {
    if (schedule?.length) {
      const mapped = DAYS_OF_WEEK.map((_, i) => {
        const existing = schedule.find(s => s.dayOfWeek === i);
        return existing ? {
          dayOfWeek: existing.dayOfWeek,
          startTime: existing.startTime,
          endTime: existing.endTime,
          slotDuration: existing.slotDuration,
          isActive: existing.isActive,
          breakStart: existing.breakStart ?? '',
          breakEnd: existing.breakEnd ?? '',
        } : {
          dayOfWeek: i,
          startTime: '09:00',
          endTime: '17:00',
          slotDuration: 15,
          isActive: false,
          breakStart: '',
          breakEnd: '',
        };
      });
      reset({ schedules: mapped });
    }
  }, [schedule, reset]);

  const onSubmit = async (data: { schedules: ScheduleItem[] }) => {
    try {
      await upsertSchedule(data.schedules as never).unwrap();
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

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {fields.map((field, i) => {
          const isActive = watchSchedules?.[i]?.isActive ?? false;
          return (
            <Card key={field.id} className={!isActive ? 'opacity-60' : ''}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    {DAYS_OF_WEEK[i]}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`active-${i}`} className="text-sm">Active</Label>
                    <Switch
                      id={`active-${i}`}
                      checked={isActive}
                      onCheckedChange={(v) => setValue(`schedules.${i}.isActive`, v)}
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
                    <FormField label="Slot (min)">
                      <Input {...register(`schedules.${i}.slotDuration`, { valueAsNumber: true })} type="number" min={5} max={120} />
                    </FormField>
                    <FormField label="Break Start">
                      <Input {...register(`schedules.${i}.breakStart`)} type="time" />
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
