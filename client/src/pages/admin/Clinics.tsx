import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus, Building2 } from 'lucide-react';
import { z } from 'zod/v4';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/common/PageHeader';
import { FormField } from '@/components/common/FormField';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetClinicsQuery, useCreateClinicMutation } from '@/api/adminApi';

const schema = z.object({
  name: z.string().min(2),
  address: z.string().min(5),
  phone: z.string().min(10),
  email: z.email().optional().or(z.literal('')),
});
type FormData = z.infer<typeof schema>;

export default function AdminClinics() {
  const [isOpen, setIsOpen] = useState(false);
  const { data: clinics, isLoading, refetch } = useGetClinicsQuery();
  const [create, { isLoading: isCreating }] = useCreateClinicMutation();

  const { register, handleSubmit, formState: { errors }, reset } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    try {
      await create({ name: data.name, address: data.address, phone: data.phone, email: data.email || undefined }).unwrap();
      toast.success('Clinic created');
      setIsOpen(false);
      reset();
      refetch();
    } catch {
      toast.error('Failed to create clinic');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Clinics" description="Manage clinic locations">
        <Button size="sm" onClick={() => setIsOpen(true)}><Plus className="h-4 w-4 mr-1" /> Add Clinic</Button>
      </PageHeader>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 gap-4">{[1,2,3].map(i => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
      ) : !clinics?.length ? (
        <EmptyState icon={Building2} title="No clinics found">
          <Button size="sm" onClick={() => setIsOpen(true)}>Add Clinic</Button>
        </EmptyState>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {clinics.map((c) => (
            <Card key={c.id}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Building2 className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-sm">{c.name}</h3>
                      <Badge variant={c.isActive ? 'success' : 'secondary'} className="text-xs">{c.isActive ? 'Active' : 'Inactive'}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{c.address}</p>
                    <p className="text-xs text-muted-foreground">{c.phone}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Clinic</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField label="Name" error={errors.name?.message} required><Input {...register('name')} /></FormField>
            <FormField label="Address" error={errors.address?.message} required><Input {...register('address')} /></FormField>
            <FormField label="Phone" error={errors.phone?.message} required><Input {...register('phone')} /></FormField>
            <FormField label="Email" error={errors.email?.message}><Input {...register('email')} type="email" /></FormField>
            <div className="flex gap-3 justify-end pt-2">
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit" loading={isCreating}>Create</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
