import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus, Stethoscope, Search, Pencil, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { CardContent } from '@/components/ui/card';
import { AdminListingCard } from '@/components/common/AdminListingCard';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/common/PageHeader';
import { FormField } from '@/components/common/FormField';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetDoctorsQuery, useGetSpecializationsQuery } from '@/api/doctorApi';
import { useCreateDoctorMutation, useGetClinicsQuery, useRemoveDoctorMutation, useUpdateDoctorMutation } from '@/api/adminApi';
import { createDoctorSchema, type CreateDoctorFormData } from '@/schemas';
import { getInitials } from '@/utils';
import type { DoctorProfile } from '@/types';

export default function AdminDoctors() {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<DoctorProfile | null>(null);
  const [doctorToRemove, setDoctorToRemove] = useState<DoctorProfile | null>(null);

  const { data, isLoading, refetch } = useGetDoctorsQuery({ search: search || undefined, limit: 20 });
  const { data: specializations } = useGetSpecializationsQuery();
  const { data: clinics } = useGetClinicsQuery();
  const clinicList = (Array.isArray(clinics) ? clinics : []).filter((c) => c.id);
  const specializationList = (Array.isArray(specializations) ? specializations : Array.isArray((specializations as any)?.data) ? (specializations as any).data : [])
    .map((s: any) => ({
      ...s,
      id: s.id ?? s._id?.toString?.() ?? '',
    }))
    .filter((s: any) => s.id);
  const [createDoctor, { isLoading: isCreating }] = useCreateDoctorMutation();
  const [updateDoctor, { isLoading: isUpdating }] = useUpdateDoctorMutation();
  const [removeDoctor, { isLoading: isRemoving }] = useRemoveDoctorMutation();

  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm<CreateDoctorFormData, unknown, CreateDoctorFormData>({
    resolver: zodResolver(createDoctorSchema) as never,
  });

  const specializationId = watch('specializationId');
  const clinicId = watch('clinicId');

  const openCreate = () => {
    setEditingDoctor(null);
    reset();
    setIsOpen(true);
  };

  const openEdit = (doctor: DoctorProfile) => {
    setEditingDoctor(doctor);
    reset({
      name: doctor.user?.name ?? '',
      mobile: doctor.user?.mobile ?? '',
      email: doctor.user?.email ?? '',
      clinicId: doctor.clinicId ?? '',
      specializationId: doctor.specialization?.id ?? '',
      qualification: doctor.qualification ?? '',
      experience: doctor.experience ?? 0,
      consultationFee: doctor.consultationFee ?? 0,
    });
    setIsOpen(true);
  };

  const onSubmit = async (data: CreateDoctorFormData) => {
    try {
      const doctorFields = {
        fullName: data.name,
        email: data.email || undefined,
        specializationIds: data.specializationId ? [data.specializationId] : [],
        qualification: data.qualification,
        experienceYears: Number(data.experience),
        consultationFee: Number(data.consultationFee),
        clinicId: data.clinicId,
      };

      if (editingDoctor) {
        await updateDoctor({ id: editingDoctor.id, ...doctorFields }).unwrap();
        toast.success('Doctor updated successfully');
      } else {
        await createDoctor({
          ...doctorFields,
          mobileNumber: data.mobile,
        }).unwrap();
        toast.success('Doctor created successfully');
      }
      setIsOpen(false);
      setEditingDoctor(null);
      reset();
      refetch();
    } catch (err: unknown) {
      const e = err as { data?: { message?: string }; status?: number };
      if (e?.status === 409) toast.error('Mobile already registered');
      else toast.error(e?.data?.message ?? 'Failed to create doctor');
    }
  };

  const confirmRemove = async () => {
    if (!doctorToRemove) return;
    try {
      await removeDoctor(doctorToRemove.id).unwrap();
      toast.success('Doctor removed');
      setDoctorToRemove(null);
      refetch();
    } catch (err: unknown) {
      const e = err as { data?: { message?: string } };
      toast.error(e?.data?.message ?? 'Failed to remove doctor');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Doctors" description={`${data?.total ?? 0} doctors`}>
        <Button size="sm" onClick={openCreate}>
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
          <Button size="sm" onClick={openCreate}>Add Doctor</Button>
        </EmptyState>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.data.map((doc) => (
            <AdminListingCard key={doc.id}>
              <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
                <div className="flex min-w-0 items-start gap-3">
                  <Avatar className="h-12 w-12 shrink-0">
                    <AvatarFallback className="bg-primary/10 font-semibold text-primary">{getInitials(doc.user?.name ?? '')}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="truncate text-sm font-semibold text-foreground">Dr. {doc.user?.name}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">{doc.user?.email || doc.user?.mobile}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button type="button" size="icon" variant="ghost" title="Edit doctor" aria-label={`Edit ${doc.user?.name ?? 'doctor'}`} onClick={() => openEdit(doc)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button type="button" size="icon" variant="ghost" title="Remove doctor" aria-label={`Remove ${doc.user?.name ?? 'doctor'}`} onClick={() => setDoctorToRemove(doc)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
                <div className="flex min-w-0 items-center justify-between gap-3 border-y border-border/80 py-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase text-muted-foreground">Specialization</p>
                    <Badge variant="outline" className="mt-1 max-w-full truncate border-primary/30 bg-primary/5 text-foreground">
                      {doc.specialization?.name || 'Not set'}
                    </Badge>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border px-2.5 py-1 text-xs font-medium text-foreground">
                    <span className={`h-2 w-2 rounded-full ${doc.isAvailable ? 'bg-success' : 'bg-muted-foreground'}`} />
                    {doc.isAvailable ? 'Available' : 'Unavailable'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-muted-foreground">Experience</p>
                    <p className="mt-1 text-sm font-semibold text-foreground">{doc.experience} years</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-muted-foreground">Consultation fee</p>
                    <p className="mt-1 text-sm font-semibold text-foreground">₹{doc.consultationFee}</p>
                  </div>
                </div>
              </CardContent>
            </AdminListingCard>
          ))}
        </div>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingDoctor ? 'Edit Doctor' : 'Add Doctor'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField label="Full Name" error={errors.name?.message} required>
              <Input {...register('name')} placeholder="Dr. Rajesh Kumar" />
            </FormField>
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground">+91</span>
              <Input {...register('mobile')} placeholder="9876543210" maxLength={10} inputMode="numeric" className="rounded-l-none" readOnly={!!editingDoctor} />
            </div>
            {errors.mobile && <p className="text-xs text-destructive">{errors.mobile.message}</p>}
            <FormField label="Email (optional)" error={errors.email?.message}>
              <Input {...register('email')} type="email" placeholder="doctor@example.com" />
            </FormField>
            <FormField label="Clinic" error={errors.clinicId?.message} required>
              <Select
                value={clinicId ?? undefined}
                onValueChange={(v) => setValue('clinicId', v, { shouldValidate: true, shouldDirty: true })}
              >
                <SelectTrigger><SelectValue placeholder="Select clinic" /></SelectTrigger>
                <SelectContent>
                  {clinicList.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Specialization" error={errors.specializationId?.message} required>
              <Select
                value={specializationId ?? undefined}
                onValueChange={(v) => setValue('specializationId', v, { shouldValidate: true, shouldDirty: true })}
              >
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
              <Button type="button" variant="outline" onClick={() => { setIsOpen(false); setEditingDoctor(null); reset(); }}>Cancel</Button>
              <Button type="submit" loading={isCreating || isUpdating}>{editingDoctor ? 'Save Changes' : 'Add Doctor'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!doctorToRemove}
        onOpenChange={(open) => { if (!open && !isRemoving) setDoctorToRemove(null); }}
        title="Remove doctor?"
        description={`${doctorToRemove?.user?.name ?? 'This doctor'} will be deactivated and removed from doctor listings. Existing records will be preserved.`}
        confirmLabel="Remove doctor"
        onConfirm={() => { void confirmRemove(); }}
        loading={isRemoving}
      />
    </div>
  );
}
