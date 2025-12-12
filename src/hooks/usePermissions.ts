import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

export type AppRole = 'admin' | 'organizer' | 'participant';

export const ADMIN_MODULES = [
  { id: 'programs', label: 'Programs' },
  { id: 'users', label: 'Users' },
  { id: 'sessions', label: 'Sessions' },
  { id: 'posts', label: 'Posts & Feed' },
  { id: 'projects', label: 'Projects' },
  { id: 'opportunities', label: 'Opportunities' },
  { id: 'challenges', label: 'Challenges' },
  { id: 'events', label: 'Events' },
  { id: 'surveys', label: 'Surveys' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'moderation', label: 'Moderation' },
  { id: 'analytics', label: 'Analytics' },
] as const;

export type ModuleId = typeof ADMIN_MODULES[number]['id'];

interface Permissions {
  role: AppRole | null;
  modules: string[];
  isAdmin: boolean;
  isOrganizer: boolean;
  loading: boolean;
  hasModuleAccess: (moduleId: string) => boolean;
}

export function usePermissions(): Permissions {
  const { user } = useAuth();
  const [role, setRole] = useState<AppRole | null>(null);
  const [modules, setModules] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setRole(null);
      setModules([]);
      setLoading(false);
      return;
    }

    const fetchPermissions = async () => {
      try {
        // Fetch all user roles (user may have multiple)
        const { data: rolesData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id);

        // Determine highest role: admin > organizer > participant
        const roles = rolesData?.map(r => r.role as AppRole) || [];
        let userRole: AppRole = 'participant';
        if (roles.includes('admin')) {
          userRole = 'admin';
        } else if (roles.includes('organizer')) {
          userRole = 'organizer';
        }
        setRole(userRole);

        // If organizer, fetch module permissions
        if (userRole === 'organizer') {
          const { data: permData } = await supabase
            .from('organizer_permissions')
            .select('module')
            .eq('user_id', user.id);

          setModules(permData?.map(p => p.module) || []);
        } else if (userRole === 'admin') {
          // Admins have access to all modules
          setModules(ADMIN_MODULES.map(m => m.id));
        } else {
          setModules([]);
        }
      } catch (error) {
        console.error('Error fetching permissions:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPermissions();
  }, [user]);

  const hasModuleAccess = (moduleId: string): boolean => {
    if (role === 'admin') return true;
    if (role === 'organizer') return modules.includes(moduleId);
    return false;
  };

  return {
    role,
    modules,
    isAdmin: role === 'admin',
    isOrganizer: role === 'organizer',
    loading,
    hasModuleAccess,
  };
}
