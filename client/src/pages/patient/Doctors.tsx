import { useState } from 'react';
import { Search, Star, IndianRupee, Calendar } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/common/PageHeader';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { useGetDoctorsQuery, useGetSpecializationsQuery } from '@/api/doctorApi';
import { getInitials } from '@/utils';
import type { DoctorProfile } from '@/types';
import BookingFlow from '@/features/appointments/BookingFlow';

export default function PatientDoctors() {
  const [search, setSearch] = useState('');
  const [specializationId, setSpecializationId] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorProfile | null>(null);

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
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Find Doctors" description="Search and book appointments with specialists" />

      <div className="flex flex-col sm:flex-row gap-3">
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-64 rounded-xl" />)}
        </div>
      ) : !data?.data.length ? (
        <EmptyState title="No doctors found" description="Try adjusting your search or filters" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.data.map((doc) => (
            <Card key={doc.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start gap-4 mb-4">
                  <Avatar className="h-14 w-14 flex-shrink-0">
                    <AvatarFallback className="bg-primary/10 text-primary text-sm">{getInitials(doc.user?.name ?? '')}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate">Dr. {doc.user?.name}</h3>
                    <Badge variant="secondary" className="text-xs mt-1">{doc.specialization?.name}</Badge>
                    <p className="text-xs text-muted-foreground mt-1">{doc.qualification}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-sm text-muted-foreground mb-4">
                  <span>{doc.experience} yrs exp.</span>
                  <span>·</span>
                  <div className="flex items-center gap-0.5">
                    <Star className="h-3 w-3 fill-warning text-warning" />
                    <span>4.8</span>
                  </div>
                  <span>·</span>
                  <div className="flex items-center gap-0.5">
                    <IndianRupee className="h-3 w-3" /> {doc.consultationFee}
                  </div>
                </div>
                {doc.bio && <p className="text-xs text-muted-foreground mb-4 line-clamp-2">{doc.bio}</p>}
                <Button
                  className="w-full gap-2"
                  size="sm"
                  disabled={!doc.isAvailable || !doc.clinicId}
                  onClick={() => setSelectedDoctor(doc)}
                  title={!doc.clinicId ? 'This doctor is not assigned to a clinic yet' : undefined}
                >
                  <Calendar className="h-4 w-4" />
                  {!doc.isAvailable ? 'Unavailable' : !doc.clinicId ? 'Booking unavailable' : 'Book Appointment'}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <span className="px-3 py-1.5 text-sm text-muted-foreground">{page} / {data.totalPages}</span>
          <Button variant="outline" size="sm" disabled={page === data.totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}

      <Dialog open={!!selectedDoctor} onOpenChange={(o) => !o && setSelectedDoctor(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Book Appointment</DialogTitle>
          </DialogHeader>
          {selectedDoctor && (
            <BookingFlow doctor={selectedDoctor} onClose={() => setSelectedDoctor(null)} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
