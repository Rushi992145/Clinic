import { useState } from 'react';
import { Calendar } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useGetAppointmentsQuery } from '@/api/appointmentApi';
import { formatDate, formatTime, getInitials } from '@/utils';

export default function DoctorAppointments() {
  const [statusFilter, setStatusFilter] = useState('all');

  const { data, isLoading } = useGetAppointmentsQuery({
    status: statusFilter !== 'all' ? statusFilter : undefined,
    limit: 30,
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Appointments" description="All your appointments">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="CONFIRMED">Confirmed</SelectItem>
            <SelectItem value="CHECKED_IN">Checked In</SelectItem>
            <SelectItem value="WAITING">Waiting</SelectItem>
            <SelectItem value="IN_CONSULTATION">In Consultation</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </PageHeader>

      {isLoading ? (
        <div className="space-y-3">{[1,2,3,4].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
      ) : !data?.data.length ? (
        <EmptyState icon={Calendar} title="No appointments" />
      ) : (
        <div className="space-y-3">
          {data.data.map((apt) => (
            <Card key={apt.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <Avatar className="h-10 w-10 flex-shrink-0">
                  <AvatarFallback className="text-xs bg-primary/10 text-primary">{getInitials(apt.patient?.user?.name ?? '')}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-sm">{apt.patient?.user?.name}</p>
                    <StatusBadge status={apt.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">{formatDate(apt.slot?.startTime)} · {formatTime(apt.slot?.startTime)}</p>
                  <p className="text-xs text-muted-foreground truncate">{apt.reason}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
