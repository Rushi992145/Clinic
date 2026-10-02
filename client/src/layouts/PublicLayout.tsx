import { Outlet } from 'react-router-dom';
import { Toaster } from 'sonner';
import PublicNav from './PublicNav';
import PublicFooter from './PublicFooter';

export default function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PublicNav />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
      <Toaster richColors position="top-right" />
    </div>
  );
}
