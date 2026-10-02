import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Search, Plus, Users } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/common/PageHeader';
import { FormField } from '@/components/common/FormField';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGetPatientsQuery, useRegisterPatientMutation } from '@/api/patientApi';
import { patientRegistrationSchema, type PatientRegistrationFormData } from '@/schemas';
import { getInitials } from '@/utils';

export default function ReceptionistPatients() {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const { data, isLoading, refetch } = useGetPatientsQuery({ search: search || undefined, limit: 20 });
  const [registerPatient, { isLoading: isRegistering }] = useRegisterPatientMutation();

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<PatientRegistrationFormData>({
    resolver: zodResolver(patientRegistrationSchema),
  });

  const onSubmit = async (data: PatientRegistrationFormData) => {
    try {
      await registerPatient({
        fullName: data.name,
        mobileNumber: data.mobile,
        email: data.email || undefined,
        dateOfBirth: data.dateOfBirth || undefined,
        gender: data.gender,
        address: data.address,
      }).unwrap();
      toast.success('Patient registered successfully');
      setIsOpen(false);
      reset();
      refetch();
    } catch (err: unknown) {
      const e = err as { data?: { message?: string }; status?: number };
      if (e?.status === 409) toast.error('Mobile number already registered');
      else toast.error(e?.data?.message ?? 'Registration failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Patients" description="Register and manage patients">
        <Button size="sm" onClick={() => setIsOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> Register Patient
        </Button>
      </PageHeader>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search by name or mobile..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
      ) : !data?.data.length ? (
        <EmptyState icon={Users} title="No patients found" description="Register a new patient to get started.">
          <Button size="sm" onClick={() => setIsOpen(true)}>Register Patient</Button>
        </EmptyState>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.data.map((p) => (
            <Card key={p.id} className="hover:shadow-sm">
              <CardContent className="flex items-center gap-3 p-4">
                <Avatar className="h-12 w-12"><AvatarFallback className="bg-primary/10 text-primary">{getInitials(p.user?.name ?? '')}</AvatarFallback></Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{p.user?.name}</p>
                  <p className="text-xs text-muted-foreground">{p.user?.mobile}</p>
                  <div className="flex gap-1 mt-1">
                    {p.gender && <Badge variant="outline" className="text-xs capitalize">{p.gender.toLowerCase()}</Badge>}
                    {p.bloodGroup && <Badge variant="secondary" className="text-xs">{p.bloodGroup}</Badge>}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Register New Patient</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField label="Full Name" error={errors.name?.message} required>
              <Input {...register('name')} placeholder="Priya Sharma" />
            </FormField>
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground">+91</span>
              <Input {...register('mobile')} placeholder="9876543210" maxLength={10} inputMode="numeric" className="rounded-l-none" />
            </div>
            {errors.mobile && <p className="text-xs text-destructive">{errors.mobile.message}</p>}
            <FormField label="Email (optional)" error={errors.email?.message}>
              <Input {...register('email')} type="email" />
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Date of Birth">
                <Input {...register('dateOfBirth')} type="date" />
              </FormField>
              <FormField label="Gender">
                <Select onValueChange={(v) => setValue('gender', v as 'MALE' | 'FEMALE' | 'OTHER')}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MALE">Male</SelectItem>
                    <SelectItem value="FEMALE">Female</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
            </div>
            <div className="flex gap-3 justify-end pt-2">
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit" loading={isRegistering}>Register</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
