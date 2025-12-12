import { ReactNode } from 'react';
import { BottomNav } from './BottomNav';

interface AppLayoutProps {
  children: ReactNode;
  hideBottomNav?: boolean;
}

export function AppLayout({ children, hideBottomNav = false }: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <main className={hideBottomNav ? '' : 'pb-20'}>
        {children}
      </main>
      {!hideBottomNav && <BottomNav />}
    </div>
  );
}
