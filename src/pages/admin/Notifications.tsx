import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Plus, Bell, Send, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

type NotificationType = 'announcement' | 'session_reminder' | 'survey_reminder' | 'challenge_reminder' | 'opportunity_deadline' | 'general';

interface NotificationCampaign {
  id: string;
  title: string;
  body: string;
  notification_type: NotificationType;
  status: string;
  scheduled_at: string | null;
  sent_at: string | null;
  created_at: string;
}

const TYPES: { value: NotificationType; label: string }[] = [
  { value: 'announcement', label: 'Announcement' },
  { value: 'session_reminder', label: 'Session Reminder' },
  { value: 'survey_reminder', label: 'Survey Reminder' },
  { value: 'challenge_reminder', label: 'Challenge Reminder' },
  { value: 'opportunity_deadline', label: 'Opportunity Deadline' },
  { value: 'general', label: 'General' },
];

export default function NotificationsPage() {
  const [campaigns, setCampaigns] = useState<NotificationCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    body: '',
    notification_type: 'general' as NotificationType,
  });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const fetchCampaigns = async () => {
    try {
      const { data, error } = await supabase
        .from('notification_campaigns')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setCampaigns(data || []);
    } catch (error) {
      console.error('Error fetching campaigns:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase.from('notification_campaigns').insert([{
        title: formData.title,
        body: formData.body,
        notification_type: formData.notification_type,
        status: 'draft',
        created_by: user?.id,
      }]);
      if (error) throw error;
      toast({ title: 'Success', description: 'Campaign created' });
      setDialogOpen(false);
      setFormData({ title: '', body: '', notification_type: 'general' });
      fetchCampaigns();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const sendCampaign = async (id: string) => {
    try {
      const { error } = await supabase.from('notification_campaigns').update({
        status: 'sent',
        sent_at: new Date().toISOString(),
      }).eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Campaign sent' });
      fetchCampaigns();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <AdminLayout title="Notifications">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Notifications</h2>
            <p className="text-muted-foreground">Create and manage notification campaigns</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" /> Create Campaign</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Notification Campaign</DialogTitle>
                <DialogDescription>Send notifications to your community</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Title *</Label>
                  <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={formData.notification_type} onValueChange={(value: NotificationType) => setFormData({ ...formData, notification_type: value })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {TYPES.map((t) => (<SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Message *</Label>
                  <Textarea value={formData.body} onChange={(e) => setFormData({ ...formData, body: e.target.value })} rows={4} required />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={saving}>
                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
            ) : campaigns.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">No campaigns yet</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {campaigns.map((campaign) => (
                    <TableRow key={campaign.id}>
                      <TableCell className="font-medium">{campaign.title}</TableCell>
                      <TableCell><Badge variant="outline">{campaign.notification_type}</Badge></TableCell>
                      <TableCell>
                        <Badge variant={campaign.status === 'sent' ? 'default' : 'secondary'}>{campaign.status}</Badge>
                      </TableCell>
                      <TableCell>{format(new Date(campaign.created_at), 'MMM d, yyyy')}</TableCell>
                      <TableCell className="text-right">
                        {campaign.status === 'draft' && (
                          <Button variant="ghost" size="sm" onClick={() => sendCampaign(campaign.id)}>
                            <Send className="h-4 w-4 mr-2" /> Send
                          </Button>
                        )}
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
