import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Calendar, Users, Stethoscope, FileText, ClipboardList, Bell,
  User, Settings, LogOut, ChevronLeft, ChevronRight, Activity, Heart, Building2,
  UserCog, ScrollText, BarChart3, MessageSquare, Clock,
} from 'lucide-react';
import { cn, getInitials } from '@/utils';
import { useAuth } from '@/hooks/useAuth';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { toggleSidebar, setMobileSidebarOpen } from '@/features/ui/uiSlice';
import { logout } from '@/features/auth/authSlice';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useLogoutMutation } from '@/api/authApi';
import type { Role } from '@/types';

type NavItem = { label: string; href: string; icon: React.ElementType; roles?: Role[] };

const NAV_ITEMS: NavItem[] = [
  // Patient
  { label: 'Dashboard', href: '/app/patient/dashboard', icon: LayoutDashboard, roles: ['PATIENT'] },
  { label: 'Find Doctors', href: '/app/patient/doctors', icon: Stethoscope, roles: ['PATIENT'] },
  { label: 'Appointments', href: '/app/patient/appointments', icon: Calendar, roles: ['PATIENT'] },
  { label: 'Prescriptions', href: '/app/patient/prescriptions', icon: FileText, roles: ['PATIENT'] },
  { label: 'Medical Records', href: '/app/patient/records', icon: ClipboardList, roles: ['PATIENT'] },
  { label: 'Reports', href: '/app/patient/reports', icon: BarChart3, roles: ['PATIENT'] },
  // Doctor
  { label: 'Dashboard', href: '/app/doctor/dashboard', icon: LayoutDashboard, roles: ['DOCTOR'] },
  { label: 'Calendar', href: '/app/doctor/calendar', icon: Calendar, roles: ['DOCTOR'] },
  { label: 'Appointments', href: '/app/doctor/appointments', icon: ClipboardList, roles: ['DOCTOR'] },
  { label: 'Patients', href: '/app/doctor/patients', icon: Users, roles: ['DOCTOR'] },
  { label: 'Consultations', href: '/app/doctor/consultations', icon: Stethoscope, roles: ['DOCTOR'] },
  { label: 'Prescriptions', href: '/app/doctor/prescriptions', icon: FileText, roles: ['DOCTOR'] },
  { label: 'My Schedule', href: '/app/doctor/schedule', icon: Clock, roles: ['DOCTOR'] },
  // Receptionist
  { label: 'Dashboard', href: '/app/receptionist/dashboard', icon: LayoutDashboard, roles: ['RECEPTIONIST'] },
  { label: 'Patients', href: '/app/receptionist/patients', icon: Users, roles: ['RECEPTIONIST'] },
  { label: 'Appointments', href: '/app/receptionist/appointments', icon: Calendar, roles: ['RECEPTIONIST'] },
  { label: 'Queue', href: '/app/receptionist/queue', icon: Activity, roles: ['RECEPTIONIST'] },
  { label: 'Doctors', href: '/app/receptionist/doctors', icon: Stethoscope, roles: ['RECEPTIONIST'] },
  // Admin
  { label: 'Dashboard', href: '/app/admin/dashboard', icon: LayoutDashboard, roles: ['ADMIN'] },
  { label: 'Users', href: '/app/admin/users', icon: Users, roles: ['ADMIN'] },
  { label: 'Doctors', href: '/app/admin/doctors', icon: Stethoscope, roles: ['ADMIN'] },
  { label: 'Receptionists', href: '/app/admin/receptionists', icon: UserCog, roles: ['ADMIN'] },
  { label: 'Patients', href: '/app/admin/patients', icon: Heart, roles: ['ADMIN'] },
  { label: 'Specializations', href: '/app/admin/specializations', icon: Activity, roles: ['ADMIN'] },
  { label: 'Clinics', href: '/app/admin/clinics', icon: Building2, roles: ['ADMIN'] },
  { label: 'Appointments', href: '/app/admin/appointments', icon: Calendar, roles: ['ADMIN'] },
  { label: 'Feedback', href: '/app/admin/feedback', icon: MessageSquare, roles: ['ADMIN'] },
  { label: 'Audit Logs', href: '/app/admin/audit-logs', icon: ScrollText, roles: ['ADMIN'] },
  { label: 'Settings', href: '/app/admin/settings', icon: Settings, roles: ['ADMIN'] },
];

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const refreshToken = useAppSelector((s) => s.auth.refreshToken);
  const [logoutMutation] = useLogoutMutation();
  const sidebarOpen = useAppSelector((s) => s.ui.sidebarOpen);
  const mobileSidebarOpen = useAppSelector((s) => s.ui.mobileSidebarOpen);

  const navItems = NAV_ITEMS.filter((item) => !item.roles || (user && item.roles.includes(user.role)));

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await logoutMutation({ refreshToken }).unwrap();
      }
    } catch {
      // Ignore server logout errors and clear the local session anyway.
    } finally {
      dispatch(logout());
      navigate('/login');
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className={cn('flex items-center h-16 px-4 border-b border-border flex-shrink-0', sidebarOpen ? 'justify-between' : 'justify-center')}>
        {sidebarOpen && (
          <Link to="/" className="flex items-center gap-2">
            <Heart className="h-6 w-6 text-primary flex-shrink-0" />
            <span className="font-bold text-lg">MediCare</span>
          </Link>
        )}
        <button
          onClick={() => dispatch(toggleSidebar())}
          className="hidden lg:flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted transition-colors"
        >
          {sidebarOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.href || location.pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              to={item.href}
              onClick={() => dispatch(setMobileSidebarOpen(false))}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                active
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                !sidebarOpen && 'justify-center',
              )}
              title={!sidebarOpen ? item.label : undefined}
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              {sidebarOpen && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-2 space-y-1">
        <Link
          to={user?.role === 'PATIENT' ? '/app/patient/notifications' : `/app/${user?.role?.toLowerCase()}/notifications`}
          onClick={() => dispatch(setMobileSidebarOpen(false))}
          className={cn(
            'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors text-muted-foreground hover:bg-muted hover:text-foreground',
            !sidebarOpen && 'justify-center',
          )}
        >
          <Bell className="h-4 w-4 flex-shrink-0" />
          {sidebarOpen && <span>Notifications</span>}
        </Link>
        <Link
          to={user?.role === 'PATIENT' ? '/app/patient/profile' : `/app/${user?.role?.toLowerCase()}/profile`}
          onClick={() => dispatch(setMobileSidebarOpen(false))}
          className={cn(
            'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors text-muted-foreground hover:bg-muted hover:text-foreground',
            !sidebarOpen && 'justify-center',
          )}
        >
          <User className="h-4 w-4 flex-shrink-0" />
          {sidebarOpen && <span>Profile</span>}
        </Link>

        {sidebarOpen && (
          <>
            <Separator className="my-1" />
            <div className="flex items-center gap-3 px-3 py-2">
              <Avatar className="h-8 w-8">
                <AvatarImage src={user?.avatar} />
                <AvatarFallback className="text-xs">{getInitials(user?.name ?? '')}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user?.name}</p>
                <p className="text-xs text-muted-foreground capitalize">{user?.role?.toLowerCase()}</p>
              </div>
            </div>
          </>
        )}

        <Button
          variant="ghost"
          size={sidebarOpen ? 'sm' : 'icon-sm'}
          className={cn('w-full text-muted-foreground hover:text-destructive hover:bg-destructive/10', !sidebarOpen && 'justify-center')}
          onClick={handleLogout}
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
          {sidebarOpen && <span>Sign Out</span>}
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside
        className={cn(
          'hidden lg:flex fixed inset-y-0 left-0 z-30 flex-col bg-card border-r border-border transition-all duration-200',
          sidebarOpen ? 'w-64' : 'w-16',
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => dispatch(setMobileSidebarOpen(false))}
        />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border flex flex-col lg:hidden transition-transform duration-200',
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {sidebarContent}
      </aside>
    </>
  );
}
