import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Plus, Pencil, Trash2, Loader2, Video, MapPin } from 'lucide-react';
import { format } from 'date-fns';

interface Session {
  id: string;
  title: string;
  description: string | null;
  session_date: string;
  start_time: string;
  end_time: string | null;
  location: string | null;
  facilitator_name: string | null;
  status: string;
  is_published: boolean;
  join_link: string | null;
  recording_url: string | null;
  program_id: string | null;
}

interface Program {
  id: string;
  name: string;
}

export default function SessionsPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    session_date: '',
    start_time: '',
    end_time: '',
    location: '',
    facilitator_name: '',
    status: 'upcoming',
    is_published: false,
    join_link: '',
    recording_url: '',
    program_id: '',
  });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const fetchData = async () => {
    try {
      const [{ data: sessionsData }, { data: programsData }] = await Promise.all([
        supabase.from('sessions').select('*').order('session_date', { ascending: false }),
        supabase.from('programs').select('id, name'),
      ]);
      setSessions(sessionsData || []);
      setPrograms(programsData || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const sessionData = {
        title: formData.title,
        description: formData.description || null,
        session_date: formData.session_date,
        start_time: formData.start_time,
        end_time: formData.end_time || null,
        location: formData.location || null,
        facilitator_name: formData.facilitator_name || null,
        status: formData.status,
        is_published: formData.is_published,
        join_link: formData.join_link || null,
        recording_url: formData.recording_url || null,
        program_id: formData.program_id || null,
      };

      if (editingSession) {
        const { error } = await supabase.from('sessions').update(sessionData).eq('id', editingSession.id);
        if (error) throw error;
        toast({ title: 'Success', description: 'Session updated successfully' });
      } else {
        const { error } = await supabase.from('sessions').insert([sessionData]);
        if (error) throw error;
        toast({ title: 'Success', description: 'Session created successfully' });
      }

      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setEditingSession(null);
    setFormData({
      title: '', description: '', session_date: '', start_time: '', end_time: '',
      location: '', facilitator_name: '', status: 'upcoming', is_published: false,
      join_link: '', recording_url: '', program_id: '',
    });
  };

  const handleEdit = (session: Session) => {
    setEditingSession(session);
    setFormData({
      title: session.title,
      description: session.description || '',
      session_date: session.session_date,
      start_time: session.start_time,
      end_time: session.end_time || '',
      location: session.location || '',
      facilitator_name: session.facilitator_name || '',
      status: session.status,
      is_published: session.is_published,
      join_link: session.join_link || '',
      recording_url: session.recording_url || '',
      program_id: session.program_id || '',
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this session?')) return;
    try {
      const { error } = await supabase.from('sessions').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Session deleted' });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <AdminLayout title="Sessions">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Sessions</h2>
            <p className="text-muted-foreground">Manage scheduled sessions and agendas</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}><Plus className="mr-2 h-4 w-4" /> Create Session</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingSession ? 'Edit Session' : 'Create Session'}</DialogTitle>
                <DialogDescription>Schedule a new session or workshop</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input id="title" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea id="description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="program_id">Program</Label>
                  <Select value={formData.program_id} onValueChange={(value) => setFormData({ ...formData, program_id: value })}>
                    <SelectTrigger><SelectValue placeholder="Select program" /></SelectTrigger>
                    <SelectContent>
                      {programs.map((p) => (<SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="session_date">Date *</Label>
                    <Input id="session_date" type="date" value={formData.session_date} onChange={(e) => setFormData({ ...formData, session_date: e.target.value })} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="start_time">Start *</Label>
                    <Input id="start_time" type="time" value={formData.start_time} onChange={(e) => setFormData({ ...formData, start_time: e.target.value })} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="end_time">End</Label>
                    <Input id="end_time" type="time" value={formData.end_time} onChange={(e) => setFormData({ ...formData, end_time: e.target.value })} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input id="location" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="facilitator_name">Facilitator</Label>
                    <Input id="facilitator_name" value={formData.facilitator_name} onChange={(e) => setFormData({ ...formData, facilitator_name: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="join_link">Join Link</Label>
                  <Input id="join_link" value={formData.join_link} onChange={(e) => setFormData({ ...formData, join_link: e.target.value })} placeholder="https://..." />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="upcoming">Upcoming</SelectItem>
                      <SelectItem value="live">Live</SelectItem>
                      <SelectItem value="past">Past</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <Switch id="is_published" checked={formData.is_published} onCheckedChange={(checked) => setFormData({ ...formData, is_published: checked })} />
                  <Label htmlFor="is_published">Published</Label>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={saving}>
                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {editingSession ? 'Update' : 'Create'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-12"><p className="text-muted-foreground">No sessions yet</p></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Session</TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Facilitator</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessions.map((session) => (
                    <TableRow key={session.id}>
                      <TableCell className="font-medium">{session.title}</TableCell>
                      <TableCell>
                        {format(new Date(session.session_date), 'MMM d, yyyy')}
                        <br />
                        <span className="text-sm text-muted-foreground">{session.start_time}</span>
                      </TableCell>
                      <TableCell>{session.location || '-'}</TableCell>
                      <TableCell>{session.facilitator_name || '-'}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Badge variant={session.status === 'live' ? 'default' : session.status === 'upcoming' ? 'secondary' : 'outline'}>
                            {session.status}
                          </Badge>
                          {session.is_published && <Badge variant="outline">Published</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(session)}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(session.id)}><Trash2 className="h-4 w-4" /></Button>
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
