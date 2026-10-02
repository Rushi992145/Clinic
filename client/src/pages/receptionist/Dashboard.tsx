import { Calendar, Users, Activity, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetTodayAppointmentsQuery, useGetQueueAppointmentsQuery } from '@/api/appointmentApi';
import { formatTime, getInitials } from '@/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAuth } from '@/hooks/useAuth';

export default function ReceptionistDashboard() {
  const { user } = useAuth();
  const { data: todayApts, isLoading } = useGetTodayAppointmentsQuery();
  const { data: queue } = useGetQueueAppointmentsQuery({});

  const stats = {
    total: todayApts?.length ?? 0,
    pending: todayApts?.filter(a => ['PENDING', 'CONFIRMED'].includes(a.status)).length ?? 0,
    checkedIn: todayApts?.filter(a => a.status === 'CHECKED_IN').length ?? 0,
    completed: todayApts?.filter(a => a.status === 'COMPLETED').length ?? 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Good morning, {user?.name?.split(' ')[0]} 👋</h1>
        <p className="text-muted-foreground text-sm mt-1">Today's clinic overview</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Calendar, label: "Today's Total", value: stats.total, color: 'text-primary', bg: 'bg-primary/10' },
          { icon: Clock, label: 'Pending', value: stats.pending, color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
          { icon: Activity, label: 'In Queue', value: queue?.length ?? 0, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' },
          { icon: Users, label: 'Completed', value: stats.completed, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20' },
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

      <div className="flex gap-3">
        <Button asChild><Link to="/app/receptionist/patients">Register Patient</Link></Button>
        <Button variant="outline" asChild><Link to="/app/receptionist/appointments">Book Appointment</Link></Button>
        <Button variant="outline" asChild><Link to="/app/receptionist/queue">View Queue</Link></Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Today's Appointments</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>
          ) : (
            <div className="space-y-2">
              {(todayApts ?? []).slice(0, 10).map((apt) => (
                <div key={apt.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">{getInitials(apt.patient?.user?.name ?? '')}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{apt.patient?.user?.name}</p>
                    <p className="text-xs text-muted-foreground">Dr. {apt.doctor?.user?.name} · {formatTime(apt.slot?.startTime)}</p>
                  </div>
                  <StatusBadge status={apt.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
