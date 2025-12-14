import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Calendar, MapPin, User, CheckCircle, FileText, Link as LinkIcon, Presentation } from 'lucide-react';
import { useSessionDetail, useSessionResources } from '@/hooks/useProgramsData';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { SessionSurvey } from './SessionSurvey';

interface SessionDetailProps {
  sessionId: string;
  programId: string;
  onBack: () => void;
}

export function SessionDetail({ sessionId, programId, onBack }: SessionDetailProps) {
  const { user } = useAuth();
  const { session, program, day, loading } = useSessionDetail(sessionId, programId);
  const [prefetched, setPrefetched] = useState(false);
  useEffect(() => {
    if (!prefetched) setTimeout(() => setPrefetched(true), 150);
  }, [prefetched]);
  const { resources, loading: resourcesLoading } = useSessionResources(sessionId);
  
  const [reflection, setReflection] = useState('');
  const [existingReflection, setExistingReflection] = useState<string | null>(null);
  const [savingReflection, setSavingReflection] = useState(false);
  const [attended, setAttended] = useState(false);
  const [markingAttendance, setMarkingAttendance] = useState(false);

  // Fetch existing reflection and attendance
  useEffect(() => {
    const fetchUserData = async () => {
      if (!user || !sessionId) return;

      const [reflectionResult, attendanceResult] = await Promise.all([
        supabase
          .from('session_reflections')
          .select('reflection_text')
          .eq('session_id', sessionId)
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('session_attendance')
          .select('id')
          .eq('session_id', sessionId)
          .eq('user_id', user.id)
          .maybeSingle()
      ]);

      if (reflectionResult.data) {
        setReflection(reflectionResult.data.reflection_text);
        setExistingReflection(reflectionResult.data.reflection_text);
      }

      if (attendanceResult.data) {
        setAttended(true);
      }
    };

    fetchUserData();
  }, [user, sessionId]);

  const handleSaveReflection = async () => {
    if (!user || !reflection.trim()) return;

    setSavingReflection(true);
    try {
      if (existingReflection) {
        const { error } = await supabase
          .from('session_reflections')
          .update({ reflection_text: reflection.trim() })
          .eq('session_id', sessionId)
          .eq('user_id', user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('session_reflections')
          .insert({
            session_id: sessionId,
            user_id: user.id,
            reflection_text: reflection.trim()
          });
        if (error) throw error;
      }
      
      setExistingReflection(reflection.trim());
      toast.success('Reflection saved!');
    } catch (error) {
      console.error('Error saving reflection:', error);
      toast.error('Failed to save reflection');
    } finally {
      setSavingReflection(false);
    }
  };

  const handleToggleAttendance = async (checked: boolean) => {
    if (!user) return;

    setMarkingAttendance(true);
    try {
      if (checked) {
        const { error } = await supabase
          .from('session_attendance')
          .insert({
            session_id: sessionId,
            user_id: user.id,
            marked_by: user.id
          });
        if (error) throw error;
        setAttended(true);
        toast.success('Attendance marked!');
      } else {
        const { error } = await supabase
          .from('session_attendance')
          .delete()
          .eq('session_id', sessionId)
          .eq('user_id', user.id);
        if (error) throw error;
        setAttended(false);
        toast.success('Attendance removed');
      }
    } catch (error) {
      console.error('Error updating attendance:', error);
      toast.error('Failed to update attendance');
    } finally {
      setMarkingAttendance(false);
    }
  };

  const getResourceIcon = (type: string | null) => {
    switch (type) {
      case 'link':
        return <LinkIcon className="h-5 w-5 text-primary" />;
      case 'presentation':
        return <Presentation className="h-5 w-5 text-primary" />;
      default:
        return <FileText className="h-5 w-5 text-primary" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 bg-card border-b">
          <div className="flex items-center gap-3 px-4 py-3">
            <Button variant="ghost" size="icon" onClick={onBack}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <Skeleton className="h-5 w-32" />
          </div>
        </header>
        <div className="p-4 space-y-4">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Session not found</p>
      </div>
    );
  }

  const learningOutcomes = (session.learning_outcomes as string[]) || [];

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-lg border-b border-border/50">
        <div className="flex items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="font-semibold text-foreground">Session Details</h1>
        </div>
      </header>

      <div className="p-4 space-y-6">
        {/* Session Title */}
        <div>
          <h2 className="text-xl font-bold text-foreground">{session.title}</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {day ? `Day ${day.day_number} • ` : ''}
            {program?.display_title || program?.name}
          </p>
        </div>

        {/* Session Info Card */}
        <Card className="p-4 space-y-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Calendar className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Date & Time</p>
              <p className="text-sm text-muted-foreground">
                {session.session_date && format(new Date(session.session_date), 'EEEE, MMMM d, yyyy')}
                <br />
                {session.start_time?.slice(0, 5)} – {session.end_time?.slice(0, 5)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <MapPin className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Location</p>
              <p className="text-sm text-muted-foreground">{session.location || 'To be announced'}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Facilitator</p>
              <p className="text-sm text-muted-foreground">
                {session.facilitator_name || 'TBD'}
                {session.facilitator_organization && ` (${session.facilitator_organization})`}
              </p>
            </div>
          </div>
        </Card>

        {/* Pre-Session Survey */}
        <SessionSurvey sessionId={sessionId} surveyType="pre" />

        {/* What You'll Learn */}
        {learningOutcomes.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold text-foreground">What you'll learn</h3>
            <Card className="p-4 space-y-3">
              {learningOutcomes.map((outcome, index) => (
                <div key={index} className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-foreground">{outcome}</p>
                </div>
              ))}
            </Card>
          </div>
        )}

        {/* Resources */}
        {!resourcesLoading && resources.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold text-foreground">Resources</h3>
            <div className="space-y-2">
              {resources.map((resource) => (
                <Card 
                  key={resource.id}
                  className="p-3 flex items-center gap-3 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => window.open(resource.url, '_blank')}
                >
                  <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                    {getResourceIcon(resource.resource_type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-medium text-foreground text-sm truncate">{resource.title}</h4>
                    <p className="text-xs text-muted-foreground uppercase">{resource.resource_type || 'File'}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Reflection */}
        {session.reflection_prompt && (
          <div className="space-y-3">
            <h3 className="font-semibold text-foreground">Reflection</h3>
            <Card className="p-4 space-y-3">
              <p className="text-sm text-muted-foreground">
                Take a moment to reflect on what you learned and how you will apply it.
              </p>
              <Textarea
                placeholder="Write 2-3 lines about what you learned and how you'll apply it..."
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                className="min-h-[100px]"
              />
              <Button 
                variant="link" 
                className="p-0 h-auto text-primary"
                onClick={handleSaveReflection}
                disabled={savingReflection || !reflection.trim()}
              >
                {savingReflection ? 'Saving...' : existingReflection ? 'Update Reflection' : 'Save Reflection'}
              </Button>
            </Card>
          </div>
        )}

        {/* Post-Session Survey */}
        <SessionSurvey sessionId={sessionId} surveyType="post" />
        {session.allow_self_attendance && (
          <Card className="p-4 bg-primary/5 border-primary/20">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-foreground">Mark as Attended</h4>
                <p className="text-sm text-muted-foreground">Confirm your attendance for this session</p>
              </div>
              <Switch
                checked={attended}
                onCheckedChange={handleToggleAttendance}
                disabled={markingAttendance}
              />
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
