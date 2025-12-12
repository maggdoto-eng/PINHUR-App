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
import { useAuth } from '@/contexts/AuthContext';
import { Plus, Pencil, Trash2, Loader2, Trophy, Users } from 'lucide-react';
import { format } from 'date-fns';

type ChallengeCategory = 'kindness' | 'leadership' | 'community' | 'culture' | 'environment';

interface Challenge {
  id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  category: ChallengeCategory;
  points: number;
  proof_required: string | null;
  deadline: string | null;
  is_active: boolean;
  auto_approve: boolean;
  created_at: string;
}

const CATEGORIES: { value: ChallengeCategory; label: string }[] = [
  { value: 'kindness', label: 'Kindness' },
  { value: 'leadership', label: 'Leadership' },
  { value: 'community', label: 'Community' },
  { value: 'culture', label: 'Culture' },
  { value: 'environment', label: 'Environment' },
];

export default function ChallengesPage() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    instructions: '',
    category: 'community' as ChallengeCategory,
    points: 10,
    proof_required: '',
    deadline: '',
    is_active: true,
    auto_approve: false,
  });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const fetchChallenges = async () => {
    try {
      const { data, error } = await supabase
        .from('challenges')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setChallenges(data || []);
    } catch (error) {
      console.error('Error fetching challenges:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChallenges();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const challengeData = {
        title: formData.title,
        description: formData.description || null,
        instructions: formData.instructions || null,
        category: formData.category,
        points: formData.points,
        proof_required: formData.proof_required || null,
        deadline: formData.deadline || null,
        is_active: formData.is_active,
        auto_approve: formData.auto_approve,
        created_by: user?.id,
      };

      if (editingChallenge) {
        const { error } = await supabase.from('challenges').update(challengeData).eq('id', editingChallenge.id);
        if (error) throw error;
        toast({ title: 'Success', description: 'Challenge updated' });
      } else {
        const { error } = await supabase.from('challenges').insert([challengeData]);
        if (error) throw error;
        toast({ title: 'Success', description: 'Challenge created' });
      }

      setDialogOpen(false);
      resetForm();
      fetchChallenges();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setEditingChallenge(null);
    setFormData({
      title: '', description: '', instructions: '', category: 'community',
      points: 10, proof_required: '', deadline: '', is_active: true, auto_approve: false,
    });
  };

  const handleEdit = (challenge: Challenge) => {
    setEditingChallenge(challenge);
    setFormData({
      title: challenge.title,
      description: challenge.description || '',
      instructions: challenge.instructions || '',
      category: challenge.category,
      points: challenge.points,
      proof_required: challenge.proof_required || '',
      deadline: challenge.deadline ? challenge.deadline.split('T')[0] : '',
      is_active: challenge.is_active,
      auto_approve: challenge.auto_approve,
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this challenge?')) return;
    try {
      const { error } = await supabase.from('challenges').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Challenge deleted' });
      fetchChallenges();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <AdminLayout title="Challenges">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Challenges</h2>
            <p className="text-muted-foreground">Create and manage gamification challenges</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}><Plus className="mr-2 h-4 w-4" /> Create Challenge</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingChallenge ? 'Edit Challenge' : 'Create Challenge'}</DialogTitle>
                <DialogDescription>Design a new challenge for participants</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input id="title" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="category">Category *</Label>
                    <Select value={formData.category} onValueChange={(value: ChallengeCategory) => setFormData({ ...formData, category: value })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((c) => (<SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="points">Points</Label>
                    <Input id="points" type="number" value={formData.points} onChange={(e) => setFormData({ ...formData, points: parseInt(e.target.value) || 0 })} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea id="description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={2} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="instructions">Instructions</Label>
                  <Textarea id="instructions" value={formData.instructions} onChange={(e) => setFormData({ ...formData, instructions: e.target.value })} rows={3} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="proof_required">Proof Required</Label>
                    <Input id="proof_required" value={formData.proof_required} onChange={(e) => setFormData({ ...formData, proof_required: e.target.value })} placeholder="Photo, text, etc." />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="deadline">Deadline</Label>
                    <Input id="deadline" type="date" value={formData.deadline} onChange={(e) => setFormData({ ...formData, deadline: e.target.value })} />
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <Switch id="is_active" checked={formData.is_active} onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })} />
                    <Label htmlFor="is_active">Active</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch id="auto_approve" checked={formData.auto_approve} onCheckedChange={(checked) => setFormData({ ...formData, auto_approve: checked })} />
                    <Label htmlFor="auto_approve">Auto-approve</Label>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={saving}>
                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {editingChallenge ? 'Update' : 'Create'}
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
            ) : challenges.length === 0 ? (
              <div className="text-center py-12"><p className="text-muted-foreground">No challenges yet</p></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Challenge</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Points</TableHead>
                    <TableHead>Deadline</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {challenges.map((challenge) => (
                    <TableRow key={challenge.id}>
                      <TableCell className="font-medium">{challenge.title}</TableCell>
                      <TableCell><Badge variant="outline">{challenge.category}</Badge></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Trophy className="h-4 w-4 text-yellow-500" />
                          {challenge.points}
                        </div>
                      </TableCell>
                      <TableCell>{challenge.deadline ? format(new Date(challenge.deadline), 'MMM d, yyyy') : '-'}</TableCell>
                      <TableCell>
                        <Badge variant={challenge.is_active ? 'default' : 'secondary'}>
                          {challenge.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(challenge)}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(challenge.id)}><Trash2 className="h-4 w-4" /></Button>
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
