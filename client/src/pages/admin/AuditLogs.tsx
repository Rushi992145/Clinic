import { ScrollText } from 'lucide-react';
import { CardContent } from '@/components/ui/card';
import { AdminListingCard } from '@/components/common/AdminListingCard';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetAuditLogsQuery } from '@/api/adminApi';
import { formatDateTime, getInitials } from '@/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

export default function AdminAuditLogs() {
  const { data, isLoading } = useGetAuditLogsQuery({ limit: 30 });

  return (
    <div className="space-y-6">
      <PageHeader title="Audit Logs" description="System activity and security events" />

      {isLoading ? (
        <div className="space-y-3">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
      ) : !data?.data.length ? (
        <EmptyState icon={ScrollText} title="No audit logs" />
      ) : (
        <div className="space-y-2">
          {data.data.map((log) => (
            <AdminListingCard key={log.id}>
              <CardContent className="flex items-center gap-3 p-3">
                <Avatar className="h-8 w-8 flex-shrink-0">
                  <AvatarFallback className="text-xs bg-muted">{getInitials(log.user?.name ?? 'S')}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium">{log.user?.name}</span>
                    <Badge variant="outline" className="text-xs">{log.action}</Badge>
                    <span className="text-xs text-muted-foreground">{log.entity}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{formatDateTime(log.createdAt)}{log.ipAddress ? ` · ${log.ipAddress}` : ''}</p>
                </div>
              </CardContent>
            </AdminListingCard>
          ))}
        </div>
      )}
    </div>
  );
}
