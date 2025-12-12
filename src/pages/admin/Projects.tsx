import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Eye, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';

type ProjectStatus = 'idea' | 'in_progress' | 'completed' | 'rejected';
type ProjectCategory = 'education' | 'health' | 'environment' | 'culture' | 'technology';

interface Project {
  id: string;
  title: string;
  description: string | null;
  category: ProjectCategory;
  status: ProjectStatus;
  district: string | null;
  is_approved: boolean;
  volunteer_open: boolean;
  created_at: string;
}

const STATUS_COLORS: Record<ProjectStatus, string> = {
  idea: 'secondary',
  in_progress: 'default',
  completed: 'outline',
  rejected: 'destructive',
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const { toast } = useToast();

  const fetchProjects = async () => {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setProjects(data || []);
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const updateStatus = async (id: string, status: ProjectStatus) => {
    try {
      const { error } = await supabase.from('projects').update({ status }).eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Project status updated' });
      fetchProjects();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const toggleApproval = async (id: string, approved: boolean) => {
    try {
      const { error } = await supabase.from('projects').update({ is_approved: approved }).eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: approved ? 'Project approved' : 'Project rejected' });
      fetchProjects();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const filteredProjects = filter === 'all' 
    ? projects 
    : projects.filter(p => p.status === filter || p.category === filter);

  return (
    <AdminLayout title="Projects">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Projects</h2>
            <p className="text-muted-foreground">Review and manage community projects</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-[180px]"><SelectValue placeholder="Filter" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              <SelectItem value="idea">Ideas</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="education">Education</SelectItem>
              <SelectItem value="health">Health</SelectItem>
              <SelectItem value="environment">Environment</SelectItem>
              <SelectItem value="technology">Technology</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
            ) : filteredProjects.length === 0 ? (
              <div className="text-center py-12"><p className="text-muted-foreground">No projects found</p></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>District</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Approval</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProjects.map((project) => (
                    <TableRow key={project.id}>
                      <TableCell className="font-medium max-w-[200px] truncate">{project.title}</TableCell>
                      <TableCell><Badge variant="outline">{project.category}</Badge></TableCell>
                      <TableCell>{project.district || '-'}</TableCell>
                      <TableCell>
                        <Select value={project.status} onValueChange={(value: ProjectStatus) => updateStatus(project.id, value)}>
                          <SelectTrigger className="w-[130px] h-8">
                            <Badge variant={STATUS_COLORS[project.status] as any}>{project.status.replace('_', ' ')}</Badge>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="idea">Idea</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="rejected">Rejected</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Badge variant={project.is_approved ? 'default' : 'secondary'}>
                          {project.is_approved ? 'Approved' : 'Pending'}
                        </Badge>
                      </TableCell>
                      <TableCell>{format(new Date(project.created_at), 'MMM d, yyyy')}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {!project.is_approved && (
                            <Button variant="ghost" size="icon" onClick={() => toggleApproval(project.id, true)}>
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            </Button>
                          )}
                          {project.is_approved && (
                            <Button variant="ghost" size="icon" onClick={() => toggleApproval(project.id, false)}>
                              <XCircle className="h-4 w-4 text-red-600" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
