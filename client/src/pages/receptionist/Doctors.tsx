import { useState } from 'react';
import { Search, Stethoscope, IndianRupee } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetDoctorsQuery } from '@/api/doctorApi';
import { getInitials } from '@/utils';

export default function ReceptionistDoctors() {
  const [search, setSearch] = useState('');

  const { data, isLoading } = useGetDoctorsQuery({ search: search || undefined, limit: 20 });

  return (
    <div className="space-y-6">
      <PageHeader title="Doctors" description="View all available doctors" />

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search doctors..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
      ) : !data?.data.length ? (
        <EmptyState icon={Stethoscope} title="No doctors found" />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.data.map((doc) => (
            <Card key={doc.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="relative">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="bg-primary/10 text-primary">{getInitials(doc.user?.name ?? '')}</AvatarFallback>
                  </Avatar>
                  <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card ${doc.isAvailable ? 'bg-success' : 'bg-muted-foreground'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">Dr. {doc.user?.name}</p>
                  <Badge variant="secondary" className="text-xs">{doc.specialization?.name}</Badge>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                    <IndianRupee className="h-3 w-3" /> {doc.consultationFee}
                  </div>
                </div>
                <Badge variant={doc.isAvailable ? 'success' : 'secondary'} className="text-xs flex-shrink-0">
                  {doc.isAvailable ? 'Available' : 'Busy'}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
