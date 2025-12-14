import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, Plus, X, CheckCircle2 } from 'lucide-react';
import { Json } from '@/integrations/supabase/types';

interface Session {
  id: string;
  title: string;
  session_date: string;
}

interface SessionProceeding {
  id?: string;
  session_id: string;
  summary: string;
  key_points: string[];
  activities: string[];
  tools_frameworks: string[];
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

  useEffect(() => {
    if (open) {
      fetchSessionsAndProceedings();
    }
  }, [open, program.id, report.id]);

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
          summary: p.summary || '',
          key_points: (p.key_points as string[]) || [],
          activities: (p.activities as string[]) || [],
          tools_frameworks: (p.tools_frameworks as string[]) || [],
        });
      });

      // Initialize empty proceedings for sessions without data
      sessionsData?.forEach(s => {
        if (!procMap.has(s.id)) {
          procMap.set(s.id, {
            session_id: s.id,
            summary: '',
            key_points: [],
            activities: [],
            tools_frameworks: [],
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

  const updateProceeding = (sessionId: string, field: keyof SessionProceeding, value: any) => {
    setProceedings(prev => {
      const newMap = new Map(prev);
      const current = newMap.get(sessionId) || {
        session_id: sessionId,
        summary: '',
        key_points: [],
        activities: [],
        tools_frameworks: [],
      };
      newMap.set(sessionId, { ...current, [field]: value });
      return newMap;
    });
  };

  const addBullet = (sessionId: string, field: 'key_points' | 'activities' | 'tools_frameworks') => {
    const current = proceedings.get(sessionId);
    if (current) {
      updateProceeding(sessionId, field, [...current[field], '']);
    }
  };

  const updateBullet = (sessionId: string, field: 'key_points' | 'activities' | 'tools_frameworks', index: number, value: string) => {
    const current = proceedings.get(sessionId);
    if (current) {
      const newArray = [...current[field]];
      newArray[index] = value;
      updateProceeding(sessionId, field, newArray);
    }
  };

  const removeBullet = (sessionId: string, field: 'key_points' | 'activities' | 'tools_frameworks', index: number) => {
    const current = proceedings.get(sessionId);
    if (current) {
      const newArray = current[field].filter((_, i) => i !== index);
      updateProceeding(sessionId, field, newArray);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      for (const [sessionId, proceeding] of proceedings) {
        const data = {
          program_report_id: report.id,
          session_id: sessionId,
          summary: proceeding.summary,
          key_points: proceeding.key_points.filter(k => k.trim()) as unknown as Json,
          activities: proceeding.activities.filter(a => a.trim()) as unknown as Json,
          tools_frameworks: proceeding.tools_frameworks.filter(t => t.trim()) as unknown as Json,
        };

        if (proceeding.id) {
          await supabase
            .from('session_proceedings')
            .update(data)
            .eq('id', proceeding.id);
        } else if (proceeding.summary || proceeding.key_points.length || proceeding.activities.length || proceeding.tools_frameworks.length) {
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

  const currentProceeding = proceedings.get(activeSession);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Proceedings Notes - {program.name}</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : sessions.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground">
            No sessions found for this program
          </div>
        ) : (
          <div className="flex-1 overflow-hidden flex flex-col">
            <Tabs value={activeSession} onValueChange={setActiveSession} className="flex-1 flex flex-col overflow-hidden">
              <TabsList className="w-full justify-start overflow-x-auto flex-shrink-0">
                {sessions.map((session, index) => {
                  const proc = proceedings.get(session.id);
                  const hasContent = proc && (proc.summary || proc.key_points.length > 0);
                  return (
                    <TabsTrigger key={session.id} value={session.id} className="flex items-center gap-1">
                      {hasContent && <CheckCircle2 className="h-3 w-3 text-primary" />}
                      Session {index + 1}
                    </TabsTrigger>
                  );
                })}
              </TabsList>

              {sessions.map((session) => (
                <TabsContent key={session.id} value={session.id} className="flex-1 overflow-hidden mt-4">
                  <ScrollArea className="h-[50vh]">
                    <div className="space-y-6 pr-4">
                      <div>
                        <h3 className="font-semibold mb-1">{session.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          {new Date(session.session_date).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label>Session Summary</Label>
                        <Textarea
                          value={proceedings.get(session.id)?.summary || ''}
                          onChange={(e) => updateProceeding(session.id, 'summary', e.target.value)}
                          placeholder="Summarize the session..."
                          rows={4}
                        />
                      </div>

                      <BulletSection
                        label="Key Points Raised"
                        items={proceedings.get(session.id)?.key_points || []}
                        onAdd={() => addBullet(session.id, 'key_points')}
                        onUpdate={(index, value) => updateBullet(session.id, 'key_points', index, value)}
                        onRemove={(index) => removeBullet(session.id, 'key_points', index)}
                      />

                      <BulletSection
                        label="Activities / Methodology Used"
                        items={proceedings.get(session.id)?.activities || []}
                        onAdd={() => addBullet(session.id, 'activities')}
                        onUpdate={(index, value) => updateBullet(session.id, 'activities', index, value)}
                        onRemove={(index) => removeBullet(session.id, 'activities', index)}
                      />

                      <BulletSection
                        label="Tools / Frameworks Demonstrated"
                        items={proceedings.get(session.id)?.tools_frameworks || []}
                        onAdd={() => addBullet(session.id, 'tools_frameworks')}
                        onUpdate={(index, value) => updateBullet(session.id, 'tools_frameworks', index, value)}
                        onRemove={(index) => removeBullet(session.id, 'tools_frameworks', index)}
                      />
                    </div>
                  </ScrollArea>
                </TabsContent>
              ))}
            </Tabs>
          </div>
        )}

        <DialogFooter className="pt-4 border-t flex-shrink-0">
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

interface BulletSectionProps {
  label: string;
  items: string[];
  onAdd: () => void;
  onUpdate: (index: number, value: string) => void;
  onRemove: (index: number) => void;
}

function BulletSection({ label, items, onAdd, onUpdate, onRemove }: BulletSectionProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>
          <Plus className="h-4 w-4 mr-1" />
          Add
        </Button>
      </div>
      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={index} className="flex items-center gap-2">
            <span className="text-muted-foreground">•</span>
            <Input
              value={item}
              onChange={(e) => onUpdate(index, e.target.value)}
              placeholder="Enter point..."
              className="flex-1"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onRemove(index)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">No items added yet</p>
        )}
      </div>
    </div>
  );
}
