import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus, Pencil, Activity } from 'lucide-react';
import { z } from 'zod/v4';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { CardContent } from '@/components/ui/card';
import { AdminListingCard } from '@/components/common/AdminListingCard';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/common/PageHeader';
import { FormField } from '@/components/common/FormField';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetSpecializationsQuery, useCreateSpecializationMutation, useUpdateSpecializationMutation } from '@/api/doctorApi';
import type { Specialization } from '@/types';

const schema = z.object({
  code: z.string().trim().min(2, 'Code required').max(20, 'Code too long'),
  name: z.string().min(2, 'Name required'),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
});
type FormData = z.infer<typeof schema>;

export default function AdminSpecializations() {
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<Specialization | null>(null);

  const { data: specializations, isLoading } = useGetSpecializationsQuery();
  const [create, { isLoading: isCreating }] = useCreateSpecializationMutation();
  const [update, { isLoading: isUpdating }] = useUpdateSpecializationMutation();

  const { register, handleSubmit, formState: { errors }, reset } = useForm<FormData>({ resolver: zodResolver(schema) });

  const openCreate = () => { setEditing(null); reset({ code: '', name: '', description: '' }); setIsOpen(true); };
  const openEdit = (s: Specialization) => { setEditing(s); reset({ code: s.code ?? '', name: s.name, description: s.description ?? '', isActive: s.isActive }); setIsOpen(true); };

  const onSubmit = async (data: FormData) => {
    try {
      if (editing) {
        await update({ id: editing.id, name: data.name, description: data.description, isActive: data.isActive ?? true }).unwrap();
        toast.success('Updated');
      } else {
        await create({ code: data.code, name: data.name, description: data.description }).unwrap();
        toast.success('Created');
      }
      setIsOpen(false);
    } catch {
      toast.error('Operation failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Specializations" description="Manage medical specializations">
        <Button size="sm" onClick={openCreate}><Plus className="h-4 w-4 mr-1" /> Add Specialization</Button>
      </PageHeader>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
      ) : !specializations?.length ? (
        <EmptyState icon={Activity} title="No specializations">
          <Button size="sm" onClick={openCreate}>Add Specialization</Button>
        </EmptyState>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {specializations.map((s) => (
            <AdminListingCard key={s.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Activity className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{s.name}</p>
                  {s.description && <p className="text-xs text-muted-foreground truncate">{s.description}</p>}
                  <Badge variant={s.isActive ? 'success' : 'secondary'} className="text-xs mt-1">{s.isActive ? 'Active' : 'Inactive'}</Badge>
                </div>
                <Button variant="ghost" size="icon-sm" onClick={() => openEdit(s)}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              </CardContent>
            </AdminListingCard>
          ))}
        </div>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Edit' : 'Add'} Specialization</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField label="Code" error={errors.code?.message} required>
              <Input {...register('code')} placeholder="CARDIOLOGY" className="uppercase" />
            </FormField>
            <FormField label="Name" error={errors.name?.message} required>
              <Input {...register('name')} placeholder="Cardiology" />
            </FormField>
            <FormField label="Description">
              <Textarea {...register('description')} placeholder="Brief description..." rows={2} />
            </FormField>
            <div className="flex gap-3 justify-end pt-2">
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit" loading={isCreating || isUpdating}>{editing ? 'Save' : 'Create'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
