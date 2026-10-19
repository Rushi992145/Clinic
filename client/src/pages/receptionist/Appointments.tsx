import { useState } from 'react';
import { toast } from 'sonner';
import { Calendar, UserCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetAppointmentsQuery, useCheckInAppointmentMutation, useUpdateAppointmentStatusMutation } from '@/api/appointmentApi';
import { formatDate, formatTime, getInitials } from '@/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import type { Appointment } from '@/types';

export default function ReceptionistAppointments() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [checkInTarget, setCheckInTarget] = useState<Appointment | null>(null);

  const { data, isLoading, refetch } = useGetAppointmentsQuery({
    status: statusFilter !== 'all' ? statusFilter : undefined,
    limit: 30,
  });

  const [checkIn, { isLoading: isCheckingIn }] = useCheckInAppointmentMutation();
  const [updateStatus] = useUpdateAppointmentStatusMutation();

  const handleCheckIn = async () => {
    if (!checkInTarget) return;
    try {
      await checkIn(checkInTarget.id).unwrap();
      toast.success(`${checkInTarget.patient?.user?.name} checked in`);
      setCheckInTarget(null);
      refetch();
    } catch {
      toast.error('Failed to check in');
    }
  };

  const handleConfirm = async (id: string) => {
    try {
      await updateStatus({ id, status: 'CONFIRMED' }).unwrap();
      toast.success('Appointment confirmed');
    } catch {
      toast.error('Failed to confirm');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Appointments" description="Manage all appointments">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="CONFIRMED">Confirmed</SelectItem>
            <SelectItem value="CHECKED_IN">Checked In</SelectItem>
            <SelectItem value="WAITING">Waiting</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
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
                  <p className="text-xs text-muted-foreground">Dr. {apt.doctor?.user?.name} · {formatDate(apt.slot?.startTime)} {formatTime(apt.slot?.startTime)}</p>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  {apt.status === 'PENDING' && (
                    <Button size="sm" variant="outline" onClick={() => handleConfirm(apt.id)}>Confirm</Button>
                  )}
                  {apt.status === 'CONFIRMED' && (
                    <Button size="sm" onClick={() => setCheckInTarget(apt)}>
                      <UserCheck className="h-4 w-4 mr-1" /> Check In
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!checkInTarget}
        onOpenChange={(o) => !o && setCheckInTarget(null)}
        title="Check In Patient?"
        description={`Check in ${checkInTarget?.patient?.user?.name} for their appointment with Dr. ${checkInTarget?.doctor?.user?.name}?`}
        confirmLabel="Check In"
        variant="default"
        onConfirm={handleCheckIn}
        loading={isCheckingIn}
      />
    </div>
  );
}
