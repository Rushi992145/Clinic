import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod/v4';
import { Send, Bell } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormField } from '@/components/common/FormField';
import { PageHeader } from '@/components/common/PageHeader';
import { useSendAdminNotificationMutation } from '@/api/adminApi';

const notifSchema = z.object({
  title: z.string().min(2),
  message: z.string().min(5),
  targetRole: z.string().optional(),
});
type NotifForm = z.infer<typeof notifSchema>;

export default function AdminSettings() {
  const [sendNotification, { isLoading }] = useSendAdminNotificationMutation();

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<NotifForm>({
    resolver: zodResolver(notifSchema),
  });

  const onSubmit = async (data: NotifForm) => {
    try {
      await sendNotification({
        title: data.title,
        message: data.message,
        targetRole: data.targetRole && data.targetRole !== 'all' ? data.targetRole : undefined,
      }).unwrap();
      toast.success('Notification sent');
      reset();
    } catch {
      toast.error('Failed to send notification');
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader title="Settings" description="System configuration and notifications" />

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Bell className="h-4 w-4" /> Send Broadcast Notification
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField label="Title" error={errors.title?.message} required>
              <Input {...register('title')} placeholder="Important update" />
            </FormField>
            <FormField label="Message" error={errors.message?.message} required>
              <Textarea {...register('message')} placeholder="Your notification message..." rows={3} />
            </FormField>
            <FormField label="Target Audience">
              <Select onValueChange={(v) => setValue('targetRole', v)}>
                <SelectTrigger><SelectValue placeholder="All users" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Users</SelectItem>
                  <SelectItem value="PATIENT">Patients Only</SelectItem>
                  <SelectItem value="DOCTOR">Doctors Only</SelectItem>
                  <SelectItem value="RECEPTIONIST">Receptionists Only</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <Button type="submit" loading={isLoading} className="gap-2">
              <Send className="h-4 w-4" /> Send Notification
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
