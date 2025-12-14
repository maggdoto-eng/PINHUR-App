import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, AlertTriangle, Lightbulb, FileText } from 'lucide-react';
import { RichContentInput, ContentItem } from './RichContentInput';

interface ChallengesLessonsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: { id: string };
  programId: string;
  onSuccess: () => void;
}

export function ChallengesLessonsDialog({ 
  open, 
  onOpenChange, 
  report,
  programId,
  onSuccess 
}: ChallengesLessonsDialogProps) {
  const [challengesFaced, setChallengesFaced] = useState<ContentItem>({ type: 'text', value: '' });
  const [lessonsLearned, setLessonsLearned] = useState<ContentItem>({ type: 'text', value: '' });
  const [additionalNotes, setAdditionalNotes] = useState<ContentItem>({ type: 'text', value: '' });
  const [existingId, setExistingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      fetchExisting();
    }
  }, [open, report.id]);

  const parseContent = (value: string | null): ContentItem => {
    if (!value) return { type: 'text', value: '' };
    try {
      const parsed = JSON.parse(value);
      if (parsed.type && typeof parsed.value !== 'undefined') {
        return parsed as ContentItem;
      }
    } catch {
      // Legacy plain text
    }
    return { type: 'text', value: value || '' };
  };

  const fetchExisting = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('report_challenges_lessons')
        .select('*')
        .eq('program_report_id', report.id)
        .maybeSingle();

      if (data) {
        setExistingId(data.id);
        setChallengesFaced(parseContent(data.challenges_faced));
        setLessonsLearned(parseContent(data.lessons_learned));
        setAdditionalNotes(parseContent(data.additional_notes));
      } else {
        setExistingId(null);
        setChallengesFaced({ type: 'text', value: '' });
        setLessonsLearned({ type: 'text', value: '' });
        setAdditionalNotes({ type: 'text', value: '' });
      }
    } catch (error) {
      console.error('Error fetching:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const data = {
        program_report_id: report.id,
        challenges_faced: JSON.stringify(challengesFaced),
        lessons_learned: JSON.stringify(lessonsLearned),
        additional_notes: JSON.stringify(additionalNotes),
      };

      if (existingId) {
        await supabase
          .from('report_challenges_lessons')
          .update(data)
          .eq('id', existingId);
      } else {
        await supabase
          .from('report_challenges_lessons')
          .insert(data);
      }

      // Mark challenges as completed
      await supabase
        .from('program_reports')
        .update({ challenges_completed: true })
        .eq('id', report.id);

      toast.success('Challenges & Lessons saved successfully');
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving:', error);
      toast.error('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl h-[90vh] flex flex-col p-0">
        <DialogHeader className="flex-shrink-0 px-6 py-4 border-b bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <DialogTitle className="text-xl">Challenges & Lessons Learned</DialogTitle>
              <p className="text-sm text-muted-foreground">Document challenges faced and key takeaways</p>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <ScrollArea className="h-full">
              <div className="p-6 space-y-6">
                {/* Challenges Faced */}
                <Card className="border-destructive/20">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-destructive" />
                      <CardTitle className="text-base">Challenges Faced</CardTitle>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Document challenges related to logistics, engagement, sensitivity, technical issues, etc.
                    </p>
                  </CardHeader>
                  <CardContent>
                    <RichContentInput
                      label=""
                      value={challengesFaced}
                      onChange={setChallengesFaced}
                      programId={programId}
                    />
                  </CardContent>
                </Card>

                {/* Lessons Learned */}
                <Card className="border-primary/20">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="h-4 w-4 text-primary" />
                      <CardTitle className="text-base">Lessons Learned</CardTitle>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Key insights and takeaways from the program that can inform future initiatives.
                    </p>
                  </CardHeader>
                  <CardContent>
                    <RichContentInput
                      label=""
                      value={lessonsLearned}
                      onChange={setLessonsLearned}
                      programId={programId}
                    />
                  </CardContent>
                </Card>

                {/* Additional Notes */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <CardTitle className="text-base">Additional Notes</CardTitle>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Any other observations, feedback, or notes worth documenting.
                    </p>
                  </CardHeader>
                  <CardContent>
                    <RichContentInput
                      label=""
                      value={additionalNotes}
                      onChange={setAdditionalNotes}
                      programId={programId}
                    />
                  </CardContent>
                </Card>
              </div>
            </ScrollArea>
          )}
        </div>

        <DialogFooter className="px-6 py-4 border-t flex-shrink-0 bg-muted/30">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save & Complete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
