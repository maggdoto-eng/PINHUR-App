import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, CheckCircle2, XCircle, Download } from 'lucide-react';
import { toast } from 'sonner';

interface Session {
  id: string;
  title: string;
  session_date: string;
}

interface SessionProceeding {
  session_id: string;
  summary: string | null;
  key_points: string[];
  activities: string[];
  tools_frameworks: string[];
}

interface ChallengesLessons {
  challenges_faced: string | null;
  lessons_learned: string | null;
  additional_notes: string | null;
}

interface Recommendations {
  recommendations_participants: string | null;
  recommendations_unodc: string | null;
  workshop_improvements: string | null;
  continuity_plan: string | null;
  follow_up_actions: string[];
}

interface ReportReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  program: { id: string; name: string };
  report: { 
    id: string; 
    proceedings_completed: boolean;
    challenges_completed: boolean;
    recommendations_completed: boolean;
  };
}

export function ReportReviewDialog({ 
  open, 
  onOpenChange, 
  program, 
  report 
}: ReportReviewDialogProps) {
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [proceedings, setProceedings] = useState<Map<string, SessionProceeding>>(new Map());
  const [challenges, setChallenges] = useState<ChallengesLessons | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendations | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      fetchAllData();
    }
  }, [open, report.id, program.id]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      // Fetch sessions
      const { data: sessionsData } = await supabase
        .from('sessions')
        .select('id, title, session_date')
        .eq('program_id', program.id)
        .order('session_date');

      setSessions(sessionsData || []);

      // Fetch proceedings
      const { data: proceedingsData } = await supabase
        .from('session_proceedings')
        .select('*')
        .eq('program_report_id', report.id);

      const procMap = new Map<string, SessionProceeding>();
      proceedingsData?.forEach(p => {
        procMap.set(p.session_id, {
          session_id: p.session_id,
          summary: p.summary,
          key_points: (p.key_points as string[]) || [],
          activities: (p.activities as string[]) || [],
          tools_frameworks: (p.tools_frameworks as string[]) || [],
        });
      });
      setProceedings(procMap);

      // Fetch challenges & lessons
      const { data: challengesData } = await supabase
        .from('report_challenges_lessons')
        .select('*')
        .eq('program_report_id', report.id)
        .maybeSingle();

      setChallenges(challengesData);

      // Fetch recommendations
      const { data: recsData } = await supabase
        .from('report_recommendations')
        .select('*')
        .eq('program_report_id', report.id)
        .maybeSingle();

      if (recsData) {
        setRecommendations({
          ...recsData,
          follow_up_actions: (recsData.follow_up_actions as string[]) || [],
        });
      } else {
        setRecommendations(null);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = async () => {
    if (!contentRef.current) return;
    
    setExporting(true);
    try {
      const html2pdf = (await import('html2pdf.js')).default;
      
      const opt = {
        margin: [10, 10, 10, 10] as [number, number, number, number],
        filename: `${program.name.replace(/[^a-zA-Z0-9]/g, '_')}_Report.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const },
      };

      await html2pdf().set(opt).from(contentRef.current).save();
      toast.success('PDF exported successfully');
    } catch (error) {
      console.error('Error exporting PDF:', error);
      toast.error('Failed to export PDF');
    } finally {
      setExporting(false);
    }
  };

  const StatusBadge = ({ completed }: { completed: boolean }) => (
    completed ? (
      <Badge className="bg-primary gap-1">
        <CheckCircle2 className="h-3 w-3" />
        Completed
      </Badge>
    ) : (
      <Badge variant="outline" className="gap-1">
        <XCircle className="h-3 w-3" />
        Pending
      </Badge>
    )
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col">
        <DialogHeader className="flex-shrink-0 flex flex-row items-center justify-between">
          <DialogTitle>Report Review - {program.name}</DialogTitle>
          <Button variant="outline" onClick={handleExportPDF} disabled={exporting || loading}>
            {exporting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
            Export PDF
          </Button>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <ScrollArea className="flex-1 min-h-0 pr-4">
            <div ref={contentRef} className="space-y-6 py-4">
              {/* Proceedings Notes */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">1. Proceedings Notes</CardTitle>
                    <StatusBadge completed={report.proceedings_completed} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {sessions.length === 0 ? (
                    <p className="text-muted-foreground">No sessions in this program</p>
                  ) : (
                    sessions.map((session, index) => {
                      const proc = proceedings.get(session.id);
                      return (
                        <div key={session.id} className="space-y-2">
                          <h4 className="font-medium">Session {index + 1}: {session.title}</h4>
                          {proc ? (
                            <div className="pl-4 space-y-2 text-sm">
                              {proc.summary && (
                                <div>
                                  <span className="font-medium">Summary:</span>
                                  <p className="text-muted-foreground">{proc.summary}</p>
                                </div>
                              )}
                              {proc.key_points.length > 0 && (
                                <div>
                                  <span className="font-medium">Key Points:</span>
                                  <ul className="list-disc list-inside text-muted-foreground">
                                    {proc.key_points.map((p, i) => <li key={i}>{p}</li>)}
                                  </ul>
                                </div>
                              )}
                              {proc.activities.length > 0 && (
                                <div>
                                  <span className="font-medium">Activities:</span>
                                  <ul className="list-disc list-inside text-muted-foreground">
                                    {proc.activities.map((a, i) => <li key={i}>{a}</li>)}
                                  </ul>
                                </div>
                              )}
                              {proc.tools_frameworks.length > 0 && (
                                <div>
                                  <span className="font-medium">Tools/Frameworks:</span>
                                  <ul className="list-disc list-inside text-muted-foreground">
                                    {proc.tools_frameworks.map((t, i) => <li key={i}>{t}</li>)}
                                  </ul>
                                </div>
                              )}
                            </div>
                          ) : (
                            <p className="pl-4 text-sm text-muted-foreground">No notes recorded</p>
                          )}
                          {index < sessions.length - 1 && <Separator className="mt-3" />}
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>

              {/* Challenges & Lessons */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">2. Challenges & Lessons</CardTitle>
                    <StatusBadge completed={report.challenges_completed} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  {challenges ? (
                    <>
                      {challenges.challenges_faced && (
                        <div>
                          <span className="font-medium">Challenges Faced:</span>
                          <p className="text-muted-foreground whitespace-pre-wrap">{challenges.challenges_faced}</p>
                        </div>
                      )}
                      {challenges.lessons_learned && (
                        <div>
                          <span className="font-medium">Lessons Learned:</span>
                          <p className="text-muted-foreground whitespace-pre-wrap">{challenges.lessons_learned}</p>
                        </div>
                      )}
                      {challenges.additional_notes && (
                        <div>
                          <span className="font-medium">Additional Notes:</span>
                          <p className="text-muted-foreground whitespace-pre-wrap">{challenges.additional_notes}</p>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-muted-foreground">No data recorded</p>
                  )}
                </CardContent>
              </Card>

              {/* Recommendations */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">3. Recommendations & Way Forward</CardTitle>
                    <StatusBadge completed={report.recommendations_completed} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  {recommendations ? (
                    <>
                      {recommendations.recommendations_participants && (
                        <div>
                          <span className="font-medium">For Participants/Institutions:</span>
                          <p className="text-muted-foreground whitespace-pre-wrap">{recommendations.recommendations_participants}</p>
                        </div>
                      )}
                      {recommendations.recommendations_unodc && (
                        <div>
                          <span className="font-medium">For UNODC/Partners:</span>
                          <p className="text-muted-foreground whitespace-pre-wrap">{recommendations.recommendations_unodc}</p>
                        </div>
                      )}
                      {recommendations.workshop_improvements && (
                        <div>
                          <span className="font-medium">Workshop Improvements:</span>
                          <p className="text-muted-foreground whitespace-pre-wrap">{recommendations.workshop_improvements}</p>
                        </div>
                      )}
                      {recommendations.continuity_plan && (
                        <div>
                          <span className="font-medium">Continuity Plan:</span>
                          <p className="text-muted-foreground whitespace-pre-wrap">{recommendations.continuity_plan}</p>
                        </div>
                      )}
                      {recommendations.follow_up_actions.length > 0 && (
                        <div>
                          <span className="font-medium">Follow-up Actions:</span>
                          <ol className="list-decimal list-inside text-muted-foreground">
                            {recommendations.follow_up_actions.map((a, i) => <li key={i}>{a}</li>)}
                          </ol>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-muted-foreground">No data recorded</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}
