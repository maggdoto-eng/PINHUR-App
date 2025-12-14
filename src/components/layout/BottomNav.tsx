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
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border safe-area-bottom">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-2">
        {mainNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className="flex flex-col items-center justify-center flex-1 py-2 text-muted-foreground transition-colors"
            activeClassName="text-primary"
            end={item.to === '/'}
          >
            {({ isActive }: { isActive: boolean }) => (
              <>
                <item.icon className={cn("h-5 w-5 mb-1", isActive && "text-primary")} />
                <span className={cn("text-xs font-medium", isActive && "text-primary")}>{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
        
        {/* Upcoming Popover */}
        <Popover open={upcomingOpen} onOpenChange={setUpcomingOpen}>
          <PopoverTrigger asChild>
            <button 
              className="flex flex-col items-center justify-center flex-1 py-2 text-muted-foreground/50 transition-colors"
              disabled={isParticipant}
            >
              <ChevronUp className="h-5 w-5 mb-1" />
              <span className="text-xs font-medium">Upcoming</span>
            </button>
          </PopoverTrigger>
          {!isParticipant && (
            <PopoverContent className="w-48 p-2" align="center" side="top">
              <div className="space-y-1">
                {upcomingItems.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setUpcomingOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-accent transition-colors text-muted-foreground/60"
                  >
                    <item.icon className="h-4 w-4" />
                    <span className="text-sm">{item.label}</span>
                  </Link>
                ))}
              </div>
            </PopoverContent>
          )}
        </Popover>
      </div>
    </nav>
  );
}
