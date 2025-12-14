import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  FileText, 
  FolderOpen, 
  Briefcase, 
  CalendarDays,
  ClipboardList,
  Trophy,
  Bell,
  Shield,
  BarChart3,
  Settings,
  LogOut,
  ChevronDown,
  FileCheck
} from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';

const mainItems = [
  { title: 'Dashboard', url: '/admin/dashboard', icon: LayoutDashboard, moduleId: 'dashboard' },
  { title: 'Programs', url: '/admin/programs', icon: FolderOpen, moduleId: 'programs' },
  { title: 'Reports', url: '/admin/reports', icon: FileCheck, moduleId: 'programs' },
  { title: 'Users', url: '/admin/users', icon: Users, moduleId: 'users' },
];

const contentItems = [
  { title: 'Sessions', url: '/admin/sessions', icon: Calendar, moduleId: 'sessions' },
  { title: 'Posts & Feed', url: '/admin/posts', icon: FileText, moduleId: 'posts' },
  { title: 'Projects', url: '/admin/projects', icon: Briefcase, moduleId: 'projects' },
  { title: 'Events', url: '/admin/events', icon: CalendarDays, moduleId: 'events' },
];

const engagementItems = [
  { title: 'Opportunities', url: '/admin/opportunities', icon: Briefcase, moduleId: 'opportunities' },
  { title: 'Challenges', url: '/admin/challenges', icon: Trophy, moduleId: 'challenges' },
  { title: 'Surveys & Polls', url: '/admin/surveys', icon: ClipboardList, moduleId: 'surveys' },
];

const systemItems = [
  { title: 'Notifications', url: '/admin/notifications', icon: Bell, moduleId: 'notifications' },
  { title: 'Moderation', url: '/admin/moderation', icon: Shield, moduleId: 'moderation' },
  { title: 'Analytics', url: '/admin/analytics', icon: BarChart3, moduleId: 'analytics' },
  { title: 'Settings', url: '/admin/settings', icon: Settings, moduleId: 'settings', adminOnly: true },
];

interface NavItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  moduleId: string;
  adminOnly?: boolean;
}

interface NavGroupProps {
  label: string;
  items: NavItem[];
  defaultOpen?: boolean;
}

const NavGroup = ({ label, items, defaultOpen = true }: NavGroupProps) => {
  const location = useLocation();
  const { state } = useSidebar();
  const { isAdmin, hasModuleAccess } = usePermissions();
  const collapsed = state === 'collapsed';

  // Filter items based on permissions
  const accessibleItems = items.filter(item => {
    if (item.adminOnly && !isAdmin) return false;
    if (item.moduleId === 'dashboard') return true;
    return isAdmin || hasModuleAccess(item.moduleId);
  });

  // Don't render the group if no items are accessible
  if (accessibleItems.length === 0) return null;

  const isActive = accessibleItems.some(item => location.pathname === item.url);

  return (
    <Collapsible defaultOpen={defaultOpen || isActive} className="group/collapsible">
      <SidebarGroup>
        <CollapsibleTrigger asChild>
          <SidebarGroupLabel className="cursor-pointer hover:bg-sidebar-accent/50 rounded-md px-2 py-1 flex items-center justify-between">
            {!collapsed && <span>{label}</span>}
            {!collapsed && <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]/collapsible:rotate-180" />}
          </SidebarGroupLabel>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarGroupContent>
            <SidebarMenu>
              {accessibleItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.url} 
                      end={item.url === '/admin/dashboard'}
                      className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-sidebar-accent/50 transition-colors"
                      activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  );
};

export function AdminSidebar() {
  const { signOut } = useAuth();
  const { state } = useSidebar();
  const { isAdmin } = usePermissions();
  const collapsed = state === 'collapsed';

  return (
    <Sidebar collapsible="icon" className="border-r">
      <SidebarHeader className="border-b px-4 py-3">
        <div className={cn("flex items-center gap-2", collapsed && "justify-center")}>
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">A</span>
          </div>
          {!collapsed && <span className="font-semibold text-lg">Admin Console</span>}
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 py-2">
        <NavGroup label="Overview" items={mainItems} />
        <NavGroup label="Content" items={contentItems} />
        <NavGroup label="Engagement" items={engagementItems} />
        <NavGroup label="System" items={systemItems} />
      </SidebarContent>

      <SidebarFooter className="border-t p-2">
        <Button 
          variant="ghost" 
          className={cn("w-full justify-start gap-3", collapsed && "justify-center")}
          onClick={signOut}
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>Sign Out</span>}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
