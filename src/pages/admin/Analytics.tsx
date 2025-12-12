import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Users, FileText, Briefcase, Trophy, TrendingUp, BarChart3 } from 'lucide-react';

interface AnalyticsData {
  totalUsers: number;
  totalPosts: number;
  totalProjects: number;
  totalChallenges: number;
  totalOpportunities: number;
  totalSurveyResponses: number;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const [
          { count: users },
          { count: posts },
          { count: projects },
          { count: challenges },
          { count: opportunities },
          { count: surveyResponses },
        ] = await Promise.all([
          supabase.from('profiles').select('*', { count: 'exact', head: true }),
          supabase.from('posts').select('*', { count: 'exact', head: true }),
          supabase.from('projects').select('*', { count: 'exact', head: true }),
          supabase.from('challenges').select('*', { count: 'exact', head: true }),
          supabase.from('opportunities').select('*', { count: 'exact', head: true }),
          supabase.from('survey_responses').select('*', { count: 'exact', head: true }),
        ]);

        setData({
          totalUsers: users || 0,
          totalPosts: posts || 0,
          totalProjects: projects || 0,
          totalChallenges: challenges || 0,
          totalOpportunities: opportunities || 0,
          totalSurveyResponses: surveyResponses || 0,
        });
      } catch (error) {
        console.error('Error fetching analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <AdminLayout title="Analytics">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Analytics">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Analytics</h2>
          <p className="text-muted-foreground">Platform usage and engagement metrics</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <MetricCard
            title="Total Users"
            value={data?.totalUsers || 0}
            icon={Users}
            description="Registered participants"
          />
          <MetricCard
            title="Published Posts"
            value={data?.totalPosts || 0}
            icon={FileText}
            description="Feed content items"
          />
          <MetricCard
            title="Community Projects"
            value={data?.totalProjects || 0}
            icon={Briefcase}
            description="Created projects"
          />
          <MetricCard
            title="Active Challenges"
            value={data?.totalChallenges || 0}
            icon={Trophy}
            description="Gamification challenges"
          />
          <MetricCard
            title="Opportunities"
            value={data?.totalOpportunities || 0}
            icon={TrendingUp}
            description="Listed opportunities"
          />
          <MetricCard
            title="Survey Responses"
            value={data?.totalSurveyResponses || 0}
            icon={BarChart3}
            description="Completed surveys"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>User Growth</CardTitle>
              <CardDescription>New user registrations over time</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                Chart visualization coming soon
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Engagement Metrics</CardTitle>
              <CardDescription>Platform activity and interactions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                Chart visualization coming soon
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}

function MetricCard({ title, value, icon: Icon, description }: {
  title: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value.toLocaleString()}</div>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      </CardContent>
    </Card>
  );
}
