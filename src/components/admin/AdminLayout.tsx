import { ReactNode, useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';
import { SidebarProvider, SidebarTrigger, SidebarInset } from '@/components/ui/sidebar';
import { AdminSidebar } from './AdminSidebar';
import { Loader2, Menu, ShieldX } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AdminLayoutProps {
  children: ReactNode;
  title?: string;
  moduleId?: string;
}

export function AdminLayout({ children, title, moduleId }: AdminLayoutProps) {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, isOrganizer, hasModuleAccess, loading: permLoading } = usePermissions();
  const navigate = useNavigate();
  const location = useLocation();

  // Derive module from path if not provided
  const currentModule = moduleId || location.pathname.split('/admin/')[1]?.split('/')[0] || 'dashboard';

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/admin');
    }
  }, [user, authLoading, navigate]);

  const loading = authLoading || permLoading;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Check if user has admin access at all
  const hasAdminAccess = isAdmin || isOrganizer;

  if (!hasAdminAccess) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-4">
        <ShieldX className="h-16 w-16 text-muted-foreground" />
        <h1 className="text-2xl font-bold">Access Denied</h1>
        <p className="text-muted-foreground">You don't have permission to access the admin console.</p>
        <Button onClick={() => navigate('/')}>Go to Home</Button>
      </div>
    );
  }

  // Check if organizer has access to this specific module
  const canAccessModule = isAdmin || currentModule === 'dashboard' || hasModuleAccess(currentModule);

  if (!canAccessModule) {
    return (
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-background">
          <AdminSidebar />
          <SidebarInset className="flex-1">
            <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background px-4">
              <SidebarTrigger>
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                </Button>
              </SidebarTrigger>
              {title && <h1 className="text-lg font-semibold">{title}</h1>}
            </header>
            <main className="flex-1 p-6">
              <div className="flex flex-col items-center justify-center py-12 gap-4">
                <ShieldX className="h-12 w-12 text-muted-foreground" />
                <h2 className="text-xl font-semibold">Module Not Accessible</h2>
                <p className="text-muted-foreground text-center max-w-md">
                  You don't have permission to access this module. Contact an admin to request access.
                </p>
                <Button variant="outline" onClick={() => navigate('/admin')}>
                  Go to Dashboard
                </Button>
              </div>
            </main>
          </SidebarInset>
        </div>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AdminSidebar />
        <SidebarInset className="flex-1">
          <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background px-4">
            <SidebarTrigger>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SidebarTrigger>
            {title && <h1 className="text-lg font-semibold">{title}</h1>}
          </header>
          <main className="flex-1 p-6">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
