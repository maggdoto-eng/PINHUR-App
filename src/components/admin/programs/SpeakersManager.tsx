import { useEffect, useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Plus, Pencil, Trash2, Loader2, Upload } from 'lucide-react';

interface Speaker {
  id: string;
  program_id: string;
  name: string;
  organization: string | null;
  bio: string | null;
  avatar_url: string | null;
}

interface SpeakersManagerProps {
  programId: string;
}

export function SpeakersManager({ programId }: SpeakersManagerProps) {
  const [speakers, setSpeakers] = useState<Speaker[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSpeaker, setEditingSpeaker] = useState<Speaker | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    organization: '',
    bio: '',
    avatar_url: '',
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const fetchSpeakers = async () => {
    try {
      const { data, error } = await supabase
        .from('program_speakers')
        .select('*')
        .eq('program_id', programId)
        .order('name', { ascending: true });

      if (error) throw error;
      setSpeakers(data || []);
    } catch (error) {
      console.error('Error fetching speakers:', error);
      toast({ title: 'Error', description: 'Failed to load speakers', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSpeakers();
  }, [programId]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({ title: 'Error', description: 'Please select an image file', variant: 'destructive' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'Error', description: 'Image must be less than 5MB', variant: 'destructive' });
      return;
    }

    setUploading(true);
    try {
      // Check if user session is valid before uploading
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({ title: 'Error', description: 'Please log in again to upload images', variant: 'destructive' });
        setUploading(false);
        return;
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `speakers/${programId}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('program-assets')
        .upload(fileName, file, { upsert: true });

      if (uploadError) {
        // Handle RLS errors more gracefully
        if (uploadError.message?.includes('row-level security') || uploadError.message?.includes('policy')) {
          toast({ 
            title: 'Permission Denied', 
            description: 'You do not have permission to upload files. Please contact an administrator.', 
            variant: 'destructive' 
          });
        } else {
          toast({ title: 'Upload Error', description: uploadError.message, variant: 'destructive' });
        }
        return;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('program-assets')
        .getPublicUrl(fileName);

      setFormData({ ...formData, avatar_url: publicUrl });
      toast({ title: 'Success', description: 'Image uploaded successfully' });
    } catch (error: any) {
      console.error('Upload error:', error);
      toast({ title: 'Error', description: error.message || 'Failed to upload image', variant: 'destructive' });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast({ title: 'Error', description: 'Speaker name is required', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      const speakerData = {
        program_id: programId,
        name: formData.name.trim(),
        organization: formData.organization.trim() || null,
        bio: formData.bio.trim() || null,
        avatar_url: formData.avatar_url.trim() || null,
      };

      if (editingSpeaker) {
        const { error } = await supabase
          .from('program_speakers')
          .update(speakerData)
          .eq('id', editingSpeaker.id);
        if (error) throw error;
        toast({ title: 'Success', description: 'Speaker updated successfully' });
      } else {
        const { error } = await supabase
          .from('program_speakers')
          .insert([speakerData]);
        if (error) throw error;
        toast({ title: 'Success', description: 'Speaker added successfully' });
      }

      setDialogOpen(false);
      resetForm();
      fetchSpeakers();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (speaker: Speaker) => {
    setEditingSpeaker(speaker);
    setFormData({
      name: speaker.name,
      organization: speaker.organization || '',
      bio: speaker.bio || '',
      avatar_url: speaker.avatar_url || '',
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to remove this speaker?')) return;

    try {
      const { error } = await supabase.from('program_speakers').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Speaker removed successfully' });
      fetchSpeakers();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const resetForm = () => {
    setEditingSpeaker(null);
    setFormData({ name: '', organization: '', bio: '', avatar_url: '' });
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Speakers</CardTitle>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" /> Add Speaker
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingSpeaker ? 'Edit Speaker' : 'Add Speaker'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Dr. Sarah Ahmed"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="organization">Organization</Label>
                <Input
                  id="organization"
                  value={formData.organization}
                  onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                  placeholder="e.g., UNODC Pakistan"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  rows={3}
                  placeholder="Short bio or introduction..."
                />
              </div>
              <div className="space-y-2">
                <Label>Speaker Image</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={formData.avatar_url || ''} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {formData.name ? getInitials(formData.name) : <Upload className="h-6 w-6" />}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                    >
                      {uploading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="mr-2 h-4 w-4" />
                          Upload Image
                        </>
                      )}
                    </Button>
                    {formData.avatar_url && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setFormData({ ...formData, avatar_url: '' })}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {editingSpeaker ? 'Update' : 'Add'}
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
        ) : speakers.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No speakers added yet. Add speakers who will facilitate sessions.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Speaker</TableHead>
                <TableHead>Organization</TableHead>
                <TableHead>Bio</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {speakers.map((speaker) => (
                <TableRow key={speaker.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={speaker.avatar_url || ''} alt={speaker.name} />
                        <AvatarFallback>{getInitials(speaker.name)}</AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{speaker.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{speaker.organization || '-'}</TableCell>
                  <TableCell className="max-w-xs truncate text-muted-foreground">
                    {speaker.bio || '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(speaker)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(speaker.id)}>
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
