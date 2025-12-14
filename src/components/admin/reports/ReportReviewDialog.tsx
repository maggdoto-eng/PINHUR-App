import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, CheckCircle2, XCircle, Download, FileText, Calendar, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface Session {
  id: string;
  title: string;
  session_date: string;
}

interface Program {
  id: string;
  name: string;
  start_date?: string;
  end_date?: string;
  location?: string;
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
  program: Program;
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
  const [participantCount, setParticipantCount] = useState(0);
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

      // Fetch participant count
      const { count } = await supabase
        .from('program_cohorts')
        .select('*', { count: 'exact', head: true })
        .eq('program_id', program.id);
      
      setParticipantCount(count || 0);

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
        margin: [15, 15, 15, 15] as [number, number, number, number],
        filename: `${program.name.replace(/[^a-zA-Z0-9]/g, '_')}_Report.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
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
      <Badge variant="outline" className="gap-1 text-muted-foreground">
        <XCircle className="h-3 w-3" />
        Pending
      </Badge>
    )
  );

  const completedCount = [report.proceedings_completed, report.challenges_completed, report.recommendations_completed].filter(Boolean).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col p-0">
        <DialogHeader className="flex-shrink-0 px-6 py-4 border-b bg-muted/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <FileText className="h-5 w-5 text-primary" />
              </div>
              <div>
                <DialogTitle className="text-xl">{program.name}</DialogTitle>
                <p className="text-sm text-muted-foreground">Program Report</p>
              </div>
            </div>
            <Button onClick={handleExportPDF} disabled={exporting || loading}>
              {exporting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
              Export PDF
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <ScrollArea className="h-full">
              <div ref={contentRef} className="p-6 space-y-6">
                {/* Program Overview */}
                <Card className="bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
                  <CardContent className="pt-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-primary" />
                        <div>
                          <p className="text-xs text-muted-foreground">Duration</p>
                          <p className="text-sm font-medium">
                            {program.start_date && program.end_date 
                              ? `${format(new Date(program.start_date), 'MMM d')} - ${format(new Date(program.end_date), 'MMM d, yyyy')}`
                              : 'Not specified'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-primary" />
                        <div>
                          <p className="text-xs text-muted-foreground">Location</p>
                          <p className="text-sm font-medium">{program.location || 'Not specified'}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Sessions</p>
                        <p className="text-sm font-medium">{sessions.length} sessions</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Participants</p>
                        <p className="text-sm font-medium">{participantCount} participants</p>
                      </div>
                    </div>
                    <Separator className="my-4" />
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-muted-foreground">Report Progress</p>
                      <p className="text-sm font-medium">{completedCount}/3 sections completed</p>
                    </div>
                    <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary transition-all"
                        style={{ width: `${(completedCount / 3) * 100}%` }}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Proceedings Notes */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">1</div>
                        <CardTitle className="text-lg">Proceedings Notes</CardTitle>
                      </div>
                      <StatusBadge completed={report.proceedings_completed} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {sessions.length === 0 ? (
                      <p className="text-muted-foreground text-center py-4">No sessions in this program</p>
                    ) : (
                      sessions.map((session, index) => {
                        const proc = proceedings.get(session.id);
                        return (
                          <div key={session.id} className="space-y-3">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="font-normal">Session {index + 1}</Badge>
                              <h4 className="font-semibold">{session.title}</h4>
                              <span className="text-xs text-muted-foreground">
                                {format(new Date(session.session_date), 'MMM d, yyyy')}
                              </span>
                            </div>
                            {proc ? (
                              <div className="pl-4 border-l-2 border-primary/20 space-y-3">
                                {proc.summary && (
                                  <div>
                                    <p className="text-sm font-medium text-muted-foreground">Summary</p>
                                    <p className="text-sm whitespace-pre-wrap">{proc.summary}</p>
                                  </div>
                                )}
                                {proc.key_points.length > 0 && (
                                  <div>
                                    <p className="text-sm font-medium text-muted-foreground">Key Points</p>
                                    <ul className="list-disc list-inside text-sm space-y-1">
                                      {proc.key_points.map((p, i) => <li key={i}>{p}</li>)}
                                    </ul>
                                  </div>
                                )}
                                {proc.activities.length > 0 && (
                                  <div>
                                    <p className="text-sm font-medium text-muted-foreground">Activities & Methodology</p>
                                    <ul className="list-disc list-inside text-sm space-y-1">
                                      {proc.activities.map((a, i) => <li key={i}>{a}</li>)}
                                    </ul>
                                  </div>
                                )}
                                {proc.tools_frameworks.length > 0 && (
                                  <div>
                                    <p className="text-sm font-medium text-muted-foreground">Tools & Frameworks</p>
                                    <div className="flex flex-wrap gap-2 mt-1">
                                      {proc.tools_frameworks.map((t, i) => (
                                        <Badge key={i} variant="secondary" className="font-normal">{t}</Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <p className="pl-4 text-sm text-muted-foreground italic">No notes recorded for this session</p>
                            )}
                            {index < sessions.length - 1 && <Separator className="mt-4" />}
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
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">2</div>
                        <CardTitle className="text-lg">Challenges & Lessons Learned</CardTitle>
                      </div>
                      <StatusBadge completed={report.challenges_completed} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {challenges ? (
                      <div className="grid gap-4">
                        {challenges.challenges_faced && (
                          <div className="p-4 rounded-lg bg-destructive/5 border border-destructive/20">
                            <p className="text-sm font-medium text-destructive mb-2">Challenges Faced</p>
                            <p className="text-sm whitespace-pre-wrap">{challenges.challenges_faced}</p>
                          </div>
                        )}
                        {challenges.lessons_learned && (
                          <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                            <p className="text-sm font-medium text-primary mb-2">Lessons Learned</p>
                            <p className="text-sm whitespace-pre-wrap">{challenges.lessons_learned}</p>
                          </div>
                        )}
                        {challenges.additional_notes && (
                          <div className="p-4 rounded-lg bg-muted">
                            <p className="text-sm font-medium text-muted-foreground mb-2">Additional Notes</p>
                            <p className="text-sm whitespace-pre-wrap">{challenges.additional_notes}</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-muted-foreground text-center py-4 italic">No challenges or lessons recorded</p>
                    )}
                  </CardContent>
                </Card>

                {/* Recommendations */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">3</div>
                        <CardTitle className="text-lg">Recommendations & Way Forward</CardTitle>
                      </div>
                      <StatusBadge completed={report.recommendations_completed} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {recommendations ? (
                      <div className="grid gap-4">
                        {recommendations.recommendations_participants && (
                          <div className="p-4 rounded-lg border">
                            <p className="text-sm font-medium mb-2">Recommendations for Participants/Institutions</p>
                            <p className="text-sm whitespace-pre-wrap text-muted-foreground">{recommendations.recommendations_participants}</p>
                          </div>
                        )}
                        {recommendations.recommendations_unodc && (
                          <div className="p-4 rounded-lg border">
                            <p className="text-sm font-medium mb-2">Recommendations for UNODC/Partners</p>
                            <p className="text-sm whitespace-pre-wrap text-muted-foreground">{recommendations.recommendations_unodc}</p>
                          </div>
                        )}
                        {recommendations.workshop_improvements && (
                          <div className="p-4 rounded-lg border">
                            <p className="text-sm font-medium mb-2">Future Workshop Improvements</p>
                            <p className="text-sm whitespace-pre-wrap text-muted-foreground">{recommendations.workshop_improvements}</p>
                          </div>
                        )}
                        {recommendations.continuity_plan && (
                          <div className="p-4 rounded-lg border bg-primary/5">
                            <p className="text-sm font-medium mb-2">Continuity Plan</p>
                            <p className="text-sm whitespace-pre-wrap text-muted-foreground">{recommendations.continuity_plan}</p>
                          </div>
                        )}
                        {recommendations.follow_up_actions.length > 0 && (
                          <div className="p-4 rounded-lg border">
                            <p className="text-sm font-medium mb-2">Follow-up Actions</p>
                            <ol className="list-decimal list-inside text-sm text-muted-foreground space-y-1">
                              {recommendations.follow_up_actions.map((a, i) => <li key={i}>{a}</li>)}
                            </ol>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-muted-foreground text-center py-4 italic">No recommendations recorded</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
