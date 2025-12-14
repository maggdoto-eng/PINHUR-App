import React, { useEffect, useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Plus, Pencil, Trash2, Loader2, Upload, Building } from 'lucide-react';

interface Partner {
  id: string;
  program_id: string;
  name: string;
  logo_url: string | null;
  relation_type: string;
  custom_relation: string | null;
  created_at: string;
}

interface PartnersManagerProps {
  programId: string;
}

export function PartnersManager({ programId }: PartnersManagerProps) {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    logo_url: '',
    relation_type: 'partner',
    custom_relation: '',
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const fetchPartners = async () => {
    try {
      const { data, error } = await supabase
        .from('program_partners')
        .select('*')
        .eq('program_id', programId)
        .order('name', { ascending: true });

      if (error) throw error;
      setPartners(data || []);
    } catch (error) {
      console.error('Error fetching partners:', error);
      toast({ title: 'Error', description: 'Failed to load partners', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
  }, [programId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast({ title: 'Error', description: 'Please upload an image file (JPEG, PNG, GIF, or WebP)', variant: 'destructive' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'Error', description: 'Image must be smaller than 5MB', variant: 'destructive' });
      return;
    }

    setUploading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({ title: 'Error', description: 'Please log in again to upload images', variant: 'destructive' });
        setUploading(false);
        return;
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `partners/${programId}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('program-assets')
        .upload(fileName, file, { upsert: true });

      if (uploadError) {
        if (uploadError.message?.includes('row-level security') || uploadError.message?.includes('policy')) {
          toast({ 
            title: 'Permission Denied', 
            description: 'You do not have permission to upload files.', 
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

      setFormData({ ...formData, logo_url: publicUrl });
      toast({ title: 'Success', description: 'Logo uploaded successfully' });
    } catch (error: any) {
      console.error('Upload error:', error);
      toast({ title: 'Error', description: error.message || 'Failed to upload logo', variant: 'destructive' });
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
      toast({ title: 'Error', description: 'Partner name is required', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      const partnerData = {
        program_id: programId,
        name: formData.name.trim(),
        logo_url: formData.logo_url || null,
        relation_type: formData.relation_type,
        custom_relation: formData.relation_type === 'other' ? formData.custom_relation.trim() || null : null,
      };

      if (editingPartner) {
        const { error } = await supabase
          .from('program_partners')
          .update(partnerData)
          .eq('id', editingPartner.id);
        if (error) throw error;
        toast({ title: 'Success', description: 'Partner updated successfully' });
      } else {
        const { error } = await supabase
          .from('program_partners')
          .insert([partnerData]);
        if (error) throw error;
        toast({ title: 'Success', description: 'Partner added successfully' });
      }

      setDialogOpen(false);
      resetForm();
      fetchPartners();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (partner: Partner) => {
    setEditingPartner(partner);
    setFormData({
      name: partner.name,
      logo_url: partner.logo_url || '',
      relation_type: partner.relation_type,
      custom_relation: partner.custom_relation || '',
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this partner?')) return;

    try {
      const { error } = await supabase.from('program_partners').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Partner deleted successfully' });
      fetchPartners();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const resetForm = () => {
    setEditingPartner(null);
    setFormData({
      name: '',
      logo_url: '',
      relation_type: 'partner',
      custom_relation: '',
    });
  };

  const getRelationLabel = (type: string, custom?: string | null) => {
    if (type === 'other' && custom) return custom;
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Donors & Partners</CardTitle>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" /> Add Partner
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingPartner ? 'Edit Partner' : 'Add Partner'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Logo</Label>
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16 rounded-lg">
                    <AvatarImage src={formData.logo_url} alt={formData.name} className="object-contain" />
                    <AvatarFallback className="rounded-lg bg-muted">
                      <Building className="h-8 w-8 text-muted-foreground" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                    >
                      {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                      Upload Logo
                    </Button>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Partner Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., UNODC, USAID"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="relation_type">Relation Type</Label>
                <Select value={formData.relation_type} onValueChange={(v) => setFormData({ ...formData, relation_type: v })}>
                  <SelectTrigger id="relation_type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="partner">Partner</SelectItem>
                    <SelectItem value="donor">Donor</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.relation_type === 'other' && (
                <div className="space-y-2">
                  <Label htmlFor="custom_relation">Custom Relation</Label>
                  <Input
                    id="custom_relation"
                    value={formData.custom_relation}
                    onChange={(e) => setFormData({ ...formData, custom_relation: e.target.value })}
                    placeholder="e.g., Sponsor, Collaborator"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {editingPartner ? 'Update' : 'Add'}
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
        ) : partners.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No partners or donors added yet.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Logo</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Relation</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {partners.map((partner) => (
                <TableRow key={partner.id}>
                  <TableCell>
                    <Avatar className="h-10 w-10 rounded-lg">
                      <AvatarImage src={partner.logo_url || ''} alt={partner.name} className="object-contain" />
                      <AvatarFallback className="rounded-lg bg-muted">
                        <Building className="h-5 w-5 text-muted-foreground" />
                      </AvatarFallback>
                    </Avatar>
                  </TableCell>
                  <TableCell className="font-medium">{partner.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {getRelationLabel(partner.relation_type, partner.custom_relation)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => handleEdit(partner)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(partner.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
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
