import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, CheckCircle2, FileText, MessageSquare, Lightbulb, Wrench } from 'lucide-react';
import { Json } from '@/integrations/supabase/types';
import { RichContentInput, ContentItem } from './RichContentInput';

interface Session {
  id: string;
  title: string;
  session_date: string;
}

interface SessionProceeding {
  id?: string;
  session_id: string;
  summary: ContentItem;
  key_points: ContentItem;
  activities: ContentItem;
  tools_frameworks: ContentItem;
}

interface ProceedingsNotesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  program: { id: string; name: string };
  report: { id: string; program_id: string };
  onSuccess: () => void;
}

export function ProceedingsNotesDialog({ 
  open, 
  onOpenChange, 
  program, 
  report,
  onSuccess 
}: ProceedingsNotesDialogProps) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [proceedings, setProceedings] = useState<Map<string, SessionProceeding>>(new Map());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSession, setActiveSession] = useState<string>('');

  const defaultContent = (): ContentItem => ({ type: 'text', value: '' });
  const defaultBullets = (): ContentItem => ({ type: 'bullets', value: JSON.stringify(['']) });

  useEffect(() => {
    if (open) {
      fetchSessionsAndProceedings();
    }
  }, [open, program.id, report.id]);

  const parseContent = (value: string | Json | null, defaultType: 'text' | 'bullets' = 'text'): ContentItem => {
    if (!value) return defaultType === 'bullets' ? defaultBullets() : defaultContent();
    
    // Handle string values
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        if (parsed.type && typeof parsed.value !== 'undefined') {
          return parsed as ContentItem;
        }
      } catch {
        // Legacy plain text
        return { type: 'text', value };
      }
    }
    
    // Handle array values (legacy format)
    if (Array.isArray(value)) {
      return { type: 'bullets', value: JSON.stringify(value.length > 0 ? value : ['']) };
    }
    
    // Handle object values (ContentItem format)
    if (typeof value === 'object' && value !== null) {
      const obj = value as Record<string, unknown>;
      if (obj.type && typeof obj.value !== 'undefined') {
        return obj as unknown as ContentItem;
      }
    }
    
    return defaultType === 'bullets' ? defaultBullets() : defaultContent();
  };

  const fetchSessionsAndProceedings = async () => {
    setLoading(true);
    try {
      // Fetch sessions for the program
      const { data: sessionsData } = await supabase
        .from('sessions')
        .select('id, title, session_date')
        .eq('program_id', program.id)
        .order('session_date');

      setSessions(sessionsData || []);

      if (sessionsData && sessionsData.length > 0) {
        setActiveSession(sessionsData[0].id);
      }

      // Fetch existing proceedings
      const { data: proceedingsData } = await supabase
        .from('session_proceedings')
        .select('*')
        .eq('program_report_id', report.id);

      const procMap = new Map<string, SessionProceeding>();
      proceedingsData?.forEach(p => {
        procMap.set(p.session_id, {
          id: p.id,
          session_id: p.session_id,
          summary: parseContent(p.summary, 'text'),
          key_points: parseContent(p.key_points, 'bullets'),
          activities: parseContent(p.activities, 'bullets'),
          tools_frameworks: parseContent(p.tools_frameworks, 'bullets'),
        });
      });

      // Initialize empty proceedings for sessions without data
      sessionsData?.forEach(s => {
        if (!procMap.has(s.id)) {
          procMap.set(s.id, {
            session_id: s.id,
            summary: defaultContent(),
            key_points: defaultBullets(),
            activities: defaultBullets(),
            tools_frameworks: defaultBullets(),
          });
        }
      });

      setProceedings(procMap);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateProceeding = (sessionId: string, field: keyof SessionProceeding, value: ContentItem) => {
    setProceedings(prev => {
      const newMap = new Map(prev);
      const current = newMap.get(sessionId) || {
        session_id: sessionId,
        summary: defaultContent(),
        key_points: defaultBullets(),
        activities: defaultBullets(),
        tools_frameworks: defaultBullets(),
      };
      newMap.set(sessionId, { ...current, [field]: value });
      return newMap;
    });
  };

  const hasContent = (proc: SessionProceeding): boolean => {
    const checkValue = (item: ContentItem): boolean => {
      if (item.type === 'text') return !!item.value.trim();
      if (item.type === 'bullets') {
        try {
          const arr = JSON.parse(item.value);
          return arr.some((b: string) => b.trim());
        } catch {
          return false;
        }
      }
      if (item.type === 'image') return !!item.value;
      return false;
    };
    return checkValue(proc.summary) || checkValue(proc.key_points) || 
           checkValue(proc.activities) || checkValue(proc.tools_frameworks);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      for (const [sessionId, proceeding] of proceedings) {
        const data = {
          program_report_id: report.id,
          session_id: sessionId,
          summary: JSON.stringify(proceeding.summary),
          key_points: JSON.stringify(proceeding.key_points) as unknown as Json,
          activities: JSON.stringify(proceeding.activities) as unknown as Json,
          tools_frameworks: JSON.stringify(proceeding.tools_frameworks) as unknown as Json,
        };

        if (proceeding.id) {
          await supabase
            .from('session_proceedings')
            .update(data)
            .eq('id', proceeding.id);
        } else if (hasContent(proceeding)) {
          await supabase
            .from('session_proceedings')
            .insert(data);
        }
      }

      // Mark proceedings as completed
      await supabase
        .from('program_reports')
        .update({ proceedings_completed: true })
        .eq('id', report.id);

      toast.success('Proceedings notes saved successfully');
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving:', error);
      toast.error('Failed to save proceedings notes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col p-0">
        <DialogHeader className="flex-shrink-0 px-6 py-4 border-b bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-xl">Proceedings Notes</DialogTitle>
              <p className="text-sm text-muted-foreground">{program.name}</p>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <FileText className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">No sessions found for this program</p>
              </div>
            </div>
          ) : (
            <Tabs value={activeSession} onValueChange={setActiveSession} className="h-full flex flex-col">
              <div className="px-6 pt-4 flex-shrink-0">
                <TabsList className="w-full justify-start overflow-x-auto h-auto flex-wrap gap-1">
                  {sessions.map((session, index) => {
                    const proc = proceedings.get(session.id);
                    const completed = proc && hasContent(proc);
                    return (
                      <TabsTrigger 
                        key={session.id} 
                        value={session.id} 
                        className="flex items-center gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                      >
                        {completed && <CheckCircle2 className="h-3 w-3" />}
                        <span>Session {index + 1}</span>
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              </div>

              {sessions.map((session) => {
                const proc = proceedings.get(session.id);
                return (
                  <TabsContent key={session.id} value={session.id} className="flex-1 overflow-hidden mt-0 p-0">
                    <ScrollArea className="h-full">
                      <div className="p-6 space-y-6">
                        {/* Session Header */}
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold text-lg">{session.title}</h3>
                            <p className="text-sm text-muted-foreground">
                              {new Date(session.session_date).toLocaleDateString('en-US', {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                              })}
                            </p>
                          </div>
                          {proc && hasContent(proc) && (
                            <Badge className="bg-primary gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Has Content
                            </Badge>
                          )}
                        </div>

                        {/* Summary */}
                        <Card>
                          <CardHeader className="pb-3">
                            <div className="flex items-center gap-2">
                              <MessageSquare className="h-4 w-4 text-primary" />
                              <CardTitle className="text-base">Session Summary</CardTitle>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              A brief overview of what was covered in this session.
                            </p>
                          </CardHeader>
                          <CardContent>
                            <RichContentInput
                              label=""
                              value={proc?.summary || defaultContent()}
                              onChange={(value) => updateProceeding(session.id, 'summary', value)}
                              programId={program.id}
                            />
                          </CardContent>
                        </Card>

                        {/* Key Points */}
                        <Card>
                          <CardHeader className="pb-3">
                            <div className="flex items-center gap-2">
                              <Lightbulb className="h-4 w-4 text-amber-500" />
                              <CardTitle className="text-base">Key Points Raised</CardTitle>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Important discussion points, questions, and insights.
                            </p>
                          </CardHeader>
                          <CardContent>
                            <RichContentInput
                              label=""
                              value={proc?.key_points || defaultBullets()}
                              onChange={(value) => updateProceeding(session.id, 'key_points', value)}
                              programId={program.id}
                            />
                          </CardContent>
                        </Card>

                        {/* Activities */}
                        <Card>
                          <CardHeader className="pb-3">
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-muted-foreground" />
                              <CardTitle className="text-base">Activities / Methodology Used</CardTitle>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Training methods, exercises, and interactive activities conducted.
                            </p>
                          </CardHeader>
                          <CardContent>
                            <RichContentInput
                              label=""
                              value={proc?.activities || defaultBullets()}
                              onChange={(value) => updateProceeding(session.id, 'activities', value)}
                              programId={program.id}
                            />
                          </CardContent>
                        </Card>

                        {/* Tools & Frameworks */}
                        <Card>
                          <CardHeader className="pb-3">
                            <div className="flex items-center gap-2">
                              <Wrench className="h-4 w-4 text-muted-foreground" />
                              <CardTitle className="text-base">Tools / Frameworks Demonstrated</CardTitle>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Any specific tools, frameworks, or resources introduced.
                            </p>
                          </CardHeader>
                          <CardContent>
                            <RichContentInput
                              label=""
                              value={proc?.tools_frameworks || defaultBullets()}
                              onChange={(value) => updateProceeding(session.id, 'tools_frameworks', value)}
                              programId={program.id}
                            />
                          </CardContent>
                        </Card>
                      </div>
                    </ScrollArea>
                  </TabsContent>
                );
              })}
            </Tabs>
          )}
        </div>

        <DialogFooter className="px-6 py-4 border-t flex-shrink-0 bg-muted/30">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving || sessions.length === 0}>
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save & Complete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
