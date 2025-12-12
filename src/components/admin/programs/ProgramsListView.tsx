import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Plus, Pencil, Trash2, Eye, EyeOff, Loader2, Copy } from 'lucide-react';
import { format } from 'date-fns';

interface Program {
  id: string;
  name: string;
  display_title: string | null;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  location: string | null;
  is_active: boolean;
  join_code: string | null;
  visibility: string | null;
  status: string | null;
  number_of_days: number | null;
  target_participants: number | null;
  created_at: string;
}

interface ProgramsListViewProps {
  onEditProgram: (programId: string) => void;
  onCreateProgram: () => void;
}

export function ProgramsListView({ onEditProgram, onCreateProgram }: ProgramsListViewProps) {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchPrograms = async () => {
    try {
      const { data, error } = await supabase
        .from('programs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPrograms(data || []);
    } catch (error) {
      console.error('Error fetching programs:', error);
      toast({ title: 'Error', description: 'Failed to load programs', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrograms();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this program? This will also delete all associated sessions, days, and speakers.')) return;

    try {
      const { error } = await supabase.from('programs').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Program deleted successfully' });
      fetchPrograms();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const copyJoinCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: 'Copied!', description: 'Join code copied to clipboard' });
  };

  const getStatusBadge = (status: string | null) => {
    const variants: Record<string, { variant: 'default' | 'secondary' | 'outline' | 'destructive'; label: string }> = {
      ongoing: { variant: 'default', label: 'Ongoing' },
      upcoming: { variant: 'outline', label: 'Upcoming' },
      planned: { variant: 'secondary', label: 'Planned' },
      completed: { variant: 'secondary', label: 'Completed' },
    };
    const v = variants[status || 'planned'] || variants.planned;
    return <Badge variant={v.variant}>{v.label}</Badge>;
  };

  const getVisibilityBadge = (visibility: string | null) => {
    if (visibility === 'private') {
      return <Badge variant="outline" className="gap-1"><EyeOff className="h-3 w-3" /> Private</Badge>;
    }
    return <Badge variant="outline" className="gap-1"><Eye className="h-3 w-3" /> Public</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Programs</h2>
          <p className="text-muted-foreground">Manage your community programs, sessions, and speakers</p>
        </div>
        <Button onClick={onCreateProgram}>
          <Plus className="mr-2 h-4 w-4" /> Create Program
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : programs.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No programs yet. Create your first program!</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Program</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Join Code</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {programs.map((program) => (
                  <TableRow key={program.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{program.name}</p>
                        {program.display_title && (
                          <p className="text-sm text-muted-foreground">{program.display_title}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{program.location || '-'}</TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {program.start_date && program.end_date
                          ? `${format(new Date(program.start_date), 'MMM d')} - ${format(new Date(program.end_date), 'MMM d, yyyy')}`
                          : '-'}
                        {program.number_of_days && (
                          <p className="text-muted-foreground">{program.number_of_days} days</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {program.join_code && (
                        <div className="flex items-center gap-1">
                          <code className="bg-muted px-2 py-1 rounded text-sm">{program.join_code}</code>
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyJoinCode(program.join_code!)}>
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>{getVisibilityBadge(program.visibility)}</TableCell>
                    <TableCell>{getStatusBadge(program.status)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => onEditProgram(program.id)}>
                          <Pencil className="h-4 w-4 mr-1" /> Edit
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(program.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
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
  );
}
