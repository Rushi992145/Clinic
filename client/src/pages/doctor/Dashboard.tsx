import { Calendar, Users, Clock, CheckCircle, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { useGetTodayAppointmentsQuery, useUpdateAppointmentStatusMutation } from '@/api/appointmentApi';
import { useAuth } from '@/hooks/useAuth';
import { formatTime, getInitials } from '@/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { toast } from 'sonner';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const { data: todayApts, isLoading } = useGetTodayAppointmentsQuery();
  const [updateStatus] = useUpdateAppointmentStatusMutation();

  const stats = {
    total: todayApts?.length ?? 0,
    checkedIn: todayApts?.filter(a => a.status === 'CHECKED_IN').length ?? 0,
    completed: todayApts?.filter(a => a.status === 'COMPLETED').length ?? 0,
    pending: todayApts?.filter(a => ['PENDING', 'CONFIRMED'].includes(a.status)).length ?? 0,
  };

  const handleStart = async (id: string) => {
    try {
      await updateStatus({ id, status: 'CONSULTATION_STARTED' }).unwrap();
      toast.success('Consultation started');
    } catch {
      toast.error('Failed to start consultation');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Good morning, Dr. {user?.name?.split(' ')[0]} 👋</h1>
        <p className="text-muted-foreground text-sm mt-1">Here's your schedule for today</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Calendar, label: "Today's Total", value: stats.total, color: 'text-primary', bg: 'bg-primary/10' },
          { icon: Clock, label: 'Pending', value: stats.pending, color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
          { icon: Users, label: 'Checked In', value: stats.checkedIn, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' },
          { icon: CheckCircle, label: 'Completed', value: stats.completed, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20' },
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

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base">Today's Appointments</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/app/doctor/appointments" className="text-xs flex items-center gap-1">
              View all <ChevronRight className="h-3 w-3" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 rounded-lg" />)}</div>
          ) : !todayApts?.length ? (
            <EmptyState title="No appointments today" icon={Calendar} />
          ) : (
            <div className="space-y-3">
              {todayApts.map((apt) => (
                <div key={apt.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 hover:bg-muted transition-colors">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">{getInitials(apt.patient?.user?.name ?? '')}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{apt.patient?.user?.name}</p>
                    <p className="text-xs text-muted-foreground">{formatTime(apt.slot?.startTime)} · {apt.reason}</p>
                  </div>
                  <StatusBadge status={apt.status} />
                  {apt.status === 'CHECKED_IN' && (
                    <Button size="sm" onClick={() => handleStart(apt.id)} className="flex-shrink-0">
                      Start
                    </Button>
                  )}
                  {apt.status === 'CONSULTATION_STARTED' && (
                    <Button size="sm" variant="outline" asChild className="flex-shrink-0">
                      <Link to="/app/doctor/consultations">Continue</Link>
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
