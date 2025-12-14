import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Loader2, Save, Copy, RefreshCw } from 'lucide-react';
import { DaysManager } from './DaysManager';
import { SessionsManager } from './SessionsManager';
import { SpeakersManager } from './SpeakersManager';
import { ResourcesManager } from './ResourcesManager';
import { AttendanceView } from './AttendanceView';
import { SessionSurveysManager } from './SessionSurveysManager';
import { ImageUpload } from './ImageUpload';
import { PartnersManager } from './PartnersManager';
import { ParticipantsManager } from './ParticipantsManager';
import { differenceInDays, parseISO } from 'date-fns';

interface ProgramEditorProps {
  programId: string | null;
  onBack: () => void;
}

interface ProgramFormData {
  name: string;
  display_title: string;
  description: string;
  location: string;
  start_date: string;
  end_date: string;
  number_of_days: string;
  target_participants: string;
  visibility: string;
  status: string;
  join_code: string;
  logo_url: string;
  primary_color: string;
  secondary_color: string;
  theme_text: string;
}

const generateJoinCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

const calculateDays = (startDate: string, endDate: string): number => {
  if (!startDate || !endDate) return 0;
  try {
    const start = parseISO(startDate);
    const end = parseISO(endDate);
    return Math.max(1, differenceInDays(end, start) + 1);
  } catch {
    return 0;
  }
};

