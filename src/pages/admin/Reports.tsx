import { useState, useEffect } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';
import { Loader2, FileText, CheckCircle2, Circle, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { ProceedingsNotesDialog } from '@/components/admin/reports/ProceedingsNotesDialog';
import { ChallengesLessonsDialog } from '@/components/admin/reports/ChallengesLessonsDialog';
import { RecommendationsDialog } from '@/components/admin/reports/RecommendationsDialog';
import { ReportReviewDialog } from '@/components/admin/reports/ReportReviewDialog';

interface ProgramReport {
  id: string;
  program_id: string;
  organizer_id: string;
  status: string;
  proceedings_completed: boolean;
  challenges_completed: boolean;
  recommendations_completed: boolean;
}

interface ProgramWithReport {
  id: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  location: string | null;
  report?: ProgramReport;
}

export default function ReportsPage() {
  const { user } = useAuth();
  const { isAdmin } = usePermissions();
  const [programs, setPrograms] = useState<ProgramWithReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProgram, setSelectedProgram] = useState<ProgramWithReport | null>(null);
  const [activeDialog, setActiveDialog] = useState<'proceedings' | 'challenges' | 'recommendations' | 'review' | null>(null);

  useEffect(() => {
    if (user) {
      fetchPrograms();
    }
  }, [user, isAdmin]);

  const fetchPrograms = async () => {
    if (!user) return;

    try {
      let programsData: any[] = [];

      if (isAdmin) {
        // Admins see all programs
        const { data } = await supabase
          .from('programs')
          .select('id, name, start_date, end_date, location')
          .order('start_date', { ascending: false });
        programsData = data || [];
      } else {
        // Organizers see only assigned programs
        const { data: assignments } = await supabase
          .from('program_organizers')
          .select('program_id, programs(id, name, start_date, end_date, location)')
          .eq('user_id', user.id);

        programsData = assignments?.map(a => a.programs).filter(Boolean) || [];
      }

      // Fetch reports for these programs
      const programIds = programsData.map(p => p.id);
      const { data: reports } = await supabase
        .from('program_reports')
        .select('*')
        .in('program_id', programIds);

      const reportsMap = new Map(reports?.map(r => [r.program_id, r]));

      const programsWithReports: ProgramWithReport[] = programsData.map(p => ({
        ...p,
        report: reportsMap.get(p.id),
      }));

      setPrograms(programsWithReports);
    } catch (error) {
      console.error('Error fetching programs:', error);
    } finally {
      setLoading(false);
    }
  };

  const getOrCreateReport = async (program: ProgramWithReport) => {
    if (!user) return null;

    if (program.report) {
      return program.report;
    }

    // Create a new report
    const { data, error } = await supabase
      .from('program_reports')
      .insert({
        program_id: program.id,
        organizer_id: user.id,
        status: 'proceedings_notes',
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating report:', error);
      return null;
    }

    // Update local state
    setPrograms(prev => prev.map(p => 
      p.id === program.id ? { ...p, report: data } : p
    ));

    return data;
  };

  const handleStageClick = async (program: ProgramWithReport, stage: 'proceedings' | 'challenges' | 'recommendations') => {
    const report = await getOrCreateReport(program);
    if (!report) return;

    // Check if previous stages are completed
    if (stage === 'challenges' && !report.proceedings_completed) {
      return;
    }
    if (stage === 'recommendations' && !report.challenges_completed) {
      return;
    }

    setSelectedProgram({ ...program, report });
    setActiveDialog(stage);
  };

  const handleReviewClick = (program: ProgramWithReport) => {
    if (!program.report) return;
    setSelectedProgram(program);
    setActiveDialog('review');
  };

  const getProgressPercentage = (report?: ProgramReport) => {
    if (!report) return 0;
    let completed = 0;
    if (report.proceedings_completed) completed++;
    if (report.challenges_completed) completed++;
    if (report.recommendations_completed) completed++;
    return (completed / 3) * 100;
  };

  const getStatusBadge = (report?: ProgramReport) => {
    if (!report) return <Badge variant="outline">Not Started</Badge>;
    if (report.proceedings_completed && report.challenges_completed && report.recommendations_completed) {
      return <Badge className="bg-primary">Completed</Badge>;
    }
    return <Badge variant="secondary">In Progress</Badge>;
  };

  return (
    <AdminLayout title="Reports" moduleId="programs">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Program Reports</h2>
          <p className="text-muted-foreground">
            Document proceedings, challenges, and recommendations for your programs
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : programs.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No programs assigned to you</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {programs.map((program) => (
              <ProgramReportCard
                key={program.id}
                program={program}
                onStageClick={handleStageClick}
                onReviewClick={handleReviewClick}
                getProgressPercentage={getProgressPercentage}
                getStatusBadge={getStatusBadge}
              />
            ))}
          </div>
        )}
      </div>

      {selectedProgram && (
        <>
          <ProceedingsNotesDialog
            open={activeDialog === 'proceedings'}
            onOpenChange={(open) => !open && setActiveDialog(null)}
            program={selectedProgram}
            report={selectedProgram.report!}
            onSuccess={fetchPrograms}
          />

          <ChallengesLessonsDialog
            open={activeDialog === 'challenges'}
            onOpenChange={(open) => !open && setActiveDialog(null)}
            report={selectedProgram.report!}
            programId={selectedProgram.id}
            onSuccess={fetchPrograms}
          />

          <RecommendationsDialog
            open={activeDialog === 'recommendations'}
            onOpenChange={(open) => !open && setActiveDialog(null)}
            report={selectedProgram.report!}
            programId={selectedProgram.id}
            onSuccess={fetchPrograms}
          />

          <ReportReviewDialog
            open={activeDialog === 'review'}
            onOpenChange={(open) => !open && setActiveDialog(null)}
            program={selectedProgram}
            report={selectedProgram.report!}
          />
        </>
      )}
    </AdminLayout>
  );
}

