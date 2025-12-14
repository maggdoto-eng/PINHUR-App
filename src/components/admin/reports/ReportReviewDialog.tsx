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
import { RenderRichContent, ContentItem } from './RichContentInput';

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
  summary: ContentItem | string | null;
  key_points: ContentItem | string[] | null;
  activities: ContentItem | string[] | null;
  tools_frameworks: ContentItem | string[] | null;
}

interface ChallengesLessons {
  challenges_faced: ContentItem | string | null;
  lessons_learned: ContentItem | string | null;
  additional_notes: ContentItem | string | null;
}

interface Recommendations {
  recommendations_participants: ContentItem | string | null;
  recommendations_unodc: ContentItem | string | null;
  workshop_improvements: ContentItem | string | null;
  continuity_plan: ContentItem | string | null;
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

// Helper to parse content that might be in old or new format
const parseStoredContent = (value: unknown): ContentItem | string | null => {
  if (!value) return null;
  
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (parsed && parsed.type && typeof parsed.value !== 'undefined') {
        return parsed as ContentItem;
      }
    } catch {
      // Legacy plain string
      return value;
    }
  }
  
  // Already an object
  if (typeof value === 'object' && value !== null) {
    const obj = value as Record<string, unknown>;
    if (obj.type && typeof obj.value !== 'undefined') {
      return obj as unknown as ContentItem;
    }
  }
  
  return null;
};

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
          summary: parseStoredContent(p.summary),
          key_points: parseStoredContent(p.key_points) as ContentItem | string[] | null,
          activities: parseStoredContent(p.activities) as ContentItem | string[] | null,
          tools_frameworks: parseStoredContent(p.tools_frameworks) as ContentItem | string[] | null,
        });
      });
      setProceedings(procMap);

      // Fetch challenges & lessons
      const { data: challengesData } = await supabase
        .from('report_challenges_lessons')
        .select('*')
        .eq('program_report_id', report.id)
        .maybeSingle();

      if (challengesData) {
        setChallenges({
          challenges_faced: parseStoredContent(challengesData.challenges_faced),
          lessons_learned: parseStoredContent(challengesData.lessons_learned),
          additional_notes: parseStoredContent(challengesData.additional_notes),
        });
      } else {
        setChallenges(null);
      }

      // Fetch recommendations
      const { data: recsData } = await supabase
        .from('report_recommendations')
        .select('*')
        .eq('program_report_id', report.id)
        .maybeSingle();

      if (recsData) {
        setRecommendations({
          recommendations_participants: parseStoredContent(recsData.recommendations_participants),
          recommendations_unodc: parseStoredContent(recsData.recommendations_unodc),
          workshop_improvements: parseStoredContent(recsData.workshop_improvements),
          continuity_plan: parseStoredContent(recsData.continuity_plan),
          follow_up_actions: Array.isArray(recsData.follow_up_actions) ? recsData.follow_up_actions as string[] : [],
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

  // Helper to render proceedings content
  const renderProcContent = (value: ContentItem | string[] | string | null, label: string) => {
    if (!value) return null;
    
    // Handle ContentItem
    if (typeof value === 'object' && !Array.isArray(value) && value.type) {
      return (
        <div>
          <p className="text-sm font-medium text-muted-foreground mb-1">{label}</p>
          <RenderRichContent content={value as ContentItem} />
        </div>
      );
    }
    
    // Handle legacy array format
    if (Array.isArray(value)) {
      const filtered = value.filter((v): v is string => typeof v === 'string' && !!v.trim());
      if (filtered.length === 0) return null;
      return (
        <div>
          <p className="text-sm font-medium text-muted-foreground mb-1">{label}</p>
          <ul className="list-disc list-inside text-sm space-y-1">
            {filtered.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
        </div>
      );
    }
    
    // Handle legacy string format
    if (typeof value === 'string' && value.trim()) {
      return (
        <div>
          <p className="text-sm font-medium text-muted-foreground mb-1">{label}</p>
          <p className="text-sm whitespace-pre-wrap">{value}</p>
        </div>
      );
    }
    
    return null;
  };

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
                                {renderProcContent(proc.summary, 'Summary')}
                                {renderProcContent(proc.key_points, 'Key Points')}
                                {renderProcContent(proc.activities, 'Activities & Methodology')}
                                {renderProcContent(proc.tools_frameworks, 'Tools & Frameworks')}
                                {!proc.summary && !proc.key_points && !proc.activities && !proc.tools_frameworks && (
                                  <p className="text-sm text-muted-foreground italic">No notes recorded for this session</p>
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
                            <RenderRichContent content={challenges.challenges_faced} />
                          </div>
                        )}
                        {challenges.lessons_learned && (
                          <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                            <p className="text-sm font-medium text-primary mb-2">Lessons Learned</p>
                            <RenderRichContent content={challenges.lessons_learned} />
                          </div>
                        )}
                        {challenges.additional_notes && (
                          <div className="p-4 rounded-lg bg-muted">
                            <p className="text-sm font-medium text-muted-foreground mb-2">Additional Notes</p>
                            <RenderRichContent content={challenges.additional_notes} />
                          </div>
                        )}
                        {!challenges.challenges_faced && !challenges.lessons_learned && !challenges.additional_notes && (
                          <p className="text-muted-foreground text-center py-4 italic">No data recorded</p>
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
                            <RenderRichContent content={recommendations.recommendations_participants} />
                          </div>
                        )}
                        {recommendations.recommendations_unodc && (
                          <div className="p-4 rounded-lg border">
                            <p className="text-sm font-medium mb-2">Recommendations for UNODC/Partners</p>
                            <RenderRichContent content={recommendations.recommendations_unodc} />
                          </div>
                        )}
                        {recommendations.workshop_improvements && (
                          <div className="p-4 rounded-lg border">
                            <p className="text-sm font-medium mb-2">Future Workshop Improvements</p>
                            <RenderRichContent content={recommendations.workshop_improvements} />
                          </div>
                        )}
                        {recommendations.continuity_plan && (
                          <div className="p-4 rounded-lg border bg-primary/5">
                            <p className="text-sm font-medium mb-2">Continuity Plan</p>
                            <RenderRichContent content={recommendations.continuity_plan} />
                          </div>
                        )}
                        {Array.isArray(recommendations.follow_up_actions) && recommendations.follow_up_actions.length > 0 && (
                          <div className="p-4 rounded-lg border">
                            <p className="text-sm font-medium mb-2">Follow-up Actions</p>
                            <ol className="list-decimal list-inside text-sm text-muted-foreground space-y-1">
                              {recommendations.follow_up_actions.map((a, i) => <li key={i}>{a}</li>)}
                            </ol>
                          </div>
                        )}
                        {!recommendations.recommendations_participants && !recommendations.recommendations_unodc && 
                         !recommendations.workshop_improvements && !recommendations.continuity_plan && 
                         (!Array.isArray(recommendations.follow_up_actions) || recommendations.follow_up_actions.length === 0) && (
                          <p className="text-muted-foreground text-center py-4 italic">No data recorded</p>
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
