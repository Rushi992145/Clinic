import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { User } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/components/common/FormField';
import { PageHeader } from '@/components/common/PageHeader';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetMyPatientProfileQuery, useUpdateMyProfileMutation } from '@/api/patientApi';
import { patientProfileSchema, type PatientProfileFormData } from '@/schemas';
import { getInitials, BLOOD_GROUPS } from '@/utils';
import { useEffect } from 'react';

export default function PatientProfile() {
  const { data: profile, isLoading } = useGetMyPatientProfileQuery();
  const [updateProfile, { isLoading: isUpdating }] = useUpdateMyProfileMutation();

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<PatientProfileFormData>({
    resolver: zodResolver(patientProfileSchema),
    defaultValues: {
      name: '',
      email: '',
      dateOfBirth: '',
      gender: undefined,
      bloodGroup: '',
      address: '',
      emergencyContact: '',
      medicalHistory: '',
    },
  });

  const responseData = (profile as any)?.data ?? profile ?? {};
  const user = responseData?.user ?? {};
  const patientProfile = responseData?.profile ?? {};

  const toDateInputValue = (value?: string | Date) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return typeof value === 'string' ? value.split('T')[0] : '';
    }
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return localDate.toISOString().split('T')[0];
  };

  useEffect(() => {
    if (!responseData) return;
    reset({
      name: user?.name ?? user?.fullName ?? '',
      email: user?.email ?? '',
      dateOfBirth: toDateInputValue(user?.dateOfBirth),
      gender: (user?.gender as 'MALE' | 'FEMALE' | 'OTHER') ?? undefined,
      bloodGroup: patientProfile?.bloodGroup ?? '',
      address: typeof patientProfile?.address === 'string'
        ? patientProfile.address
        : (patientProfile?.address?.line1 ?? ''),
      emergencyContact: typeof patientProfile?.emergencyContact === 'string'
        ? patientProfile.emergencyContact
        : (patientProfile?.emergencyContact?.mobileNumber ?? user?.mobileNumber ?? user?.mobile ?? ''),
      medicalHistory: patientProfile?.medicalHistory ?? '',
    });
    console.log("bloodGroupValue", bloodGroupValue);
  }, [responseData, user, patientProfile, reset]);

  const onSubmit = async (data: PatientProfileFormData) => {
    try {
      const payload = {
        fullName: data.name,
        email: data.email || undefined,
        dateOfBirth: data.dateOfBirth || undefined,
        gender: data.gender || undefined,
        bloodGroup: data.bloodGroup || undefined,
        address: data.address ? { line1: data.address } : undefined,
        emergencyContact: data.emergencyContact ? { mobileNumber: data.emergencyContact } : undefined,
        medicalHistory: data.medicalHistory || undefined,
      };

      await updateProfile(payload).unwrap();
      toast.success('Profile updated');
    } catch {
      toast.error('Failed to update profile');
    }
  };

  const name = watch('name');
  const genderValue = (watch('gender') ?? (user as any)?.gender ?? '') || '';
  const bloodGroupValue = (watch('bloodGroup') ?? patientProfile?.bloodGroup ?? '') || '';

  if (isLoading) return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader title="My Profile" description="Manage your personal and medical information" />

      <Card>
        <CardContent className="p-6 flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarFallback className="bg-primary/10 text-primary text-lg">{getInitials(name ?? user?.name ?? user?.fullName ?? '')}</AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-semibold">{name || user?.name || user?.fullName}</h3>
            <p className="text-sm text-muted-foreground">{user?.mobile ?? user?.mobileNumber}</p>
          </div>
        </CardContent>
      </Card>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><User className="h-4 w-4" /> Personal Information</CardTitle></CardHeader>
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
              <FormField label="Date of Birth" error={errors.dateOfBirth?.message}>
                <Input {...register('dateOfBirth')} type="date" />
              </FormField>
              <FormField label="Gender">
                <select
                  value={genderValue || ''}
                  onChange={(e) => setValue('gender', e.target.value as 'MALE' | 'FEMALE' | 'OTHER')}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <option value="">Select gender</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </FormField>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="Blood Group">
                <select
                  value={bloodGroupValue || ''}
                  onChange={(e) => setValue('bloodGroup', e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <option value="">Select blood group</option>
                  {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                </select>
              </FormField>
              <FormField label="Emergency Contact">
                <Input {...register('emergencyContact')} placeholder="+91 98765 43210" />
              </FormField>
            </div>
            <FormField label="Address">
              <Textarea {...register('address')} placeholder="Your address..." rows={2} />
            </FormField>
            <FormField label="Medical History">
              <Textarea {...register('medicalHistory')} placeholder="Known conditions, allergies, past surgeries..." rows={3} />
            </FormField>
          </CardContent>
        </Card>

        <Button type="submit" loading={isUpdating}>Save Changes</Button>
      </form>
    </div>
  );
}
