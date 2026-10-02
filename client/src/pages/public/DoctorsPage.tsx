import { useState } from 'react';
import { Search, Star, IndianRupee } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGetDoctorsQuery } from '@/api/doctorApi';
import { useGetSpecializationsQuery } from '@/api/doctorApi';
import { Skeleton } from '@/components/ui/skeleton';
import { getInitials } from '@/utils';
import { Link } from 'react-router-dom';

export default function DoctorsPage() {
  const [search, setSearch] = useState('');
  const [specializationId, setSpecializationId] = useState('all');
  const [page, setPage] = useState(1);

  const { data: specializations } = useGetSpecializationsQuery();
  const specializationList = Array.isArray(specializations)
    ? specializations
    : Array.isArray((specializations as any)?.data)
      ? (specializations as any).data
      : [];
  const { data, isLoading } = useGetDoctorsQuery({
    search: search || undefined,
    specializationId: specializationId !== 'all' ? specializationId : undefined,
    page,
    limit: 12,
    isAvailable: true,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold mb-2">Find Your Doctor</h1>
        <p className="text-muted-foreground">Browse and book appointments with experienced specialists</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name..."
            className="pl-9"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <Select value={specializationId} onValueChange={(v) => { setSpecializationId(v); setPage(1); }}>
          <SelectTrigger className="w-full sm:w-56">
            <SelectValue placeholder="All Specializations" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Specializations</SelectItem>
            {specializationList.map((s: any) => (
              <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1,2,3,4,5,6,7,8].map(i => <Skeleton key={i} className="h-56 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {data?.data.map((doc) => (
            <Card key={doc.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6 text-center">
                <Avatar className="h-16 w-16 mx-auto mb-3">
                  <AvatarFallback className="bg-primary/10 text-primary">{getInitials(doc.user?.name ?? '')}</AvatarFallback>
                </Avatar>
                <h3 className="font-semibold mb-0.5">Dr. {doc.user?.name}</h3>
                <Badge variant="secondary" className="text-xs mb-2">{doc.specialization?.name}</Badge>
                <p className="text-xs text-muted-foreground mb-3">{doc.experience} yrs · {doc.qualification}</p>
                <div className="flex items-center justify-center gap-1 mb-3">
                  {[1,2,3,4,5].map(s => <Star key={s} className="h-3 w-3 fill-warning text-warning" />)}
                  <span className="text-xs text-muted-foreground ml-1">(4.8)</span>
                </div>
                <div className="flex items-center justify-center gap-1 text-sm font-medium text-foreground mb-4">
                  <IndianRupee className="h-3.5 w-3.5" /> {doc.consultationFee}
                </div>
                <Button size="sm" className="w-full" asChild>
                  <Link to="/register">Book Appointment</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <span className="px-3 py-1.5 text-sm text-muted-foreground">{page} / {data.totalPages}</span>
          <Button variant="outline" size="sm" disabled={page === data.totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}
