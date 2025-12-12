import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Plus, Pencil, Trash2, Loader2, GripVertical } from 'lucide-react';
import { format } from 'date-fns';

interface Day {
  id: string;
  program_id: string;
  day_number: number;
  title: string;
  description: string | null;
  date: string | null;
}

interface DaysManagerProps {
  programId: string;
}

export function DaysManager({ programId }: DaysManagerProps) {
  const [days, setDays] = useState<Day[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDay, setEditingDay] = useState<Day | null>(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    day_number: '',
    title: '',
    description: '',
    date: '',
  });
  const { toast } = useToast();

  const fetchDays = async () => {
    try {
      const { data, error } = await supabase
        .from('program_days')
        .select('*')
        .eq('program_id', programId)
        .order('day_number', { ascending: true });

      if (error) throw error;
      setDays(data || []);
    } catch (error) {
      console.error('Error fetching days:', error);
      toast({ title: 'Error', description: 'Failed to load days', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDays();
  }, [programId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast({ title: 'Error', description: 'Day title is required', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      const dayData = {
        program_id: programId,
        day_number: parseInt(formData.day_number) || (days.length + 1),
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        date: formData.date || null,
      };

      if (editingDay) {
        const { error } = await supabase
          .from('program_days')
          .update(dayData)
          .eq('id', editingDay.id);
        if (error) throw error;
        toast({ title: 'Success', description: 'Day updated successfully' });
      } else {
        const { error } = await supabase
          .from('program_days')
          .insert([dayData]);
        if (error) throw error;
        toast({ title: 'Success', description: 'Day added successfully' });
      }

      setDialogOpen(false);
      resetForm();
      fetchDays();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (day: Day) => {
    setEditingDay(day);
    setFormData({
      day_number: day.day_number.toString(),
      title: day.title,
      description: day.description || '',
      date: day.date || '',
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure? This will also remove sessions linked to this day.')) return;

    try {
      const { error } = await supabase.from('program_days').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Day deleted successfully' });
      fetchDays();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const resetForm = () => {
    setEditingDay(null);
    setFormData({ day_number: '', title: '', description: '', date: '' });
  };

  const openCreateDialog = () => {
    resetForm();
    setFormData({ ...formData, day_number: (days.length + 1).toString() });
    setDialogOpen(true);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Program Days</CardTitle>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog}>
              <Plus className="mr-2 h-4 w-4" /> Add Day
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingDay ? 'Edit Day' : 'Add Day'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="day_number">Day Number</Label>
                  <Input
                    id="day_number"
                    type="number"
                    min="1"
                    value={formData.day_number}
                    onChange={(e) => setFormData({ ...formData, day_number: e.target.value })}
                    placeholder="1"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Orientation & Icebreakers"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  placeholder="Brief description of this day's theme..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {editingDay ? 'Update' : 'Add'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : days.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No days added yet. Add days to organize your sessions.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Day</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {days.map((day) => (
                <TableRow key={day.id}>
                  <TableCell>
                    <span className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 text-primary font-medium">
                      {day.day_number}
                    </span>
                  </TableCell>
                  <TableCell className="font-medium">{day.title}</TableCell>
                  <TableCell>
                    {day.date ? format(new Date(day.date), 'MMM d, yyyy') : '-'}
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-muted-foreground">
                    {day.description || '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(day)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(day.id)}>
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
  );
}
