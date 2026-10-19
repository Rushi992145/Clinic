import { useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Heart, Phone, Shield, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/common/FormField';
import { useLoginMutation } from '@/api/authApi';
import { useAppDispatch } from '@/app/hooks';
import { setCredentials } from './authSlice';
import { loginSchema, type LoginFormData } from '@/schemas';
import { useAuth } from '@/hooks/useAuth';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { isAuthenticated, user } = useAuth();
  const [login, { isLoading: isLoggingIn }] = useLoginMutation();

  useEffect(() => {
    if (isAuthenticated && user) {
      const from = (location.state as { from?: string })?.from;
      const roleHome: Record<string, string> = {
        PATIENT: '/app/patient/dashboard',
        DOCTOR: '/app/doctor/dashboard',
        RECEPTIONIST: '/app/receptionist/dashboard',
        ADMIN: '/app/admin/dashboard',
      };
      navigate(from ?? roleHome[user.role] ?? '/', { replace: true });
    }
  }, [isAuthenticated, user, navigate, location]);

  const loginForm = useForm<LoginFormData>({ resolver: zodResolver(loginSchema) });

  const handleLogin = async (data: LoginFormData) => {
    try {
      const response = await login({ identifier: data.identifier, password: data.password }).unwrap();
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
      toast.success(`Welcome back, ${payload.user.name}!`);
    } catch (err: unknown) {
      const e = err as { data?: { message?: string }; status?: number };
      if (e?.status === 404) {
        toast.error('Account not found. Please create one first.');
        navigate('/register');
      } else {
        toast.error(e?.data?.message ?? 'Invalid username/email or password');
      }
    }
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-primary relative overflow-hidden flex-col justify-between p-12">
        <div>
          <div className="flex items-center gap-2 text-primary-foreground">
            <Heart className="h-8 w-8" />
            <span className="text-2xl font-bold">MediCare</span>
          </div>
        </div>
        <div className="text-primary-foreground space-y-4">
          <h1 className="text-4xl font-bold leading-tight">Your health,<br />our priority.</h1>
          <p className="text-primary-foreground/80 text-lg">
            Access your appointments, prescriptions, and medical records securely from anywhere.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-4">
            {[
              { icon: Shield, text: 'Secure & Private' },
              { icon: Phone, text: 'OTP Authentication' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-2 bg-primary-foreground/10 rounded-lg px-3 py-2">
                <Icon className="h-4 w-4" />
                <span className="text-sm">{text}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full bg-primary-foreground/5" />
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-primary-foreground/5" />
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-8">
          <div className="flex items-center gap-2 lg:hidden">
            <Heart className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold">MediCare</span>
          </div>

          <div>
            <h2 className="text-2xl font-bold">Sign in</h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Use your username or email and password
            </p>
          </div>

          <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4">
            <FormField label="Username or Email" error={loginForm.formState.errors.identifier?.message} required>
              <Input
                {...loginForm.register('identifier')}
                placeholder="priya or priya@example.com"
                autoFocus
              />
            </FormField>
            <FormField label="Password" error={loginForm.formState.errors.password?.message} required>
              <Input
                {...loginForm.register('password')}
                type="password"
                placeholder="Enter your password"
              />
            </FormField>
            <Button type="submit" className="w-full gap-2" loading={isLoggingIn}>
              Sign In <ArrowRight className="h-4 w-4" />
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Staff member?{' '}
              <Link to="/activate-staff" className="text-primary font-medium hover:underline">
                Activate your account
              </Link>
            </p>
            <p className="text-center text-sm text-muted-foreground">
              New patient?{' '}
              <Link to="/register" className="text-primary font-medium hover:underline">
                Create account
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
