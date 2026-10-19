import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/common/FormField';
import { useAppDispatch } from '@/app/hooks';
import {
  useActivateStaffAccountMutation,
  useSendStaffActivationOtpMutation,
} from '@/api/authApi';
import {
  sendOtpSchema,
  staffActivationSchema,
  type SendOtpFormData,
  type StaffActivationFormData,
} from '@/schemas';
import { setCredentials } from './authSlice';

export default function StaffActivationPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [step, setStep] = useState<'mobile' | 'activate'>('mobile');
  const [mobileNumber, setMobileNumber] = useState('');
  const [devOtp, setDevOtp] = useState<string>();
  const [resendTimer, setResendTimer] = useState(0);
  const [sendOtp, { isLoading: isSending }] = useSendStaffActivationOtpMutation();
  const [activateAccount, { isLoading: isActivating }] = useActivateStaffAccountMutation();

  const mobileForm = useForm<SendOtpFormData>({ resolver: zodResolver(sendOtpSchema) });
  const activationForm = useForm<StaffActivationFormData>({ resolver: zodResolver(staffActivationSchema) });

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = window.setTimeout(() => setResendTimer((current) => current - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendTimer]);

  const requestOtp = async (number: string) => {
    try {
      const response = await sendOtp({ mobileNumber: number }).unwrap();
      const payload = 'data' in response ? response.data : response;
      setMobileNumber(number);
      setDevOtp(payload.devOtp);
      setResendTimer(payload.resendAvailableInSeconds ?? 60);
      setStep('activate');
      toast.success('If this is an eligible staff account, an activation code has been sent.');
    } catch (error: unknown) {
      const message = (error as { data?: { message?: string | string[] } })?.data?.message;
      toast.error(Array.isArray(message) ? message.join(', ') : message ?? 'Could not request an activation code');
    }
  };

  const handleActivate = async (values: StaffActivationFormData) => {
    try {
      const response = await activateAccount({
        mobileNumber,
        otp: values.otp,
        password: values.password,
      }).unwrap();
      const payload = 'data' in response ? response.data : response;

      dispatch(setCredentials({
        user: payload.user,
        tokens: {
          accessToken: payload.accessToken,
          refreshToken: payload.refreshToken,
        },
      }));
      toast.success('Account activated');
      navigate(payload.user.role === 'DOCTOR' ? '/app/doctor/dashboard' : '/app/receptionist/dashboard', { replace: true });
    } catch (error: unknown) {
      const message = (error as { data?: { message?: string | string[] } })?.data?.message;
      toast.error(Array.isArray(message) ? message.join(', ') : message ?? 'Could not activate this account');
    }
  };

  const handleResend = () => {
    if (resendTimer === 0 && !isSending) void requestOtp(mobileNumber);
  };

  const changeMobile = () => {
    setStep('mobile');
    setDevOtp(undefined);
    setResendTimer(0);
    activationForm.reset();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-muted/30">
      <div className="w-full max-w-md space-y-7 bg-card border border-border rounded-2xl p-8 shadow-sm">
        <div className="flex items-center gap-2">
          <Heart className="h-6 w-6 text-primary" />
          <span className="text-xl font-bold">MediCare</span>
        </div>

        <div>
          <h1 className="text-2xl font-bold">Activate staff account</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {step === 'mobile' ? 'Enter the mobile number registered by your clinic' : `Verify +91 ${mobileNumber} and set your password`}
          </p>
        </div>

        {step === 'mobile' ? (
          <form onSubmit={mobileForm.handleSubmit((data) => requestOtp(data.mobile))} className="space-y-4">
            <FormField label="Mobile number" error={mobileForm.formState.errors.mobile?.message} required>
              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground">+91</span>
                <Input
                  {...mobileForm.register('mobile')}
                  placeholder="9876543210"
                  maxLength={10}
                  inputMode="numeric"
                  className="rounded-l-none"
                  autoFocus
                />
              </div>
            </FormField>
            <Button type="submit" className="w-full gap-2" loading={isSending}>
              Send activation code <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        ) : (
          <form onSubmit={activationForm.handleSubmit(handleActivate)} className="space-y-4">
            {devOtp && (
              <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm">
                Development OTP: <strong className="font-mono">{devOtp}</strong>
              </p>
            )}
            <FormField label="OTP" error={activationForm.formState.errors.otp?.message} required>
              <Input
                {...activationForm.register('otp')}
                placeholder="6-digit code"
                maxLength={6}
                inputMode="numeric"
                autoFocus
              />
            </FormField>
            <FormField label="Create password" error={activationForm.formState.errors.password?.message} required>
              <Input {...activationForm.register('password')} type="password" autoComplete="new-password" />
            </FormField>
            <FormField label="Confirm password" error={activationForm.formState.errors.confirmPassword?.message} required>
              <Input {...activationForm.register('confirmPassword')} type="password" autoComplete="new-password" />
            </FormField>
            <Button type="submit" className="w-full" loading={isActivating}>
              Activate account
            </Button>
            <div className="flex items-center justify-between text-sm">
              <button type="button" onClick={changeMobile} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-4 w-4" /> Change number
              </button>
              <button
                type="button"
                onClick={handleResend}
                disabled={resendTimer > 0 || isSending}
                className="text-primary hover:underline disabled:opacity-50"
              >
                {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend code'}
              </button>
            </div>
          </form>
        )}

        <p className="text-center text-sm text-muted-foreground">
          <Link to="/login" className="text-primary font-medium hover:underline">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}