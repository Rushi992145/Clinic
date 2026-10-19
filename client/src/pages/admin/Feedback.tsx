import { Star, MessageSquare } from 'lucide-react';
import { CardContent } from '@/components/ui/card';
import { AdminListingCard } from '@/components/common/AdminListingCard';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetFeedbackQuery } from '@/api/adminApi';
import { formatDate, getInitials } from '@/utils';

export default function AdminFeedback() {
  const { data, isLoading } = useGetFeedbackQuery({ limit: 20 });

  return (
    <div className="space-y-6">
      <PageHeader title="Feedback" description="Patient reviews and ratings" />

      {isLoading ? (
        <div className="space-y-3">{[1,2,3,4].map(i => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
      ) : !data?.data.length ? (
        <EmptyState icon={MessageSquare} title="No feedback yet" description="Patient feedback will appear here after consultations." />
      ) : (
        <div className="space-y-4">
          {data.data.map((f) => (
            <AdminListingCard key={f.id}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">{getInitials(f.patient?.user?.name ?? '')}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">{f.patient?.user?.name}</p>
                        <p className="text-xs text-muted-foreground">Dr. {f.doctor?.user?.name} · {formatDate(f.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        {[1,2,3,4,5].map(s => (
                          <Star key={s} className={`h-3.5 w-3.5 ${s <= f.rating ? 'fill-warning text-warning' : 'text-muted'}`} />
                        ))}
                      </div>
                    </div>
                    {f.comment && <p className="text-sm text-muted-foreground mt-2">{f.comment}</p>}
                  </div>
                </div>
              </CardContent>
            </AdminListingCard>
          ))}
        </div>
      )}
    </div>
  );
}
