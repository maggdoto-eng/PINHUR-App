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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Plus, Pencil, Trash2, Loader2, ClipboardList, BarChart } from 'lucide-react';
import { format } from 'date-fns';

interface Survey {
  id: string;
  title: string;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
}

interface Poll {
  id: string;
  question: string;
  options: any;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
}

export default function SurveysPage() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [surveyDialogOpen, setSurveyDialogOpen] = useState(false);
  const [pollDialogOpen, setPollDialogOpen] = useState(false);
  const [surveyForm, setSurveyForm] = useState({ title: '', description: '', start_date: '', end_date: '', is_active: true });
  const [pollForm, setPollForm] = useState({ question: '', options: ['', ''], is_active: true });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const fetchData = async () => {
    try {
      const [{ data: surveysData }, { data: pollsData }] = await Promise.all([
        supabase.from('surveys').select('*').order('created_at', { ascending: false }),
        supabase.from('polls').select('*').order('created_at', { ascending: false }),
      ]);
      setSurveys(surveysData || []);
      setPolls(pollsData || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSurveySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase.from('surveys').insert([{
        title: surveyForm.title,
        description: surveyForm.description || null,
        start_date: surveyForm.start_date || null,
        end_date: surveyForm.end_date || null,
        is_active: surveyForm.is_active,
        created_by: user?.id,
      }]);
      if (error) throw error;
      toast({ title: 'Success', description: 'Survey created' });
      setSurveyDialogOpen(false);
      setSurveyForm({ title: '', description: '', start_date: '', end_date: '', is_active: true });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handlePollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase.from('polls').insert([{
        question: pollForm.question,
        options: pollForm.options.filter(o => o.trim()),
        is_active: pollForm.is_active,
        created_by: user?.id,
      }]);
      if (error) throw error;
      toast({ title: 'Success', description: 'Poll created' });
      setPollDialogOpen(false);
      setPollForm({ question: '', options: ['', ''], is_active: true });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const deleteSurvey = async (id: string) => {
    if (!confirm('Delete this survey?')) return;
    try {
      await supabase.from('surveys').delete().eq('id', id);
      toast({ title: 'Success', description: 'Survey deleted' });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const deletePoll = async (id: string) => {
    if (!confirm('Delete this poll?')) return;
    try {
      await supabase.from('polls').delete().eq('id', id);
      toast({ title: 'Success', description: 'Poll deleted' });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <AdminLayout title="Surveys & Polls">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Surveys & Polls</h2>
          <p className="text-muted-foreground">Create and manage feedback forms</p>
        </div>

        <Tabs defaultValue="surveys">
          <TabsList>
            <TabsTrigger value="surveys">Surveys</TabsTrigger>
            <TabsTrigger value="polls">Quick Polls</TabsTrigger>
          </TabsList>

          <TabsContent value="surveys" className="space-y-4">
            <div className="flex justify-end">
              <Dialog open={surveyDialogOpen} onOpenChange={setSurveyDialogOpen}>
                <DialogTrigger asChild>
                  <Button><Plus className="mr-2 h-4 w-4" /> Create Survey</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Survey</DialogTitle>
                    <DialogDescription>Create a new feedback survey</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSurveySubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label>Title *</Label>
                      <Input value={surveyForm.title} onChange={(e) => setSurveyForm({ ...surveyForm, title: e.target.value })} required />
                    </div>
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Textarea value={surveyForm.description} onChange={(e) => setSurveyForm({ ...surveyForm, description: e.target.value })} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Start Date</Label>
                        <Input type="date" value={surveyForm.start_date} onChange={(e) => setSurveyForm({ ...surveyForm, start_date: e.target.value })} />
                      </div>
                      <div className="space-y-2">
                        <Label>End Date</Label>
                        <Input type="date" value={surveyForm.end_date} onChange={(e) => setSurveyForm({ ...surveyForm, end_date: e.target.value })} />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={surveyForm.is_active} onCheckedChange={(checked) => setSurveyForm({ ...surveyForm, is_active: checked })} />
                      <Label>Active</Label>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => setSurveyDialogOpen(false)}>Cancel</Button>
                      <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            <Card>
              <CardContent className="p-0">
                {loading ? (
                  <div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
                ) : surveys.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">No surveys yet</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {surveys.map((survey) => (
                        <TableRow key={survey.id}>
                          <TableCell className="font-medium">{survey.title}</TableCell>
                          <TableCell>
                            {survey.start_date && survey.end_date
                              ? `${format(new Date(survey.start_date), 'MMM d')} - ${format(new Date(survey.end_date), 'MMM d')}`
                              : '-'}
                          </TableCell>
                          <TableCell><Badge variant={survey.is_active ? 'default' : 'secondary'}>{survey.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                          <TableCell>{format(new Date(survey.created_at), 'MMM d, yyyy')}</TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="icon" onClick={() => deleteSurvey(survey.id)}><Trash2 className="h-4 w-4" /></Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="polls" className="space-y-4">
            <div className="flex justify-end">
              <Dialog open={pollDialogOpen} onOpenChange={setPollDialogOpen}>
                <DialogTrigger asChild>
                  <Button><Plus className="mr-2 h-4 w-4" /> Create Poll</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Poll</DialogTitle>
                    <DialogDescription>Create a quick single-question poll</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handlePollSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label>Question *</Label>
                      <Input value={pollForm.question} onChange={(e) => setPollForm({ ...pollForm, question: e.target.value })} required />
                    </div>
                    <div className="space-y-2">
                      <Label>Options</Label>
                      {pollForm.options.map((opt, i) => (
                        <Input
                          key={i}
                          placeholder={`Option ${i + 1}`}
                          value={opt}
                          onChange={(e) => {
                            const newOpts = [...pollForm.options];
                            newOpts[i] = e.target.value;
                            setPollForm({ ...pollForm, options: newOpts });
                          }}
                        />
                      ))}
                      <Button type="button" variant="outline" size="sm" onClick={() => setPollForm({ ...pollForm, options: [...pollForm.options, ''] })}>
                        Add Option
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={pollForm.is_active} onCheckedChange={(checked) => setPollForm({ ...pollForm, is_active: checked })} />
                      <Label>Active</Label>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => setPollDialogOpen(false)}>Cancel</Button>
                      <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            <Card>
              <CardContent className="p-0">
                {loading ? (
                  <div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
                ) : polls.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">No polls yet</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Question</TableHead>
                        <TableHead>Options</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {polls.map((poll) => (
                        <TableRow key={poll.id}>
                          <TableCell className="font-medium">{poll.question}</TableCell>
                          <TableCell>{Array.isArray(poll.options) ? poll.options.length : 0} options</TableCell>
                          <TableCell><Badge variant={poll.is_active ? 'default' : 'secondary'}>{poll.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                          <TableCell>{format(new Date(poll.created_at), 'MMM d, yyyy')}</TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="icon" onClick={() => deletePoll(poll.id)}><Trash2 className="h-4 w-4" /></Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
