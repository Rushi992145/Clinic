import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus, Building2, Pencil, Trash2 } from 'lucide-react';
import { z } from 'zod/v4';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { CardContent } from '@/components/ui/card';
import { AdminListingCard } from '@/components/common/AdminListingCard';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader';
import { FormField } from '@/components/common/FormField';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useGetClinicsQuery,
  useCreateClinicMutation,
  useUpdateClinicMutation,
  useRemoveClinicMutation,
} from '@/api/adminApi';
import type { Clinic } from '@/types';

const schema = z.object({
  name: z.string().min(2),
  address: z.string().min(5),
  city: z.string().min(2),
  state: z.string().min(2),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
  phone: z.string().min(10),
  email: z.email().optional().or(z.literal('')),
});
type FormData = z.infer<typeof schema>;

export default function AdminClinics() {
  const [isOpen, setIsOpen] = useState(false);
  const [editingClinic, setEditingClinic] = useState<Clinic | null>(null);
  const [clinicToRemove, setClinicToRemove] = useState<Clinic | null>(null);

  const { data: clinics, isLoading, refetch } = useGetClinicsQuery();
  const [create, { isLoading: isCreating }] = useCreateClinicMutation();
  const [update, { isLoading: isUpdating }] = useUpdateClinicMutation();
  const [remove, { isLoading: isRemoving }] = useRemoveClinicMutation();

  const { register, handleSubmit, formState: { errors }, reset } = useForm<FormData>({ resolver: zodResolver(schema) });

  const openCreate = () => {
    setEditingClinic(null);
    reset();
    setIsOpen(true);
  };

  const openEdit = (clinic: Clinic) => {
    setEditingClinic(clinic);
    reset({
      name: clinic.name,
      address: clinic.addressLine1 ?? clinic.address.split(',')[0]?.trim() ?? clinic.address,
      city: clinic.city ?? '',
      state: clinic.state ?? '',
      pincode: clinic.pincode ?? '',
      phone: clinic.phone ?? '',
      email: clinic.email ?? '',
    });
    setIsOpen(true);
  };

  const onSubmit = async (data: FormData) => {
    const payload = {
      name: data.name,
      phone: data.phone,
      email: data.email || undefined,
      address: {
        line1: data.address,
        city: data.city,
        state: data.state,
        pincode: data.pincode,
      },
    };

    try {
      if (editingClinic) {
        await update({ id: editingClinic.id, ...payload }).unwrap();
        toast.success('Clinic updated');
      } else {
        await create({
          ...payload,
          address: data.address,
          city: data.city,
          state: data.state,
          pincode: data.pincode,
        }).unwrap();
        toast.success('Clinic created');
      }
      setIsOpen(false);
      setEditingClinic(null);
      reset();
      refetch();
    } catch (err: unknown) {
      const e = err as { data?: { message?: string } };
      toast.error(e?.data?.message ?? 'Failed to save clinic');
    }
  };

  const confirmRemove = async () => {
    if (!clinicToRemove) return;
    try {
      await remove(clinicToRemove.id).unwrap();
      toast.success('Clinic removed');
      setClinicToRemove(null);
      refetch();
    } catch (err: unknown) {
      const e = err as { data?: { message?: string } };
      toast.error(e?.data?.message ?? 'Failed to remove clinic');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Clinics" description={`${clinics?.length ?? 0} clinics`}>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4 mr-1" /> Add Clinic
        </Button>
      </PageHeader>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />)}</div>
      ) : !clinics?.length ? (
        <EmptyState icon={Building2} title="No clinics found">
          <Button size="sm" onClick={openCreate}>Add Clinic</Button>
        </EmptyState>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {clinics.map((c) => (
            <AdminListingCard key={c.id}>
              <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <Building2 className="h-6 w-6 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-foreground">{c.name}</p>
                      <Badge variant={c.isActive ? 'success' : 'secondary'} className="text-xs">
                        {c.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{c.address}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button type="button" size="icon" variant="ghost" title="Edit clinic" aria-label={`Edit ${c.name}`} onClick={() => openEdit(c)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button type="button" size="icon" variant="ghost" title="Remove clinic" aria-label={`Remove ${c.name}`} onClick={() => setClinicToRemove(c)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 border-t border-border/80 pt-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-muted-foreground">Phone</p>
                    <p className="mt-1 text-sm font-semibold text-foreground">{c.phone || '—'}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase text-muted-foreground">Email</p>
                    <p className="mt-1 truncate text-sm font-semibold text-foreground">{c.email || '—'}</p>
                  </div>
                </div>
              </CardContent>
            </AdminListingCard>
          ))}
        </div>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingClinic ? 'Edit Clinic' : 'Add Clinic'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField label="Name" error={errors.name?.message} required>
              <Input {...register('name')} placeholder="City Care Clinic" />
            </FormField>
            <FormField label="Address" error={errors.address?.message} required>
              <Input {...register('address')} placeholder="Street / building" />
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="City" error={errors.city?.message} required>
                <Input {...register('city')} />
              </FormField>
              <FormField label="State" error={errors.state?.message} required>
                <Input {...register('state')} />
              </FormField>
            </div>
            <FormField label="Pincode" error={errors.pincode?.message} required>
              <Input {...register('pincode')} maxLength={6} inputMode="numeric" />
            </FormField>
            <FormField label="Phone" error={errors.phone?.message} required>
              <Input {...register('phone')} />
            </FormField>
            <FormField label="Email (optional)" error={errors.email?.message}>
              <Input {...register('email')} type="email" />
            </FormField>
            <div className="flex gap-3 justify-end pt-2">
              <Button type="button" variant="outline" onClick={() => { setIsOpen(false); setEditingClinic(null); reset(); }}>Cancel</Button>
              <Button type="submit" loading={isCreating || isUpdating}>
                {editingClinic ? 'Save Changes' : 'Create Clinic'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!clinicToRemove}
        onOpenChange={(open) => { if (!open && !isRemoving) setClinicToRemove(null); }}
        title="Remove clinic?"
        description={`${clinicToRemove?.name ?? 'This clinic'} will be deactivated and hidden from listings. Doctors linked to it should be reassigned.`}
        confirmLabel="Remove clinic"
        onConfirm={() => { void confirmRemove(); }}
        loading={isRemoving}
      />
    </div>
  );
}
