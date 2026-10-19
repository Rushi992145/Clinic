import { Outlet } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { useAppSelector } from '@/app/hooks';
import { useSocket } from '@/hooks/useSocket';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/utils';
import PatientAgentChat from '@/components/common/PatientAgentChat';

export default function AppLayout() {
  useSocket();
  useTheme();
  const sidebarOpen = useAppSelector((s) => s.ui.sidebarOpen);
  const userRole = useAppSelector((s) => s.auth.user?.role);

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      <div className={cn('flex-1 flex flex-col min-w-0 transition-all duration-200', sidebarOpen ? 'lg:ml-64' : 'lg:ml-16')}>
        <Topbar />
        <main className="flex-1 p-4 md:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
      <Toaster richColors position="top-right" />
      {userRole === 'PATIENT' && <PatientAgentChat />}
    </div>
  );
}
