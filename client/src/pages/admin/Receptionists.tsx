import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus, UserCog } from 'lucide-react';
import { z } from 'zod/v4';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/common/PageHeader';
import { FormField } from '@/components/common/FormField';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetUsersQuery, useCreateReceptionistMutation } from '@/api/adminApi';
import { getInitials } from '@/utils';
import { mobileSchema } from '@/schemas';

const schema = z.object({
  name: z.string().min(2),
  mobile: mobileSchema,
  email: z.email().optional().or(z.literal('')),
});
type FormData = z.infer<typeof schema>;

export default function AdminReceptionists() {
  const [isOpen, setIsOpen] = useState(false);
  const { data, isLoading, refetch } = useGetUsersQuery({ role: 'RECEPTIONIST', limit: 20 });
  const [create, { isLoading: isCreating }] = useCreateReceptionistMutation();

  const { register, handleSubmit, formState: { errors }, reset } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    try {
      await create({ name: data.name, mobile: data.mobile, email: data.email || undefined }).unwrap();
      toast.success('Receptionist added');
      setIsOpen(false);
      reset();
      refetch();
    } catch (err: unknown) {
      const e = err as { data?: { message?: string }; status?: number };
      if (e?.status === 409) toast.error('Mobile already registered');
      else toast.error(e?.data?.message ?? 'Failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Receptionists" description={`${data?.total ?? 0} receptionists`}>
        <Button size="sm" onClick={() => setIsOpen(true)}><Plus className="h-4 w-4 mr-1" /> Add Receptionist</Button>
      </PageHeader>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[1,2,3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
      ) : !data?.data.length ? (
        <EmptyState icon={UserCog} title="No receptionists">
          <Button size="sm" onClick={() => setIsOpen(true)}>Add Receptionist</Button>
        </EmptyState>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.data.map((u) => (
            <Card key={u.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <Avatar className="h-10 w-10"><AvatarFallback className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">{getInitials(u.name)}</AvatarFallback></Avatar>
                <div>
                  <p className="font-medium text-sm">{u.name}</p>
                  <p className="text-xs text-muted-foreground">{u.mobile}</p>
                  {u.email && <p className="text-xs text-muted-foreground">{u.email}</p>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Receptionist</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField label="Full Name" error={errors.name?.message} required>
              <Input {...register('name')} />
            </FormField>
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground">+91</span>
              <Input {...register('mobile')} placeholder="9876543210" maxLength={10} inputMode="numeric" className="rounded-l-none" />
            </div>
            {errors.mobile && <p className="text-xs text-destructive">{errors.mobile.message}</p>}
            <FormField label="Email (optional)" error={errors.email?.message}>
              <Input {...register('email')} type="email" />
            </FormField>
            <div className="flex gap-3 justify-end pt-2">
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit" loading={isCreating}>Add</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
