import { Activity, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetQueueAppointmentsQuery } from '@/api/appointmentApi';
import { useGetDoctorsQuery } from '@/api/doctorApi';
import { formatTime, getInitials } from '@/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

export default function ReceptionistQueue() {
  const { data: queue, isLoading, refetch, isFetching } = useGetQueueAppointmentsQuery({});
  const { data: doctors } = useGetDoctorsQuery({ limit: 100 });

  return (
    <div className="space-y-6">
      <PageHeader title="Waiting Queue" description="Real-time queue status">
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`h-4 w-4 mr-1 ${isFetching ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </PageHeader>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" /> Waiting Queue ({queue?.length ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {isLoading ? (
              <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>
            ) : !queue?.length ? (
              <EmptyState title="Queue is empty" icon={Activity} />
            ) : (
              <div className="space-y-2">
                {queue.map((apt, index) => (
                  <div key={apt.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 hover:bg-muted transition-colors">
                    <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold flex-shrink-0">
                      {index + 1}
                    </div>
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="text-xs bg-muted text-foreground">{getInitials(apt.patient?.user?.name ?? '')}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{apt.patient?.user?.name}</p>
                      <p className="text-xs text-muted-foreground">Dr. {apt.doctor?.user?.name} · {formatTime(apt.slot?.startTime)}</p>
                    </div>
                    <Badge variant={apt.status === 'IN_CONSULTATION' ? 'default' : 'secondary'} className="text-xs">
                      {apt.status === 'IN_CONSULTATION' ? 'In Consultation' : 'Waiting'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Doctor Availability</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              {(doctors?.data ?? []).slice(0, 8).map((doc) => (
                <div key={doc.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors">
                  <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${doc.isAvailable ? 'bg-success' : 'bg-muted-foreground'}`} />
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs">{getInitials(doc.user?.name ?? '')}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">Dr. {doc.user?.name}</p>
                    <p className="text-xs text-muted-foreground">{doc.specialization?.name}</p>
                  </div>
                  <Badge variant={doc.isAvailable ? 'success' : 'secondary'} className="text-xs">
                    {doc.isAvailable ? 'Available' : 'Busy'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
