import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface ChallengesLessonsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: { id: string };
  onSuccess: () => void;
}

export function ChallengesLessonsDialog({ 
  open, 
  onOpenChange, 
  report,
  onSuccess 
}: ChallengesLessonsDialogProps) {
  const [challengesFaced, setChallengesFaced] = useState('');
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [existingId, setExistingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      fetchExisting();
    }
  }, [open, report.id]);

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
        setChallengesFaced(data.challenges_faced || '');
        setLessonsLearned(data.lessons_learned || '');
        setAdditionalNotes(data.additional_notes || '');
      } else {
        setExistingId(null);
        setChallengesFaced('');
        setLessonsLearned('');
        setAdditionalNotes('');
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
        challenges_faced: challengesFaced,
        lessons_learned: lessonsLearned,
        additional_notes: additionalNotes,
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
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Challenges & Lessons Learned</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <ScrollArea className="flex-1 min-h-0 pr-4">
            <div className="space-y-6 py-4">
              <div className="space-y-2">
                <Label>Challenges Faced</Label>
                <p className="text-sm text-muted-foreground">
                  Document challenges related to logistics, engagement, sensitivity, etc.
                </p>
                <Textarea
                  value={challengesFaced}
                  onChange={(e) => setChallengesFaced(e.target.value)}
                  placeholder="Describe the challenges faced during the program..."
                  rows={6}
                />
              </div>

              <div className="space-y-2">
                <Label>Lessons Learned</Label>
                <Textarea
                  value={lessonsLearned}
                  onChange={(e) => setLessonsLearned(e.target.value)}
                  placeholder="What lessons were learned from this program..."
                  rows={6}
                />
              </div>

              <div className="space-y-2">
                <Label>Additional Notes</Label>
                <Textarea
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  placeholder="Any additional notes or observations..."
                  rows={4}
                />
              </div>
            </div>
          </ScrollArea>
        )}

        <DialogFooter className="pt-4 border-t flex-shrink-0">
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