export function ProgramEditor({ programId, onBack }: ProgramEditorProps) {
  const [loading, setLoading] = useState(!!programId);
  const [saving, setSaving] = useState(false);
  const [currentProgramId, setCurrentProgramId] = useState<string | null>(programId);
  const [formData, setFormData] = useState<ProgramFormData>({
    name: '',
    display_title: '',
    description: '',
    location: '',
    start_date: '',
    end_date: '',
    number_of_days: '',
    target_participants: '',
    visibility: 'public',
    status: 'planned',
    join_code: generateJoinCode(),
    logo_url: '',
    primary_color: '#10b981',
    secondary_color: '#059669',
    theme_text: '',
  });
  const { toast } = useToast();

  useEffect(() => {
    if (programId) {
      fetchProgram();
    }
  }, [programId]);

  const fetchProgram = async () => {
    try {
      const { data, error } = await supabase
        .from('programs')
        .select('*')
        .eq('id', programId)
        .single();

      if (error) throw error;

      setFormData({
        name: data.name || '',
        display_title: data.display_title || '',
        description: data.description || '',
        location: data.location || '',
        start_date: data.start_date || '',
        end_date: data.end_date || '',
        number_of_days: data.number_of_days?.toString() || '',
        target_participants: data.target_participants?.toString() || '',
        visibility: data.visibility || 'public',
        status: data.status || 'planned',
        join_code: data.join_code || generateJoinCode(),
        logo_url: data.logo_url || '',
        primary_color: data.primary_color || '#10b981',
        secondary_color: data.secondary_color || '#059669',
        theme_text: data.theme_text || '',
      });
    } catch (error) {
      console.error('Error fetching program:', error);
      toast({ title: 'Error', description: 'Failed to load program', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast({ title: 'Error', description: 'Program name is required', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      // Auto-calculate number of days
      const calculatedDays = calculateDays(formData.start_date, formData.end_date);
      
      const programData = {
        name: formData.name.trim(),
        display_title: formData.display_title.trim() || null,
        description: formData.description.trim() || null,
        location: formData.location.trim() || null,
        start_date: formData.start_date || null,
        end_date: formData.end_date || null,
        number_of_days: calculatedDays || (formData.number_of_days ? parseInt(formData.number_of_days) : null),
        target_participants: formData.target_participants ? parseInt(formData.target_participants) : null,
        visibility: formData.visibility,
        status: formData.status,
        join_code: formData.join_code,
        logo_url: formData.logo_url || null,
        primary_color: formData.primary_color || '#10b981',
        secondary_color: formData.secondary_color || '#059669',
        theme_text: formData.theme_text.trim() || null,
      };

      if (currentProgramId) {
        const { error } = await supabase
          .from('programs')
          .update(programData)
          .eq('id', currentProgramId);
        if (error) throw error;
        toast({ title: 'Success', description: 'Program updated successfully' });
      } else {
        const { data, error } = await supabase
          .from('programs')
          .insert([programData])
          .select()
          .single();
        if (error) throw error;
        setCurrentProgramId(data.id);
        toast({ title: 'Success', description: 'Program created successfully' });
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const regenerateJoinCode = () => {
    setFormData({ ...formData, join_code: generateJoinCode() });
  };

  const copyJoinCode = () => {
    navigator.clipboard.writeText(formData.join_code);
    toast({ title: 'Copied!', description: 'Join code copied to clipboard' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              {currentProgramId ? 'Edit Program' : 'Create Program'}
            </h2>
            <p className="text-muted-foreground">
              {currentProgramId ? formData.name : 'Set up a new community program'}
            </p>
          </div>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save Program
        </Button>
      </div>

      <Tabs defaultValue="details" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="details">Details</TabsTrigger>
          {currentProgramId && (
            <>
              <TabsTrigger value="days">Days & Schedule</TabsTrigger>
              <TabsTrigger value="sessions">Sessions</TabsTrigger>
              <TabsTrigger value="speakers">Speakers</TabsTrigger>
              <TabsTrigger value="partners">Donors/Partners</TabsTrigger>
              <TabsTrigger value="participants">Participants</TabsTrigger>
              <TabsTrigger value="resources">Resources</TabsTrigger>
              <TabsTrigger value="surveys">Surveys</TabsTrigger>
              <TabsTrigger value="attendance">Attendance</TabsTrigger>
            </>
          )}
        </TabsList>

        {/* Details Tab */}
        <TabsContent value="details" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Basic Info Card */}
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Program Logo</Label>
                  <ImageUpload
                    currentUrl={formData.logo_url}
                    onUpload={(url) => setFormData({ ...formData, logo_url: url })}
                    folder={`programs/${currentProgramId || 'new'}/logo`}
                    variant="logo"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name">Program Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Aror Culture & Innovation Program"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="display_title">Short Display Title</Label>
                  <Input
                    id="display_title"
                    value={formData.display_title}
                    onChange={(e) => setFormData({ ...formData, display_title: e.target.value })}
                    placeholder="e.g., ACIP - Aror University"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="theme_text">Theme/Category (optional)</Label>
                  <Input
                    id="theme_text"
                    value={formData.theme_text}
                    onChange={(e) => setFormData({ ...formData, theme_text: e.target.value })}
                    placeholder="e.g., Leadership, Innovation, Youth Empowerment"
                  />
                  <p className="text-xs text-muted-foreground">This text will appear in place of "Youth" on the program card</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={4}
                    placeholder="Describe the program..."
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Location (Venue, City)</Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g., Aror University, Sukkur"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Schedule & Settings Card */}
            <Card>
              <CardHeader>
                <CardTitle>Schedule & Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="start_date">Start Date</Label>
                    <Input
                      id="start_date"
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="end_date">End Date</Label>
                    <Input
                      id="end_date"
                      type="date"
                      value={formData.end_date}
                      onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="number_of_days">Number of Days</Label>
                    <Input
                      id="number_of_days"
                      type="number"
                      min="1"
                      value={formData.start_date && formData.end_date 
                        ? calculateDays(formData.start_date, formData.end_date).toString() 
                        : formData.number_of_days}
                      disabled={!!(formData.start_date && formData.end_date)}
                      onChange={(e) => setFormData({ ...formData, number_of_days: e.target.value })}
                      placeholder="Auto-calculated"
                    />
                    {formData.start_date && formData.end_date && (
                      <p className="text-xs text-muted-foreground">Auto-calculated from dates</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="target_participants">Target Participants</Label>
                    <Input
                      id="target_participants"
                      type="number"
                      min="1"
                      value={formData.target_participants}
                      onChange={(e) => setFormData({ ...formData, target_participants: e.target.value })}
                      placeholder="e.g., 100"
                    />
                  </div>
                </div>

                {/* Branding Colors */}
                <div className="space-y-2">
                  <Label>Branding Colors</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label htmlFor="primary_color" className="text-xs text-muted-foreground">Primary Color</Label>
                      <div className="flex gap-2">
                        <Input
                          id="primary_color"
                          type="color"
                          value={formData.primary_color}
                          onChange={(e) => setFormData({ ...formData, primary_color: e.target.value })}
                          className="w-12 h-10 p-1 cursor-pointer"
                        />
                        <Input
                          value={formData.primary_color}
                          onChange={(e) => setFormData({ ...formData, primary_color: e.target.value })}
                          placeholder="#10b981"
                          className="flex-1"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="secondary_color" className="text-xs text-muted-foreground">Secondary Color</Label>
                      <div className="flex gap-2">
                        <Input
                          id="secondary_color"
                          type="color"
                          value={formData.secondary_color}
                          onChange={(e) => setFormData({ ...formData, secondary_color: e.target.value })}
                          className="w-12 h-10 p-1 cursor-pointer"
                        />
                        <Input
                          value={formData.secondary_color}
                          onChange={(e) => setFormData({ ...formData, secondary_color: e.target.value })}
                          placeholder="#059669"
                          className="flex-1"
                        />
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">These colors will be used for program branding in the app and charts</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="visibility">Visibility</Label>
                    <Select value={formData.visibility} onValueChange={(v) => setFormData({ ...formData, visibility: v })}>
                      <SelectTrigger id="visibility">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="public">Public (shown in Available Programs)</SelectItem>
                        <SelectItem value="private">Private (joinable only by code)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
                      <SelectTrigger id="status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="planned">Planned</SelectItem>
                        <SelectItem value="upcoming">Upcoming</SelectItem>
                        <SelectItem value="ongoing">Ongoing</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Join Code */}
                <div className="space-y-2">
                  <Label>Join Code</Label>
                  <div className="flex gap-2">
                    <Input
                      value={formData.join_code}
                      onChange={(e) => setFormData({ ...formData, join_code: e.target.value.toUpperCase() })}
                      className="font-mono"
                    />
                    <Button variant="outline" size="icon" onClick={copyJoinCode} title="Copy code">
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="icon" onClick={regenerateJoinCode} title="Generate new code">
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Participants use this code to join the program
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {!currentProgramId && (
            <Card className="bg-muted/50">
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">
                  Save the program first to add days, sessions, speakers, and resources.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Days & Schedule Tab */}
        {currentProgramId && (
          <TabsContent value="days">
            <DaysManager programId={currentProgramId} />
          </TabsContent>
        )}

        {/* Sessions Tab */}
        {currentProgramId && (
          <TabsContent value="sessions">
            <SessionsManager programId={currentProgramId} />
          </TabsContent>
        )}

        {/* Speakers Tab */}
        {currentProgramId && (
          <TabsContent value="speakers">
            <SpeakersManager programId={currentProgramId} />
          </TabsContent>
        )}

        {/* Donors/Partners Tab */}
        {currentProgramId && (
          <TabsContent value="partners">
            <PartnersManager programId={currentProgramId} />
          </TabsContent>
        )}

        {/* Participants Tab */}
        {currentProgramId && (
          <TabsContent value="participants">
            <ParticipantsManager programId={currentProgramId} />
          </TabsContent>
        )}

        {/* Resources Tab */}
        {currentProgramId && (
          <TabsContent value="resources">
            <ResourcesManager programId={currentProgramId} />
          </TabsContent>
        )}

        {/* Surveys Tab */}
        {currentProgramId && (
          <TabsContent value="surveys">
            <SessionSurveysManager programId={currentProgramId} />
          </TabsContent>
        )}

        {/* Attendance Tab */}
        {currentProgramId && (
          <TabsContent value="attendance">
            <AttendanceView programId={currentProgramId} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
