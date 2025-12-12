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
import { Plus, Pencil, Trash2, Loader2, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';

type OpportunityCategory = 'course' | 'scholarship' | 'job' | 'volunteer' | 'grant';

interface Opportunity {
  id: string;
  title: string;
  description: string | null;
  category: OpportunityCategory;
  organization: string | null;
  location: string | null;
  is_online: boolean;
  deadline: string | null;
  apply_link: string | null;
  status: string;
  is_featured: boolean;
  created_at: string;
}

const CATEGORIES: { value: OpportunityCategory; label: string }[] = [
  { value: 'course', label: 'Course' },
  { value: 'scholarship', label: 'Scholarship' },
  { value: 'job', label: 'Job' },
  { value: 'volunteer', label: 'Volunteer' },
  { value: 'grant', label: 'Grant' },
];

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingOpportunity, setEditingOpportunity] = useState<Opportunity | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'course' as OpportunityCategory,
    organization: '',
    location: '',
    is_online: false,
    deadline: '',
    apply_link: '',
    status: 'open',
    is_featured: false,
  });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const fetchOpportunities = async () => {
    try {
      const { data, error } = await supabase
        .from('opportunities')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setOpportunities(data || []);
    } catch (error) {
      console.error('Error fetching opportunities:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOpportunities();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const opportunityData = {
        title: formData.title,
        description: formData.description || null,
        category: formData.category,
        organization: formData.organization || null,
        location: formData.location || null,
        is_online: formData.is_online,
        deadline: formData.deadline || null,
        apply_link: formData.apply_link || null,
        status: formData.status,
        is_featured: formData.is_featured,
        created_by: user?.id,
      };

      if (editingOpportunity) {
        const { error } = await supabase.from('opportunities').update(opportunityData).eq('id', editingOpportunity.id);
        if (error) throw error;
        toast({ title: 'Success', description: 'Opportunity updated' });
      } else {
        const { error } = await supabase.from('opportunities').insert([opportunityData]);
        if (error) throw error;
        toast({ title: 'Success', description: 'Opportunity created' });
      }

      setDialogOpen(false);
      resetForm();
      fetchOpportunities();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setEditingOpportunity(null);
    setFormData({
      title: '', description: '', category: 'course', organization: '',
      location: '', is_online: false, deadline: '', apply_link: '', status: 'open', is_featured: false,
    });
  };

  const handleEdit = (opportunity: Opportunity) => {
    setEditingOpportunity(opportunity);
    setFormData({
      title: opportunity.title,
      description: opportunity.description || '',
      category: opportunity.category,
      organization: opportunity.organization || '',
      location: opportunity.location || '',
      is_online: opportunity.is_online,
      deadline: opportunity.deadline ? opportunity.deadline.split('T')[0] : '',
      apply_link: opportunity.apply_link || '',
      status: opportunity.status,
      is_featured: opportunity.is_featured,
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this opportunity?')) return;
    try {
      const { error } = await supabase.from('opportunities').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Opportunity deleted' });
      fetchOpportunities();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <AdminLayout title="Opportunities">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Opportunities</h2>
            <p className="text-muted-foreground">Manage courses, scholarships, jobs, and more</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}><Plus className="mr-2 h-4 w-4" /> Add Opportunity</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingOpportunity ? 'Edit Opportunity' : 'Add Opportunity'}</DialogTitle>
                <DialogDescription>Create a new opportunity for the community</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input id="title" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select value={formData.category} onValueChange={(value: OpportunityCategory) => setFormData({ ...formData, category: value })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (<SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea id="description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="organization">Organization</Label>
                    <Input id="organization" value={formData.organization} onChange={(e) => setFormData({ ...formData, organization: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input id="location" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="deadline">Deadline</Label>
                    <Input id="deadline" type="date" value={formData.deadline} onChange={(e) => setFormData({ ...formData, deadline: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apply_link">Apply Link</Label>
                  <Input id="apply_link" value={formData.apply_link} onChange={(e) => setFormData({ ...formData, apply_link: e.target.value })} placeholder="https://..." />
                </div>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <Switch id="is_online" checked={formData.is_online} onCheckedChange={(checked) => setFormData({ ...formData, is_online: checked })} />
                    <Label htmlFor="is_online">Online</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch id="is_featured" checked={formData.is_featured} onCheckedChange={(checked) => setFormData({ ...formData, is_featured: checked })} />
                    <Label htmlFor="is_featured">Featured</Label>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={saving}>
                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {editingOpportunity ? 'Update' : 'Create'}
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
            ) : opportunities.length === 0 ? (
              <div className="text-center py-12"><p className="text-muted-foreground">No opportunities yet</p></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Organization</TableHead>
                    <TableHead>Deadline</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {opportunities.map((opp) => (
                    <TableRow key={opp.id}>
                      <TableCell className="font-medium">{opp.title}</TableCell>
                      <TableCell><Badge variant="outline">{opp.category}</Badge></TableCell>
                      <TableCell>{opp.organization || '-'}</TableCell>
                      <TableCell>{opp.deadline ? format(new Date(opp.deadline), 'MMM d, yyyy') : '-'}</TableCell>
                      <TableCell>
                        <Badge variant={opp.status === 'open' ? 'default' : 'secondary'}>{opp.status}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {opp.apply_link && (
                            <Button variant="ghost" size="icon" asChild>
                              <a href={opp.apply_link} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" /></a>
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(opp)}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(opp.id)}><Trash2 className="h-4 w-4" /></Button>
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
