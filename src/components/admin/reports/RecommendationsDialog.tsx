import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, Users, Building2, Wrench, Target, ListChecks } from 'lucide-react';
import { Json } from '@/integrations/supabase/types';
import { RichContentInput, ContentItem } from './RichContentInput';

interface RecommendationsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: { id: string };
  programId: string;
  onSuccess: () => void;
}

export function RecommendationsDialog({ 
  open, 
  onOpenChange, 
  report,
  programId,
  onSuccess 
}: RecommendationsDialogProps) {
  const [recommendationsParticipants, setRecommendationsParticipants] = useState<ContentItem>({ type: 'text', value: '' });
  const [recommendationsUnodc, setRecommendationsUnodc] = useState<ContentItem>({ type: 'text', value: '' });
  const [workshopImprovements, setWorkshopImprovements] = useState<ContentItem>({ type: 'text', value: '' });
  const [continuityPlan, setContinuityPlan] = useState<ContentItem>({ type: 'text', value: '' });
  const [followUpActions, setFollowUpActions] = useState<ContentItem>({ type: 'bullets', value: JSON.stringify(['']) });
  const [existingId, setExistingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      fetchExisting();
    }
  }, [open, report.id]);

  const parseContent = (value: string | null, defaultType: 'text' | 'bullets' = 'text'): ContentItem => {
    if (!value) return { type: defaultType, value: defaultType === 'bullets' ? JSON.stringify(['']) : '' };
    try {
      const parsed = JSON.parse(value);
      if (parsed.type && typeof parsed.value !== 'undefined') {
        return parsed as ContentItem;
      }
      // Legacy array format for follow_up_actions
      if (Array.isArray(parsed)) {
        return { type: 'bullets', value: JSON.stringify(parsed.length > 0 ? parsed : ['']) };
      }
    } catch {
      // Legacy plain text
    }
    return { type: defaultType, value: value || '' };
  };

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
        setRecommendationsParticipants(parseContent(data.recommendations_participants));
        setRecommendationsUnodc(parseContent(data.recommendations_unodc));
        setWorkshopImprovements(parseContent(data.workshop_improvements));
        setContinuityPlan(parseContent(data.continuity_plan));
        
        // Handle legacy follow_up_actions format
        if (data.follow_up_actions) {
          if (Array.isArray(data.follow_up_actions)) {
            setFollowUpActions({ type: 'bullets', value: JSON.stringify(data.follow_up_actions.length > 0 ? data.follow_up_actions : ['']) });
          } else {
            setFollowUpActions(parseContent(JSON.stringify(data.follow_up_actions), 'bullets'));
          }
        } else {
          setFollowUpActions({ type: 'bullets', value: JSON.stringify(['']) });
        }
      } else {
        resetForm();
      }
    } catch (error) {
      console.error('Error fetching:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setExistingId(null);
    setRecommendationsParticipants({ type: 'text', value: '' });
    setRecommendationsUnodc({ type: 'text', value: '' });
    setWorkshopImprovements({ type: 'text', value: '' });
    setContinuityPlan({ type: 'text', value: '' });
    setFollowUpActions({ type: 'bullets', value: JSON.stringify(['']) });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Extract follow up actions as array for the JSONB column
      let followUpArray: string[] = [];
      try {
        if (followUpActions.type === 'bullets') {
          followUpArray = JSON.parse(followUpActions.value).filter((a: string) => a.trim());
        }
      } catch {}

      const data = {
        program_report_id: report.id,
        recommendations_participants: JSON.stringify(recommendationsParticipants),
        recommendations_unodc: JSON.stringify(recommendationsUnodc),
        workshop_improvements: JSON.stringify(workshopImprovements),
        continuity_plan: JSON.stringify(continuityPlan),
        follow_up_actions: followUpArray as unknown as Json,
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
      <DialogContent className="max-w-3xl h-[90vh] flex flex-col p-0">
        <DialogHeader className="flex-shrink-0 px-6 py-4 border-b bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Target className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-xl">Recommendations & Way Forward</DialogTitle>
              <p className="text-sm text-muted-foreground">Document recommendations and next steps</p>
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
                {/* Recommendations for Participants */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-primary" />
                      <CardTitle className="text-base">Recommendations for Participants/Institutions</CardTitle>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Actionable recommendations for program participants and their affiliated institutions.
                    </p>
                  </CardHeader>
                  <CardContent>
                    <RichContentInput
                      label=""
                      value={recommendationsParticipants}
                      onChange={setRecommendationsParticipants}
                      programId={programId}
                    />
                  </CardContent>
                </Card>

                {/* Recommendations for UNODC */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-primary" />
                      <CardTitle className="text-base">Recommendations for UNODC/Partners</CardTitle>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Recommendations for UNODC and partner organizations for future programming.
                    </p>
                  </CardHeader>
                  <CardContent>
                    <RichContentInput
                      label=""
                      value={recommendationsUnodc}
                      onChange={setRecommendationsUnodc}
                      programId={programId}
                    />
                  </CardContent>
                </Card>

                {/* Workshop Improvements */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <Wrench className="h-4 w-4 text-muted-foreground" />
                      <CardTitle className="text-base">Future Workshop Improvements</CardTitle>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Suggestions for improving content, delivery, or logistics of future workshops.
                    </p>
                  </CardHeader>
                  <CardContent>
                    <RichContentInput
                      label=""
                      value={workshopImprovements}
                      onChange={setWorkshopImprovements}
                      programId={programId}
                    />
                  </CardContent>
                </Card>

                {/* Continuity Plan */}
                <Card className="border-primary/20">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-primary" />
                      <CardTitle className="text-base">Continuity Plan</CardTitle>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Strategy for ensuring sustained impact and engagement post-program.
                    </p>
                  </CardHeader>
                  <CardContent>
                    <RichContentInput
                      label=""
                      value={continuityPlan}
                      onChange={setContinuityPlan}
                      programId={programId}
                    />
                  </CardContent>
                </Card>

                {/* Follow-up Actions */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <ListChecks className="h-4 w-4 text-muted-foreground" />
                      <CardTitle className="text-base">Follow-up Actions</CardTitle>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Specific action items to be completed after the program.
                    </p>
                  </CardHeader>
                  <CardContent>
                    <RichContentInput
                      label=""
                      value={followUpActions}
                      onChange={setFollowUpActions}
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
