import { Calendar, FileText, Clock, Activity, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { useGetAppointmentsQuery } from '@/api/appointmentApi';
import { useGetPrescriptionsQuery } from '@/api/consultationApi';
import { useAuth } from '@/hooks/useAuth';
import { formatDate, formatTime } from '@/utils';

export default function PatientDashboard() {
  const { user } = useAuth();
  const { data: appointments, isLoading: aptsLoading } = useGetAppointmentsQuery({ limit: 100 });
  const { data: prescriptions, isLoading: rxLoading } = useGetPrescriptionsQuery({ limit: 100 });

  const appointmentList: any[] = Array.isArray(appointments?.data)
    ? appointments.data
    : Array.isArray((appointments as any)?.data?.data)
      ? (appointments as any).data.data
      : [];

  const totalAppointments = appointments?.total ?? (appointments as any)?.data?.pagination?.total ?? appointmentList.length;
  const upcoming = appointmentList.filter(
    (a: any) => ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'WAITING'].includes(a.status),
  );
  const completedCount = appointmentList.filter((a: any) => a.status === 'COMPLETED').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Good morning, {user?.name?.split(' ')[0]} 👋</h1>
        <p className="text-muted-foreground text-sm mt-1">Here's your health overview</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Calendar, label: 'Total Appointments', value: totalAppointments, color: 'text-primary', bg: 'bg-primary/10' },
          { icon: Clock, label: 'Upcoming', value: upcoming.length, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' },
          { icon: FileText, label: 'Prescriptions', value: prescriptions?.length ?? '—', color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20' },
          { icon: Activity, label: 'Completed', value: completedCount, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/20' },
        ].map(({ icon: Icon, label, value, color, bg }) => (
          <Card key={label}>
            <CardContent className="p-5">
              <div className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center mb-3`}>
                <Icon className={`h-5 w-5 ${color}`} />
              </div>
              <div className="text-2xl font-bold">{value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Upcoming Appointments</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/app/patient/appointments" className="text-xs flex items-center gap-1">
                View all <ChevronRight className="h-3 w-3" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="pt-0">
            {aptsLoading ? (
              <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>
            ) : !upcoming.length ? (
              <EmptyState title="No upcoming appointments" description="Book your first appointment" icon={Calendar}>
                <Button size="sm" asChild><Link to="/app/patient/doctors">Book Now</Link></Button>
              </EmptyState>
            ) : (
              <div className="space-y-3">
                {upcoming.slice(0, 3).map((apt) => (
                  <div key={apt.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                    <div>
                      <p className="text-sm font-medium">Dr. {apt.doctor?.user?.name}</p>
                      <p className="text-xs text-muted-foreground">{apt.doctor?.specialization?.name}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(apt.slot?.startTime)} · {formatTime(apt.slot?.startTime)}</p>
                    </div>
                    <StatusBadge status={apt.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Recent Prescriptions</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/app/patient/prescriptions" className="text-xs flex items-center gap-1">
                View all <ChevronRight className="h-3 w-3" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="pt-0">
            {rxLoading ? (
              <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>
            ) : !prescriptions?.length ? (
              <EmptyState title="No prescriptions" description="Prescriptions from your consultations will appear here" icon={FileText} />
            ) : (
              <div className="space-y-3">
                {prescriptions.slice(0, 3).map((rx) => (
                  <div key={rx.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                    <div>
                      <p className="text-sm font-medium">Dr. {rx.doctor?.user?.name}</p>
                      <p className="text-xs text-muted-foreground">{rx.medicines?.length} medicine(s)</p>
                      <p className="text-xs text-muted-foreground">{formatDate(rx.issuedAt)}</p>
                    </div>
                    <span className="text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 px-2 py-0.5 rounded-full font-medium">Active</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6 flex flex-col sm:flex-row items-center gap-4">
          <div className="flex-1">
            <h3 className="font-semibold">Ready for your next appointment?</h3>
            <p className="text-sm text-muted-foreground">Find specialists and book a slot that works for you.</p>
          </div>
          <Button asChild>
            <Link to="/app/patient/doctors">Book Appointment</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
