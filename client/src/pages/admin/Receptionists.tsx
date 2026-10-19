import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus, UserCog, Pencil, Trash2 } from 'lucide-react';
import { z } from 'zod/v4';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { CardContent } from '@/components/ui/card';
import { AdminListingCard } from '@/components/common/AdminListingCard';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader';
import { FormField } from '@/components/common/FormField';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useGetUsersQuery,
  useCreateReceptionistMutation,
  useUpdateReceptionistMutation,
  useRemoveReceptionistMutation,
} from '@/api/adminApi';
import { getInitials } from '@/utils';
import { mobileSchema } from '@/schemas';
import type { User } from '@/types';

const schema = z.object({
  name: z.string().min(2),
  mobile: mobileSchema,
  email: z.email().optional().or(z.literal('')),
});
type FormData = z.infer<typeof schema>;

export default function AdminReceptionists() {
  const [isOpen, setIsOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userToRemove, setUserToRemove] = useState<User | null>(null);

  const { data, isLoading, refetch } = useGetUsersQuery({ role: 'RECEPTIONIST', limit: 20 });
  const [create, { isLoading: isCreating }] = useCreateReceptionistMutation();
  const [update, { isLoading: isUpdating }] = useUpdateReceptionistMutation();
  const [remove, { isLoading: isRemoving }] = useRemoveReceptionistMutation();

  const { register, handleSubmit, formState: { errors }, reset } = useForm<FormData>({ resolver: zodResolver(schema) });

  const openCreate = () => {
    setEditingUser(null);
    reset();
    setIsOpen(true);
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    reset({
      name: user.name ?? '',
      mobile: user.mobile ?? '',
      email: user.email ?? '',
    });
    setIsOpen(true);
  };

  const onSubmit = async (data: FormData) => {
    try {
      if (editingUser) {
        await update({
          id: editingUser.id,
          fullName: data.name,
          email: data.email || undefined,
        }).unwrap();
        toast.success('Receptionist updated');
      } else {
        await create({
          fullName: data.name,
          mobileNumber: data.mobile,
          email: data.email || undefined,
        }).unwrap();
        toast.success('Receptionist added');
      }
      setIsOpen(false);
      setEditingUser(null);
      reset();
      refetch();
    } catch (err: unknown) {
      const e = err as { data?: { message?: string }; status?: number };
      if (e?.status === 409) toast.error('Mobile or email already registered');
      else toast.error(e?.data?.message ?? 'Failed to save receptionist');
    }
  };

  const confirmRemove = async () => {
    if (!userToRemove) return;
    try {
      await remove(userToRemove.id).unwrap();
      toast.success('Receptionist removed');
      setUserToRemove(null);
      refetch();
    } catch (err: unknown) {
      const e = err as { data?: { message?: string } };
      toast.error(e?.data?.message ?? 'Failed to remove receptionist');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Receptionists" description={`${data?.total ?? 0} receptionists`}>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4 mr-1" /> Add Receptionist
        </Button>
      </PageHeader>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
      ) : !data?.data.length ? (
        <EmptyState icon={UserCog} title="No receptionists">
          <Button size="sm" onClick={openCreate}>Add Receptionist</Button>
        </EmptyState>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.data.map((u) => (
            <AdminListingCard key={u.id}>
              <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
                <div className="flex min-w-0 items-start gap-3">
                  <Avatar className="h-12 w-12 shrink-0">
                    <AvatarFallback className="bg-green-100 font-semibold text-green-800 dark:bg-green-900/30 dark:text-green-400">
                      {getInitials(u.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="truncate text-sm font-semibold text-foreground">{u.name}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">{u.email || u.mobile}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button type="button" size="icon" variant="ghost" title="Edit receptionist" aria-label={`Edit ${u.name}`} onClick={() => openEdit(u)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button type="button" size="icon" variant="ghost" title="Remove receptionist" aria-label={`Remove ${u.name}`} onClick={() => setUserToRemove(u)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border/80 pt-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-muted-foreground">Mobile</p>
                    <p className="mt-1 text-sm font-semibold text-foreground">{u.mobile}</p>
                  </div>
                  <Badge variant={u.isActive ? 'success' : 'secondary'} className="text-xs">
                    {u.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </CardContent>
            </AdminListingCard>
          ))}
        </div>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingUser ? 'Edit Receptionist' : 'Add Receptionist'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField label="Full Name" error={errors.name?.message} required>
              <Input {...register('name')} placeholder="Priya Sharma" />
            </FormField>
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground">+91</span>
              <Input
                {...register('mobile')}
                placeholder="9876543210"
                maxLength={10}
                inputMode="numeric"
                className="rounded-l-none"
                readOnly={!!editingUser}
              />
            </div>
            {errors.mobile && <p className="text-xs text-destructive">{errors.mobile.message}</p>}
            <FormField label="Email (optional)" error={errors.email?.message}>
              <Input {...register('email')} type="email" placeholder="reception@clinic.com" />
            </FormField>
            <div className="flex gap-3 justify-end pt-2">
              <Button type="button" variant="outline" onClick={() => { setIsOpen(false); setEditingUser(null); reset(); }}>Cancel</Button>
              <Button type="submit" loading={isCreating || isUpdating}>
                {editingUser ? 'Save Changes' : 'Add Receptionist'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!userToRemove}
        onOpenChange={(open) => { if (!open && !isRemoving) setUserToRemove(null); }}
        title="Remove receptionist?"
        description={`${userToRemove?.name ?? 'This receptionist'} will be deactivated and removed from staff listings. Existing records will be preserved.`}
        confirmLabel="Remove receptionist"
        onConfirm={() => { void confirmRemove(); }}
        loading={isRemoving}
      />
    </div>
  );
}
