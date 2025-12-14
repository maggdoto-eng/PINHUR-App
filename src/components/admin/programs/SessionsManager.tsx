import React, { useEffect, useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Plus, Pencil, Trash2, Loader2, FileText, X, Upload, Users } from 'lucide-react';
import { format } from 'date-fns';

interface Session {
  id: string;
  program_id: string;
  day_id: string | null;
  title: string;
  description: string | null;
  session_date: string;
  start_time: string;
  end_time: string | null;
  location: string | null;
  facilitator_name: string | null;
  facilitator_organization: string | null;
  learning_outcomes: any;
  reflection_prompt: string | null;
  status: string | null;
  allow_self_attendance: boolean | null;
  is_published: boolean | null;
}

interface Day {
  id: string;
  day_number: number;
  title: string;
}

interface Speaker {
  id: string;
  name: string;
  organization: string | null;
}

interface SessionResource {
  id: string;
  session_id: string;
  title: string;
  url: string;
  resource_type: string | null;
}

interface SessionsManagerProps {
  programId: string;
}

export function SessionsManager({ programId }: SessionsManagerProps) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [days, setDays] = useState<Day[]>([]);
  const [speakers, setSpeakers] = useState<Speaker[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [resourcesDialogOpen, setResourcesDialogOpen] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [sessionResources, setSessionResources] = useState<SessionResource[]>([]);
  const [resourcesLoading, setResourcesLoading] = useState(false);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedSpeakerIds, setSelectedSpeakerIds] = useState<string[]>([]);
  const [newFacilitatorName, setNewFacilitatorName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    day_id: '',
    title: '',
    description: '',
    session_date: '',
    start_time: '',
    end_time: '',
    location: '',
    facilitator_name: '',
    facilitator_organization: '',
    learning_outcomes: '',
    reflection_enabled: false,
    reflection_prompt: '',
    status: 'upcoming',
    allow_self_attendance: true,
    is_published: true,
  });
  const { toast } = useToast();

  const fetchData = async () => {
    try {
      const [sessionsResult, daysResult, speakersResult] = await Promise.all([
        supabase
          .from('sessions')
          .select('*')
          .eq('program_id', programId)
          .order('session_date', { ascending: true })
          .order('start_time', { ascending: true }),
        supabase
          .from('program_days')
          .select('id, day_number, title')
          .eq('program_id', programId)
          .order('day_number', { ascending: true }),
        supabase
          .from('program_speakers')
          .select('id, name, organization')
          .eq('program_id', programId)
          .order('name', { ascending: true }),
      ]);

      if (sessionsResult.error) throw sessionsResult.error;
      if (daysResult.error) throw daysResult.error;
      if (speakersResult.error) throw speakersResult.error;

      setSessions(sessionsResult.data || []);
      setDays(daysResult.data || []);
      setSpeakers(speakersResult.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({ title: 'Error', description: 'Failed to load sessions', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [programId]);

  const fetchSessionSpeakers = async (sessionId: string) => {
    const { data } = await supabase
      .from('session_speakers')
      .select('speaker_id')
      .eq('session_id', sessionId);
    return data?.map(s => s.speaker_id) || [];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.session_date || !formData.start_time) {
      toast({ title: 'Error', description: 'Title, date, and start time are required', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      const outcomes = formData.learning_outcomes
        .split('\n')
        .map(s => s.trim())
        .filter(s => s.length > 0);

      // Build facilitator names from selected speakers
      const selectedSpeakerNames = speakers
        .filter(s => selectedSpeakerIds.includes(s.id))
        .map(s => s.name);
      const allFacilitators = [...selectedSpeakerNames];
      
      // Add new facilitator if provided
      if (newFacilitatorName.trim()) {
        allFacilitators.push(newFacilitatorName.trim());
      }

      const sessionData = {
        program_id: programId,
        day_id: formData.day_id || null,
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        session_date: formData.session_date,
        start_time: formData.start_time,
        end_time: formData.end_time || null,
        location: formData.location.trim() || null,
        facilitator_name: allFacilitators.join(', ') || null,
        facilitator_organization: formData.facilitator_organization.trim() || null,
        learning_outcomes: outcomes.length > 0 ? outcomes : null,
        reflection_prompt: formData.reflection_enabled ? 'After the session, take a moment to reflect on what you learned and how you will apply it.' : null,
        status: formData.status,
        allow_self_attendance: formData.allow_self_attendance,
        is_published: formData.is_published,
      };

      let sessionId = editingSession?.id;

      if (editingSession) {
        const { error } = await supabase
          .from('sessions')
          .update(sessionData)
          .eq('id', editingSession.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('sessions')
          .insert([sessionData])
          .select()
          .single();
        if (error) throw error;
        sessionId = data.id;
      }

      // Update session_speakers junction table
      if (sessionId) {
        // Remove existing speakers
        await supabase.from('session_speakers').delete().eq('session_id', sessionId);
        
        // Add selected speakers
        if (selectedSpeakerIds.length > 0) {
          const speakerInserts = selectedSpeakerIds.map(speakerId => ({
            session_id: sessionId,
            speaker_id: speakerId,
          }));
          await supabase.from('session_speakers').insert(speakerInserts);
        }

        // Create new speaker if new name was provided
        if (newFacilitatorName.trim()) {
          await supabase.from('program_speakers').insert([{
            program_id: programId,
            name: newFacilitatorName.trim(),
          }]);
        }
      }

      toast({ title: 'Success', description: editingSession ? 'Session updated successfully' : 'Session created successfully' });

      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (session: Session) => {
    setEditingSession(session);
    const outcomes = Array.isArray(session.learning_outcomes) 
      ? session.learning_outcomes.join('\n') 
      : '';
    
    // Fetch session speakers
    const speakerIds = await fetchSessionSpeakers(session.id);
    setSelectedSpeakerIds(speakerIds);
    setNewFacilitatorName('');

    setFormData({
      day_id: session.day_id || '',
      title: session.title,
      description: session.description || '',
      session_date: session.session_date,
      start_time: session.start_time,
      end_time: session.end_time || '',
      location: session.location || '',
      facilitator_name: session.facilitator_name || '',
      facilitator_organization: session.facilitator_organization || '',
      learning_outcomes: outcomes,
      reflection_enabled: !!session.reflection_prompt,
      reflection_prompt: session.reflection_prompt || '',
      status: session.status || 'upcoming',
      allow_self_attendance: session.allow_self_attendance ?? true,
      is_published: session.is_published ?? true,
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this session?')) return;

    try {
      const { error } = await supabase.from('sessions').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Session deleted successfully' });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const resetForm = () => {
    setEditingSession(null);
    setSelectedSpeakerIds([]);
    setNewFacilitatorName('');
    setFormData({
      day_id: '',
      title: '',
      description: '',
      session_date: '',
      start_time: '',
      end_time: '',
      location: '',
      facilitator_name: '',
      facilitator_organization: '',
      learning_outcomes: '',
      reflection_enabled: false,
      reflection_prompt: '',
      status: 'upcoming',
      allow_self_attendance: true,
      is_published: true,
    });
  };

  const getDayLabel = (dayId: string | null) => {
    if (!dayId) return '-';
    const day = days.find(d => d.id === dayId);
    return day ? `Day ${day.day_number}` : '-';
  };

  // Resource management functions
  const openResourcesDialog = async (sessionId: string) => {
    setSelectedSessionId(sessionId);
    setResourcesLoading(true);
    setResourcesDialogOpen(true);
    
    const { data, error } = await supabase
      .from('session_resources')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });
    
    if (!error) {
      setSessionResources(data || []);
    }
    setResourcesLoading(false);
  };

  const handleResourceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !selectedSessionId) return;

    setUploading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({ title: 'Error', description: 'Please log in again', variant: 'destructive' });
        return;
      }

      for (const file of Array.from(files)) {
        const fileExt = file.name.split('.').pop()?.toLowerCase();
        const fileName = `sessions/${selectedSessionId}/${Date.now()}-${file.name}`;

        const { error: uploadError } = await supabase.storage
          .from('program-assets')
          .upload(fileName, file, { upsert: true });

        if (uploadError) {
          toast({ title: 'Upload Error', description: uploadError.message, variant: 'destructive' });
          continue;
        }

        const { data: { publicUrl } } = supabase.storage
          .from('program-assets')
          .getPublicUrl(fileName);

        // Determine resource type
        let resourceType = 'document';
        if (['pdf'].includes(fileExt || '')) resourceType = 'pdf';
        else if (['ppt', 'pptx'].includes(fileExt || '')) resourceType = 'presentation';
        else if (['doc', 'docx'].includes(fileExt || '')) resourceType = 'document';
        else if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExt || '')) resourceType = 'image';

        await supabase.from('session_resources').insert([{
          session_id: selectedSessionId,
          title: file.name,
          url: publicUrl,
          resource_type: resourceType,
        }]);
      }

      // Refresh resources
      const { data } = await supabase
        .from('session_resources')
        .select('*')
        .eq('session_id', selectedSessionId)
        .order('created_at', { ascending: true });
      setSessionResources(data || []);

      toast({ title: 'Success', description: 'Resources uploaded successfully' });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveResource = async (resourceId: string) => {
    try {
      const { error } = await supabase.from('session_resources').delete().eq('id', resourceId);
      if (error) throw error;
      setSessionResources(prev => prev.filter(r => r.id !== resourceId));
      toast({ title: 'Success', description: 'Resource removed' });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const toggleSpeakerSelection = (speakerId: string) => {
    setSelectedSpeakerIds(prev => 
      prev.includes(speakerId) 
        ? prev.filter(id => id !== speakerId)
        : [...prev, speakerId]
    );
  };

  const getResourceCount = (sessionId: string) => {
    // We don't have this in state, but we can show a button anyway
    return null;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Sessions</CardTitle>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" /> Add Session
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingSession ? 'Edit Session' : 'Add Session'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Session Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g., Effective Communication 101"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="day_id">Assign to Day</Label>
                  <Select value={formData.day_id || "none"} onValueChange={(v) => setFormData({ ...formData, day_id: v === "none" ? "" : v })}>
                    <SelectTrigger id="day_id">
                      <SelectValue placeholder="Select a day..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No day assigned</SelectItem>
                      {days.map((day) => (
                        <SelectItem key={day.id} value={day.id}>
                          Day {day.day_number} - {day.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="session_date">Date *</Label>
                  <Input
                    id="session_date"
                    type="date"
                    value={formData.session_date}
                    onChange={(e) => setFormData({ ...formData, session_date: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="start_time">Start Time *</Label>
                  <Input
                    id="start_time"
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_time">End Time</Label>
                  <Input
                    id="end_time"
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="e.g., Hall A, Aror University"
                />
              </div>

              {/* Facilitators Section */}
              <div className="space-y-3 border rounded-lg p-4">
                <Label className="text-base font-medium">Facilitators</Label>
                
                {speakers.length > 0 && (
                  <div className="space-y-2">
                    <Label className="text-sm text-muted-foreground">Select from existing speakers:</Label>
                    <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                      {speakers.map((speaker) => (
                        <div key={speaker.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`speaker-${speaker.id}`}
                            checked={selectedSpeakerIds.includes(speaker.id)}
                            onCheckedChange={() => toggleSpeakerSelection(speaker.id)}
                          />
                          <label
                            htmlFor={`speaker-${speaker.id}`}
                            className="text-sm cursor-pointer"
                          >
                            {speaker.name}
                            {speaker.organization && <span className="text-muted-foreground"> ({speaker.organization})</span>}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="new_facilitator" className="text-sm text-muted-foreground">
                    Or add a new facilitator (will be added to Speakers):
                  </Label>
                  <Input
                    id="new_facilitator"
                    value={newFacilitatorName}
                    onChange={(e) => setNewFacilitatorName(e.target.value)}
                    placeholder="e.g., Mr. Ahmed Khan"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="facilitator_organization">Organization (for display)</Label>
                  <Input
                    id="facilitator_organization"
                    value={formData.facilitator_organization}
                    onChange={(e) => setFormData({ ...formData, facilitator_organization: e.target.value })}
                    placeholder="e.g., UNODC"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  placeholder="Brief session description..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="learning_outcomes">Learning Outcomes (one per line)</Label>
                <Textarea
                  id="learning_outcomes"
                  value={formData.learning_outcomes}
                  onChange={(e) => setFormData({ ...formData, learning_outcomes: e.target.value })}
                  rows={4}
                  placeholder="Master the fundamentals of clear communication&#10;Understand verbal and non-verbal techniques&#10;Learn active listening skills"
                />
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  id="reflection_enabled"
                  checked={formData.reflection_enabled}
                  onCheckedChange={(c) => setFormData({ ...formData, reflection_enabled: c })}
                />
                <Label htmlFor="reflection_enabled">Enable Reflections</Label>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="upcoming">Upcoming</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2 pt-8">
                  <Switch
                    id="allow_self_attendance"
                    checked={formData.allow_self_attendance}
                    onCheckedChange={(c) => setFormData({ ...formData, allow_self_attendance: c })}
                  />
                  <Label htmlFor="allow_self_attendance" className="text-sm">Self Attendance</Label>
                </div>
                <div className="flex items-center gap-2 pt-8">
                  <Switch
                    id="is_published"
                    checked={formData.is_published}
                    onCheckedChange={(c) => setFormData({ ...formData, is_published: c })}
                  />
                  <Label htmlFor="is_published" className="text-sm">Published</Label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {editingSession ? 'Update' : 'Create'}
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
        ) : sessions.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No sessions yet. Add sessions to build your program schedule.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Session</TableHead>
                <TableHead>Day</TableHead>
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
                  <TableCell>
                    <div>
                      <p className="font-medium">{session.title}</p>
                      {!session.is_published && (
                        <Badge variant="outline" className="text-xs">Draft</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{getDayLabel(session.day_id)}</TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {format(new Date(session.session_date), 'MMM d, yyyy')}
                      <br />
                      <span className="text-muted-foreground">
                        {session.start_time?.slice(0, 5)}
                        {session.end_time && ` - ${session.end_time.slice(0, 5)}`}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{session.location || '-'}</TableCell>
                  <TableCell className="text-sm">{session.facilitator_name || '-'}</TableCell>
                  <TableCell>
                    <Badge variant={session.status === 'completed' ? 'secondary' : 'default'}>
                      {session.status || 'upcoming'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => openResourcesDialog(session.id)}
                        title="Manage Resources"
                      >
                        <FileText className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(session)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(session.id)}>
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

      {/* Resources Dialog */}
      <Dialog open={resourcesDialogOpen} onOpenChange={setResourcesDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Session Resources</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.gif,.webp"
                className="hidden"
                ref={fileInputRef}
                onChange={handleResourceUpload}
              />
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                Upload Resources
              </Button>
              <span className="text-xs text-muted-foreground">PDF, Word, PPT, Images</span>
            </div>

            {resourcesLoading ? (
              <div className="flex justify-center py-4">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : sessionResources.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">No resources uploaded yet.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {sessionResources.map((resource) => (
                  <div key={resource.id} className="flex items-center justify-between p-2 border rounded-lg">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <a 
                        href={resource.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-sm truncate hover:underline text-primary"
                      >
                        {resource.title}
                      </a>
                      <Badge variant="outline" className="text-xs flex-shrink-0">
                        {resource.resource_type || 'file'}
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveResource(resource.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
