import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus, Stethoscope, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/common/PageHeader';
import { FormField } from '@/components/common/FormField';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetDoctorsQuery, useGetSpecializationsQuery } from '@/api/doctorApi';
import { useCreateDoctorMutation } from '@/api/adminApi';
import { createDoctorSchema, type CreateDoctorFormData } from '@/schemas';
import { getInitials } from '@/utils';

export default function AdminDoctors() {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const { data, isLoading, refetch } = useGetDoctorsQuery({ search: search || undefined, limit: 20 });
  const { data: specializations } = useGetSpecializationsQuery();
  const specializationList = Array.isArray(specializations)
    ? specializations
    : Array.isArray((specializations as any)?.data)
      ? (specializations as any).data
      : [];
  const [createDoctor, { isLoading: isCreating }] = useCreateDoctorMutation();

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<CreateDoctorFormData, unknown, CreateDoctorFormData>({
    resolver: zodResolver(createDoctorSchema) as never,
  });

  const onSubmit = async (data: CreateDoctorFormData) => {
    try {
      await createDoctor(data).unwrap();
      toast.success('Doctor created successfully');
      setIsOpen(false);
      reset();
      refetch();
    } catch (err: unknown) {
      const e = err as { data?: { message?: string }; status?: number };
      if (e?.status === 409) toast.error('Mobile already registered');
      else toast.error(e?.data?.message ?? 'Failed to create doctor');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Doctors" description={`${data?.total ?? 0} doctors`}>
        <Button size="sm" onClick={() => setIsOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> Add Doctor
        </Button>
      </PageHeader>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search doctors..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
      ) : !data?.data.length ? (
        <EmptyState icon={Stethoscope} title="No doctors found">
          <Button size="sm" onClick={() => setIsOpen(true)}>Add Doctor</Button>
        </EmptyState>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.data.map((doc) => (
            <Card key={doc.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <Avatar className="h-12 w-12">
                  <AvatarFallback className="bg-primary/10 text-primary">{getInitials(doc.user?.name ?? '')}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">Dr. {doc.user?.name}</p>
                  <Badge variant="secondary" className="text-xs">{doc.specialization?.name}</Badge>
                  <p className="text-xs text-muted-foreground mt-0.5">{doc.experience} yrs · ₹{doc.consultationFee}</p>
                </div>
                <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${doc.isAvailable ? 'bg-success' : 'bg-muted-foreground'}`} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Doctor</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField label="Full Name" error={errors.name?.message} required>
              <Input {...register('name')} placeholder="Dr. Rajesh Kumar" />
            </FormField>
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground">+91</span>
              <Input {...register('mobile')} placeholder="9876543210" maxLength={10} inputMode="numeric" className="rounded-l-none" />
            </div>
            {errors.mobile && <p className="text-xs text-destructive">{errors.mobile.message}</p>}
            <FormField label="Specialization" error={errors.specializationId?.message} required>
              <Select onValueChange={(v) => setValue('specializationId', v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {specializationList.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Qualification" error={errors.qualification?.message} required>
                <Input {...register('qualification')} placeholder="MBBS, MD" />
              </FormField>
              <FormField label="Experience (yrs)" error={errors.experience?.message} required>
                <Input {...register('experience')} type="number" min={0} />
              </FormField>
            </div>
            <FormField label="Consultation Fee (₹)" error={errors.consultationFee?.message} required>
              <Input {...register('consultationFee')} type="number" min={0} />
            </FormField>
            <div className="flex gap-3 justify-end pt-2">
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit" loading={isCreating}>Add Doctor</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