interface ProgramReportCardProps {
  program: ProgramWithReport;
  onStageClick: (program: ProgramWithReport, stage: 'proceedings' | 'challenges' | 'recommendations') => void;
  onReviewClick: (program: ProgramWithReport) => void;
  getProgressPercentage: (report?: ProgramReport) => number;
  getStatusBadge: (report?: ProgramReport) => React.ReactNode;
}

function ProgramReportCard({ 
  program, 
  onStageClick, 
  onReviewClick,
  getProgressPercentage,
  getStatusBadge 
}: ProgramReportCardProps) {
  const report = program.report;
  const isCompleted = report?.proceedings_completed && report?.challenges_completed && report?.recommendations_completed;

  const stages = [
    { 
      id: 'proceedings' as const, 
      label: 'Proceedings Notes', 
      completed: report?.proceedings_completed,
      clickable: true,
    },
    { 
      id: 'challenges' as const, 
      label: 'Challenges & Lessons', 
      completed: report?.challenges_completed,
      clickable: report?.proceedings_completed,
    },
    { 
      id: 'recommendations' as const, 
      label: 'Recommendations', 
      completed: report?.recommendations_completed,
      clickable: report?.challenges_completed,
    },
    { 
      id: 'completed' as const, 
      label: 'Completed', 
      completed: isCompleted,
      clickable: false,
    },
  ];

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{program.name}</CardTitle>
            <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
              {program.start_date && (
                <span>{format(new Date(program.start_date), 'MMM d, yyyy')}</span>
              )}
              {program.location && (
                <>
                  <span>•</span>
                  <span>{program.location}</span>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {getStatusBadge(report)}
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => onReviewClick(program)}
              disabled={!report}
            >
              <Eye className="h-4 w-4 mr-1" />
              Review
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Progress value={getProgressPercentage(report)} className="h-2" />
        
        <div className="flex items-center justify-between gap-2">
          {stages.map((stage, index) => (
            <button
              key={stage.id}
              onClick={() => stage.id !== 'completed' && stage.clickable && onStageClick(program, stage.id)}
              disabled={!stage.clickable || stage.id === 'completed'}
              className={`flex-1 flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${
                stage.clickable && stage.id !== 'completed'
                  ? 'hover:bg-muted cursor-pointer'
                  : 'cursor-default opacity-50'
              } ${stage.completed ? 'text-primary' : 'text-muted-foreground'}`}
            >
              {stage.completed ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <Circle className="h-5 w-5" />
              )}
              <span className="text-xs text-center leading-tight">{stage.label}</span>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
