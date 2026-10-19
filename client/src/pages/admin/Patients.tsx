import { useState } from 'react';
import { Search, Heart } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { CardContent } from '@/components/ui/card';
import { AdminListingCard } from '@/components/common/AdminListingCard';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetPatientsQuery } from '@/api/patientApi';
import { getInitials } from '@/utils';

export default function AdminPatients() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useGetPatientsQuery({ search: search || undefined, page, limit: 20 });

  return (
    <div className="space-y-6">
      <PageHeader title="Patients" description={`${data?.total ?? 0} registered patients`} />

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search patients..." className="pl-9" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
      ) : !data?.data.length ? (
        <EmptyState icon={Heart} title="No patients found" />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.data.map((p) => (
            <AdminListingCard key={p.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <Avatar className="h-10 w-10"><AvatarFallback className="bg-primary/10 text-primary">{getInitials(p.user?.name ?? '')}</AvatarFallback></Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{p.user?.name}</p>
                  <p className="text-xs text-muted-foreground">{p.user?.mobile}</p>
                  <div className="flex gap-1 mt-1">
                    {p.gender && <Badge variant="outline" className="text-xs capitalize">{p.gender.toLowerCase()}</Badge>}
                    {p.bloodGroup && <Badge variant="secondary" className="text-xs">{p.bloodGroup}</Badge>}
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
