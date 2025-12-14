import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, Plus, X } from 'lucide-react';
import { Json } from '@/integrations/supabase/types';

interface RecommendationsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: { id: string };
  onSuccess: () => void;
}

export function RecommendationsDialog({ 
  open, 
  onOpenChange, 
  report,
  onSuccess 
}: RecommendationsDialogProps) {
  const [recommendationsParticipants, setRecommendationsParticipants] = useState('');
  const [recommendationsUnodc, setRecommendationsUnodc] = useState('');
  const [workshopImprovements, setWorkshopImprovements] = useState('');
  const [continuityPlan, setContinuityPlan] = useState('');
  const [followUpActions, setFollowUpActions] = useState<string[]>([]);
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
        .from('report_recommendations')
        .select('*')
        .eq('program_report_id', report.id)
        .maybeSingle();

      if (data) {
        setExistingId(data.id);
        setRecommendationsParticipants(data.recommendations_participants || '');
        setRecommendationsUnodc(data.recommendations_unodc || '');
        setWorkshopImprovements(data.workshop_improvements || '');
        setContinuityPlan(data.continuity_plan || '');
        setFollowUpActions((data.follow_up_actions as string[]) || []);
      } else {
        setExistingId(null);
        setRecommendationsParticipants('');
        setRecommendationsUnodc('');
        setWorkshopImprovements('');
        setContinuityPlan('');
        setFollowUpActions([]);
      }
    } catch (error) {
      console.error('Error fetching:', error);
    } finally {
      setLoading(false);
    }
  };

  const addAction = () => {
    setFollowUpActions(prev => [...prev, '']);
  };

  const updateAction = (index: number, value: string) => {
    setFollowUpActions(prev => {
      const newActions = [...prev];
      newActions[index] = value;
      return newActions;
    });
  };

  const removeAction = (index: number) => {
    setFollowUpActions(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const data = {
        program_report_id: report.id,
        recommendations_participants: recommendationsParticipants,
        recommendations_unodc: recommendationsUnodc,
        workshop_improvements: workshopImprovements,
        continuity_plan: continuityPlan,
        follow_up_actions: followUpActions.filter(a => a.trim()) as unknown as Json,
      };

      if (existingId) {
        await supabase
          .from('report_recommendations')
          .update(data)
          .eq('id', existingId);
      } else {
        await supabase
          .from('report_recommendations')
          .insert(data);
      }

      // Mark recommendations as completed
      await supabase
        .from('program_reports')
        .update({ recommendations_completed: true, status: 'completed' })
        .eq('id', report.id);

      toast.success('Recommendations saved successfully');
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
          <DialogTitle>Recommendations & Way Forward</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <ScrollArea className="flex-1 min-h-0 pr-4">
            <div className="space-y-6 py-4">
              <div className="space-y-2">
                <Label>Recommendations for Participants/Institutions</Label>
                <Textarea
                  value={recommendationsParticipants}
                  onChange={(e) => setRecommendationsParticipants(e.target.value)}
                  placeholder="Recommendations for participants and their institutions..."
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label>Recommendations for UNODC/Partners</Label>
                <Textarea
                  value={recommendationsUnodc}
                  onChange={(e) => setRecommendationsUnodc(e.target.value)}
                  placeholder="Recommendations for UNODC and partner organizations..."
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label>Future Workshop Improvements</Label>
                <Textarea
                  value={workshopImprovements}
                  onChange={(e) => setWorkshopImprovements(e.target.value)}
                  placeholder="Suggestions for improving future workshops..."
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label>Continuity Plan</Label>
                <Textarea
                  value={continuityPlan}
                  onChange={(e) => setContinuityPlan(e.target.value)}
                  placeholder="Plan for ensuring continuity of the program's impact..."
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Follow-up Actions</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addAction}>
                    <Plus className="h-4 w-4 mr-1" />
                    Add Action
                  </Button>
                </div>
                <div className="space-y-2">
                  {followUpActions.map((action, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <span className="text-muted-foreground">{index + 1}.</span>
                      <Input
                        value={action}
                        onChange={(e) => updateAction(index, e.target.value)}
                        placeholder="Describe the follow-up action..."
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeAction(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  {followUpActions.length === 0 && (
                    <p className="text-sm text-muted-foreground">No follow-up actions added yet</p>
                  )}
                </div>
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
