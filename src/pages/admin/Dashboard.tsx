import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Users, FolderOpen, FileText, Briefcase, Calendar, Trophy, Bell, TrendingUp } from 'lucide-react';

interface Stats {
  users: number;
  programs: number;
  posts: number;
  projects: number;
  sessions: number;
  challenges: number;
  opportunities: number;
  events: number;
}

const StatCard = ({ title, value, icon: Icon, description }: { title: string; value: number; icon: React.ComponentType<{ className?: string }>; description?: string }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between pb-2">
      <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      <Icon className="h-4 w-4 text-muted-foreground" />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
      {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
    </CardContent>
  </Card>
);

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    users: 0,
    programs: 0,
    posts: 0,
    projects: 0,
    sessions: 0,
    challenges: 0,
    opportunities: 0,
    events: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [
          { count: users },
          { count: programs },
          { count: posts },
          { count: projects },
          { count: sessions },
          { count: challenges },
          { count: opportunities },
          { count: events },
        ] = await Promise.all([
          supabase.from('profiles').select('*', { count: 'exact', head: true }),
          supabase.from('programs').select('*', { count: 'exact', head: true }),
          supabase.from('posts').select('*', { count: 'exact', head: true }),
          supabase.from('projects').select('*', { count: 'exact', head: true }),
          supabase.from('sessions').select('*', { count: 'exact', head: true }),
          supabase.from('challenges').select('*', { count: 'exact', head: true }),
          supabase.from('opportunities').select('*', { count: 'exact', head: true }),
          supabase.from('events').select('*', { count: 'exact', head: true }),
        ]);

        setStats({
          users: users || 0,
          programs: programs || 0,
          posts: posts || 0,
          projects: projects || 0,
          sessions: sessions || 0,
          challenges: challenges || 0,
          opportunities: opportunities || 0,
          events: events || 0,
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <AdminLayout title="Dashboard">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Welcome back!</h2>
          <p className="text-muted-foreground">Here's an overview of your community platform.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Users" value={stats.users} icon={Users} description="Registered participants" />
          <StatCard title="Programs" value={stats.programs} icon={FolderOpen} description="Active programs" />
          <StatCard title="Posts" value={stats.posts} icon={FileText} description="Published content" />
          <StatCard title="Projects" value={stats.projects} icon={Briefcase} description="Community projects" />
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Sessions" value={stats.sessions} icon={Calendar} description="Scheduled sessions" />
          <StatCard title="Challenges" value={stats.challenges} icon={Trophy} description="Active challenges" />
          <StatCard title="Opportunities" value={stats.opportunities} icon={TrendingUp} description="Available opportunities" />
          <StatCard title="Events" value={stats.events} icon={Bell} description="Upcoming events" />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest actions across the platform</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground text-center py-8">
                No recent activity to display
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common administrative tasks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <QuickActionButton icon={FolderOpen} label="Create New Program" href="/admin/programs" />
              <QuickActionButton icon={FileText} label="Create New Post" href="/admin/posts" />
              <QuickActionButton icon={Calendar} label="Schedule Session" href="/admin/sessions" />
              <QuickActionButton icon={Trophy} label="Create Challenge" href="/admin/challenges" />
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}

function QuickActionButton({ icon: Icon, label, href }: { icon: React.ComponentType<{ className?: string }>; label: string; href: string }) {
  return (
    <a 
      href={href}
      className="flex items-center gap-3 p-3 rounded-lg border hover:bg-accent transition-colors"
    >
      <Icon className="h-4 w-4 text-primary" />
      <span className="text-sm font-medium">{label}</span>
    </a>
  );
}
