import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Heart, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/common/FormField';
import { useSendOtpMutation, useVerifyOtpMutation } from '@/api/authApi';
import { useAppDispatch } from '@/app/hooks';
import { setCredentials } from './authSlice';
import { registerSchema, sendOtpSchema, type RegisterFormData, type SendOtpFormData } from '@/schemas';
import type { AuthResponse } from '@/types';
import { useAuth } from '@/hooks/useAuth';

export default function RegisterPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAuth();
  const [step, setStep] = useState<'mobile' | 'details'>('mobile');
  const [resendTimer, setResendTimer] = useState(0);

  const [sendOtp, { isLoading: isSending }] = useSendOtpMutation();
  const [verifyOtp, { isLoading: isRegistering }] = useVerifyOtpMutation();

  useEffect(() => {
    if (isAuthenticated) navigate('/app/patient/dashboard', { replace: true });
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  const mobileForm = useForm<SendOtpFormData>({ resolver: zodResolver(sendOtpSchema) });

  const regForm = useForm<RegisterFormData>({ resolver: zodResolver(registerSchema) });

  const handleSendOtp = async (data: SendOtpFormData) => {
    try {
      await sendOtp({ mobileNumber: data.mobile }).unwrap();
      regForm.setValue('mobile', data.mobile);
      setStep('details');
      setResendTimer(60);
      toast.success('OTP sent to your mobile');
    } catch (err: unknown) {
      const e = err as { data?: { message?: string } };
      toast.error(e?.data?.message ?? 'Failed to send OTP');
    }
  };

  const handleRegister = async (data: RegisterFormData) => {
    try {
      const response = await verifyOtp({
        mobileNumber: data.mobile,
        otp: data.otp,
        fullName: data.name,
        username: data.username,
        email: data.email || undefined,
        password: data.password,
      }).unwrap();
      const payload = 'data' in response ? response.data : response;
      dispatch(
        setCredentials({
          user: payload.user,
          tokens: {
            accessToken: payload.accessToken,
            refreshToken: payload.refreshToken,
          },
        }),
      );
      toast.success(`Welcome to MediCare, ${payload.user.name}!`);
    } catch (err: unknown) {
      const e = err as { data?: { message?: string }; status?: number };
      if (e?.status === 409) {
        const message = e?.data?.message ?? '';
        if (message.toLowerCase().includes('username')) {
          toast.error('Username already taken. Please choose another one.');
          return;
        }
        toast.error('Mobile already registered. Please sign in.');
        navigate('/login');
        return;
      }
      toast.error(e?.data?.message ?? 'Registration failed');
    }
  };

  const mobile = regForm.watch('mobile');

  const handleResend = async () => {
    if (resendTimer > 0 || !mobile) return;
    try {
      await sendOtp({ mobileNumber: mobile }).unwrap();
      setResendTimer(60);
      toast.success('OTP resent');
    } catch {
      toast.error('Failed to resend OTP');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-muted/30">
      <div className="w-full max-w-md space-y-8 bg-card border border-border rounded-2xl p-8 shadow-sm">
        <div className="flex items-center gap-2">
          <Heart className="h-6 w-6 text-primary" />
          <span className="text-xl font-bold">MediCare</span>
        </div>

        <div>
          <h2 className="text-2xl font-bold">Create account</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {step === 'mobile' ? 'Enter your mobile to get started' : 'Complete your profile'}
          </p>
        </div>

        {step === 'mobile' ? (
          <form onSubmit={mobileForm.handleSubmit(handleSendOtp)} className="space-y-4">
            <FormField label="Mobile Number" error={mobileForm.formState.errors.mobile?.message} required>
              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground">
                  +91
                </span>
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
              Send OTP <ArrowRight className="h-4 w-4" />
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Already registered?{' '}
              <Link to="/login" className="text-primary font-medium hover:underline">
                Sign in
              </Link>
            </p>
          </form>
        ) : (
          <form onSubmit={regForm.handleSubmit(handleRegister)} className="space-y-4">
            <FormField label="Full Name" error={regForm.formState.errors.name?.message} required>
              <Input {...regForm.register('name')} placeholder="Priya Sharma" autoFocus />
            </FormField>
            <FormField label="Username" error={regForm.formState.errors.username?.message} required>
              <Input {...regForm.register('username')} placeholder="priya" />
            </FormField>
            <FormField label="Email" error={regForm.formState.errors.email?.message}>
              <Input {...regForm.register('email')} type="email" placeholder="priya@example.com" />
            </FormField>
            <FormField label="Password" error={regForm.formState.errors.password?.message} required>
              <Input {...regForm.register('password')} type="password" placeholder="At least 8 characters" />
            </FormField>
            <FormField label="OTP" error={regForm.formState.errors.otp?.message} required hint={`Sent to +91 ${mobile}`}>
              <Input
                {...regForm.register('otp')}
                placeholder="123456"
                maxLength={6}
                inputMode="numeric"
                className="text-center text-xl tracking-widest font-mono"
              />
            </FormField>
            <Button type="submit" className="w-full" loading={isRegistering}>
              Create Account
            </Button>
            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={() => setStep('mobile')}
                className="text-muted-foreground hover:text-foreground"
              >
                ← Change number
              </button>
              <button
                type="button"
                onClick={handleResend}
                disabled={resendTimer > 0 || isSending}
                className="text-primary hover:underline disabled:opacity-50"
              >
                {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
