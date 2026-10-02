import { useMemo } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enIN } from 'date-fns/locale/en-IN';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/common/PageHeader';
import { useGetAppointmentsQuery } from '@/api/appointmentApi';
import { toIST } from '@/utils';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales: { 'en-IN': enIN },
});

export default function DoctorCalendar() {
  const { data } = useGetAppointmentsQuery({ limit: 100 });

  const events = useMemo(() => {
    return (data?.data ?? []).map((apt) => ({
      id: apt.id,
      title: `${apt.patient?.user?.name} — ${apt.reason}`,
      start: toIST(apt.slot?.startTime),
      end: toIST(apt.slot?.endTime),
      resource: apt,
    }));
  }, [data]);

  return (
    <div className="space-y-6">
      <PageHeader title="Calendar" description="Visual view of your appointments" />
      <Card>
        <CardContent className="p-4">
          <div style={{ height: 600 }}>
            <Calendar
              localizer={localizer}
              events={events}
              startAccessor="start"
              endAccessor="end"
              defaultView="week"
              culture="en-IN"
              tooltipAccessor={(e) => e.title}
              eventPropGetter={() => ({ style: { fontSize: '0.75rem' } })}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
