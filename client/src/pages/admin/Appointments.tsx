import { useState } from 'react';
import { Calendar } from 'lucide-react';
import { CardContent } from '@/components/ui/card';
import { AdminListingCard } from '@/components/common/AdminListingCard';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetAppointmentsQuery } from '@/api/appointmentApi';
import { formatDate, formatTime } from '@/utils';

export default function AdminAppointments() {
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useGetAppointmentsQuery({
    status: status !== 'all' ? status : undefined,
    page,
    limit: 20,
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Appointments" description={`${data?.total ?? 0} total`}>
        <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="CONFIRMED">Confirmed</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </PageHeader>

      {isLoading ? (
        <div className="space-y-3">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
      ) : !data?.data.length ? (
        <EmptyState icon={Calendar} title="No appointments" />
      ) : (
        <div className="space-y-2">
          {data.data.map((apt) => (
            <AdminListingCard key={apt.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium">{apt.patient?.user?.name}</p>
                    <span className="text-muted-foreground text-xs">→</span>
                    <p className="text-sm text-muted-foreground">Dr. {apt.doctor?.user?.name}</p>
                    <StatusBadge status={apt.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">{formatDate(apt.slot?.startTime)} · {formatTime(apt.slot?.startTime)} · {apt.reason}</p>
                </div>
              </CardContent>
            </AdminListingCard>
          ))}
        </div>
      )}
    </div>
  );
}
