import { useState } from 'react';
import { Home, Calendar, User, ChevronUp, Briefcase, FolderKanban, Trophy } from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/hooks/usePermissions';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Link } from 'react-router-dom';

const mainNavItems = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/programs', icon: Calendar, label: 'Programs' },
  { to: '/opportunities', icon: Briefcase, label: 'Opportunities' },
  { to: '/projects', icon: FolderKanban, label: 'Projects' },
  { to: '/profile', icon: User, label: 'Profile' },
];

const upcomingItems = [
  { to: '/opportunities', icon: Briefcase, label: 'Opportunities' },
  { to: '/projects', icon: FolderKanban, label: 'Projects' },
  { to: '/challenges', icon: Trophy, label: 'Challenges' },
];

export function BottomNav() {
  const { role } = usePermissions();
  const [upcomingOpen, setUpcomingOpen] = useState(false);
  const isParticipant = role === 'participant' || role === null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 border-t border-border backdrop-blur supports-[backdrop-filter]:bg-card/80 safe-area-bottom shadow-lg">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-2">
        {mainNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className="group flex flex-col items-center justify-center flex-1 py-2 text-muted-foreground transition-colors"
            activeClassName="text-primary"
            end={item.to === '/'}
            onClick={async () => {
              try {
                const mod = await import('@capacitor/haptics');
                // @ts-ignore
                await mod.Haptics.impact({ style: 'light' });
              } catch {}
            }}
          >
            {({ isActive }: { isActive: boolean }) => (
              <>
                <item.icon className={cn("h-6 w-6 mb-0.5 transition-transform duration-150", isActive ? "text-primary" : "group-active:scale-95")}/>
                <span className={cn("text-[13px] font-medium", isActive && "text-primary")}>{item.label}</span>
                <div className={cn("mt-1 h-0.5 w-6 rounded-full transition-colors", isActive ? "bg-primary" : "bg-transparent")} />
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
