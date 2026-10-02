import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { FormField } from '@/components/common/FormField';
import { PageHeader } from '@/components/common/PageHeader';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetMyDoctorProfileQuery, useUpdateDoctorProfileMutation } from '@/api/doctorApi';
import { doctorProfileSchema, type DoctorProfileFormData } from '@/schemas';
import { getInitials } from '@/utils';

export default function DoctorProfile() {
  const { data: profile, isLoading } = useGetMyDoctorProfileQuery();
  const [updateProfile, { isLoading: isUpdating }] = useUpdateDoctorProfileMutation();

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<DoctorProfileFormData, unknown, DoctorProfileFormData>({
    resolver: zodResolver(doctorProfileSchema) as never,
  });

  useEffect(() => {
    if (profile) {
      reset({
        name: profile.user?.name ?? '',
        email: profile.user?.email ?? '',
        qualification: profile.qualification ?? '',
        experience: profile.experience ?? 0,
        bio: profile.bio ?? '',
        consultationFee: profile.consultationFee ?? 0,
        isAvailable: profile.isAvailable,
      });
    }
  }, [profile, reset]);

  const onSubmit = async (data: DoctorProfileFormData) => {
    try {
      await updateProfile(data).unwrap();
      toast.success('Profile updated');
    } catch {
      toast.error('Update failed');
    }
  };

  const name = watch('name');
  const isAvailable = watch('isAvailable');

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-64 rounded-xl" /></div>;

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader title="My Profile" />

      <Card>
        <CardContent className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="bg-primary/10 text-primary text-lg">{getInitials(name ?? '')}</AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-semibold">Dr. {name}</h3>
              <p className="text-sm text-muted-foreground">{profile?.specialization?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="available">Available</Label>
            <Switch
              id="available"
              checked={isAvailable ?? false}
              onCheckedChange={(v) => setValue('isAvailable', v)}
            />
          </div>
        </CardContent>
      </Card>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Professional Information</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="Full Name" error={errors.name?.message} required>
                <Input {...register('name')} />
              </FormField>
              <FormField label="Email" error={errors.email?.message}>
                <Input {...register('email')} type="email" />
              </FormField>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="Qualification" error={errors.qualification?.message} required>
                <Input {...register('qualification')} placeholder="MBBS, MD Cardiology" />
              </FormField>
              <FormField label="Experience (years)" error={errors.experience?.message} required>
                <Input {...register('experience')} type="number" min={0} />
              </FormField>
            </div>
            <FormField label="Consultation Fee (₹)" error={errors.consultationFee?.message} required>
              <Input {...register('consultationFee')} type="number" min={0} />
            </FormField>
            <FormField label="Bio">
              <Textarea {...register('bio')} placeholder="Tell patients about your expertise and experience..." rows={4} />
            </FormField>
          </CardContent>
        </Card>

        <Button type="submit" loading={isUpdating}>Save Profile</Button>
      </form>
    </div>
  );
}
