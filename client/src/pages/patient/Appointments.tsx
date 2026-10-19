import { useState } from 'react';
import { Calendar, X, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetAppointmentsQuery, useCancelAppointmentMutation } from '@/api/appointmentApi';
import { formatDate, formatTime } from '@/utils';
import type { Appointment } from '@/types';

export default function PatientAppointments() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);

  const { data, isLoading, refetch } = useGetAppointmentsQuery({
    status: statusFilter !== 'all' ? statusFilter : undefined,
    limit: 20,
  });

  const appointmentList: any[] = Array.isArray(data?.data)
    ? data.data
    : Array.isArray((data as any)?.data?.data)
      ? (data as any).data.data
      : [];

  const [cancelAppointment, { isLoading: isCancelling }] = useCancelAppointmentMutation();

  const handleCancel = async () => {
    if (!cancelTarget) return;
    try {
      await cancelAppointment({ id: cancelTarget.id }).unwrap();
      toast.success('Appointment cancelled');
      setCancelTarget(null);
      refetch();
    } catch {
      toast.error('Failed to cancel appointment');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My Appointments" description="View and manage your appointments">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="CONFIRMED">Confirmed</SelectItem>
            <SelectItem value="WAITING">Waiting</SelectItem>
            <SelectItem value="IN_CONSULTATION">In Consultation</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
            <SelectItem value="NO_SHOW">No Show</SelectItem>
          </SelectContent>
        </Select>
      </PageHeader>

      {isLoading ? (
        <div className="space-y-3">{[1,2,3,4].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
      ) : !appointmentList.length ? (
        <EmptyState icon={Calendar} title="No appointments found" description="Book an appointment with a doctor to get started." />
      ) : (
        <div className="space-y-3">
          {appointmentList.map((apt: any) => (
            <Card key={apt.id} className="hover:shadow-sm transition-shadow">
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-medium">Dr. {apt.doctor?.user?.name}</h3>
                      <StatusBadge status={apt.status} />
                    </div>
                    <p className="text-sm text-muted-foreground">{apt.doctor?.specialization?.name}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                      <span>{formatDate(apt.slot?.startTime)}</span>
                      <span>·</span>
                      <span>{formatTime(apt.slot?.startTime)}</span>
                      {apt.reason && <><span>·</span><span className="truncate max-w-[200px]">{apt.reason}</span></>}
                    </div>
                  </div>
                  {['PENDING', 'CONFIRMED'].includes(apt.status) && (
                    <div className="flex gap-2 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive hover:text-destructive gap-1"
                        onClick={() => setCancelTarget(apt)}
                      >
                        <X className="h-3.5 w-3.5" /> Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!cancelTarget}
        onOpenChange={(o) => !o && setCancelTarget(null)}
        title="Cancel Appointment?"
        description={`Are you sure you want to cancel your appointment with Dr. ${cancelTarget?.doctor?.user?.name}?`}
        confirmLabel="Yes, Cancel"
        onConfirm={handleCancel}
        loading={isCancelling}
      />
    </div>
  );
}
