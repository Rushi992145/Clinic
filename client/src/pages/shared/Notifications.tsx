import { Bell, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetNotificationsQuery, useMarkAsReadMutation, useMarkAllAsReadMutation } from '@/api/notificationApi';
import { timeAgo } from '@/utils';
import { cn } from '@/utils';

export default function NotificationsPage() {
  const { data, isLoading, refetch } = useGetNotificationsQuery({ limit: 50 });
  const [markRead] = useMarkAsReadMutation();
  const [markAllRead, { isLoading: isMarkingAll }] = useMarkAllAsReadMutation();

  const unreadCount = data?.data.filter((n) => !n.isRead).length ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Notifications" description={`${unreadCount} unread`}>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" loading={isMarkingAll} onClick={() => markAllRead().then(() => refetch())}>
            <CheckCheck className="h-4 w-4 mr-1" /> Mark All Read
          </Button>
        )}
      </PageHeader>

      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : !data?.data.length ? (
        <EmptyState icon={Bell} title="No notifications" description="You're all caught up!" />
      ) : (
        <div className="space-y-2">
          {data.data.map((n) => (
            <Card
              key={n.id}
              className={cn('cursor-pointer hover:shadow-sm transition-shadow', !n.isRead && 'border-l-4 border-l-primary')}
              onClick={() => { if (!n.isRead) markRead(n.id); }}
            >
              <CardContent className="flex items-start gap-4 p-4">
                <div className={cn('w-2 h-2 rounded-full mt-2 flex-shrink-0', n.isRead ? 'bg-muted' : 'bg-primary')} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className={cn('text-sm font-medium', !n.isRead && 'font-semibold')}>{n.title}</h4>
                    {!n.isRead && <Badge variant="default" className="text-xs flex-shrink-0">New</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">{timeAgo(n.createdAt)}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
