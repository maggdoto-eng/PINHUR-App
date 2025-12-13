import { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface SurveyQuestion {
  id: string;
  question_text: string;
  question_type: 'short_answer' | 'long_answer' | 'multiple_choice' | 'scale';
  options: string[] | null;
  is_required: boolean;
  order_index: number;
}

interface Survey {
  id: string;
  title: string;
  description: string | null;
  session_id: string;
  survey_type: string;
}

export function GlobalSurveyPopup() {
  const { user, loading: authLoading } = useAuth();
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [questions, setQuestions] = useState<SurveyQuestion[]>([]);
  const [responses, setResponses] = useState<Record<string, string | string[]>>({});
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [userProgramIds, setUserProgramIds] = useState<string[]>([]);
  const [isParticipantOnly, setIsParticipantOnly] = useState(false);
  const [submittedSurveyIds, setSubmittedSurveyIds] = useState<Set<string>>(new Set());

  // Check if user is a participant only (not admin or organizer)
  useEffect(() => {
    const checkUserRole = async () => {
      if (!user) {
        setIsParticipantOnly(false);
        return;
      }
      
      // Check if user is admin
      const { data: adminRole } = await supabase
        .from('user_roles')
        .select('id')
        .eq('user_id', user.id)
        .eq('role', 'admin')
        .maybeSingle();

      if (adminRole) {
        console.log('User is admin, skipping survey popup');
        setIsParticipantOnly(false);
        return;
      }

      // Check if user is organizer
      const { data: organizerRole } = await supabase
        .from('user_roles')
        .select('id')
        .eq('user_id', user.id)
        .eq('role', 'organizer')
        .maybeSingle();

      if (organizerRole) {
        console.log('User is organizer, skipping survey popup');
        setIsParticipantOnly(false);
        return;
      }

      console.log('User is participant, will show survey popups');
      setIsParticipantOnly(true);
    };

    if (!authLoading && user) {
      checkUserRole();
    }
  }, [user, authLoading]);

  // Fetch user's enrolled programs
  useEffect(() => {
    const fetchUserPrograms = async () => {
      if (!user || !isParticipantOnly) return;
      
      const { data: cohorts } = await supabase
        .from('program_cohorts')
        .select('program_id')
        .eq('user_id', user.id)
        .eq('status', 'active');

      if (cohorts?.length) {
        setUserProgramIds(cohorts.map(c => c.program_id));
      }
    };

    if (!authLoading && user && isParticipantOnly) {
      fetchUserPrograms();
    }
  }, [user, authLoading, isParticipantOnly]);

  // Check for push surveys on initial load and when programs change
  useEffect(() => {
    if (!authLoading && user && userProgramIds.length > 0 && isParticipantOnly) {
      checkForPushSurveys();
    }
  }, [user, authLoading, userProgramIds, isParticipantOnly]);

  // Set up real-time subscription for survey updates
  useEffect(() => {
    if (!user || userProgramIds.length === 0 || !isParticipantOnly) return;

    console.log('Setting up real-time subscription for surveys');
    
    const channel = supabase
      .channel('survey-push-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'surveys'
        },
        async (payload) => {
          console.log('Survey update received:', payload);
          const updatedSurvey = payload.new as any;
          
          // Skip if this survey was already submitted by the user
          if (submittedSurveyIds.has(updatedSurvey.id)) {
            console.log('Survey already submitted, skipping');
            return;
          }
          
          // Check if this survey was just pushed (is_active = true and is_push_enabled = true)
          if (updatedSurvey.is_active && updatedSurvey.is_push_enabled && updatedSurvey.session_id) {
            // Check if this survey is for a session in user's programs
            const { data: session } = await supabase
              .from('sessions')
              .select('program_id')
              .eq('id', updatedSurvey.session_id)
              .single();

            if (session && userProgramIds.includes(session.program_id)) {
              // Check if user has already responded
              const { data: existingResponse } = await supabase
                .from('survey_responses')
                .select('id')
                .eq('survey_id', updatedSurvey.id)
                .eq('user_id', user.id)
                .maybeSingle();

              if (!existingResponse) {
                // Show this survey
                await loadSurvey(updatedSurvey.id);
              }
            }
          }
        }
      )
      .subscribe((status) => {
        console.log('Realtime subscription status:', status);
      });

    return () => {
      console.log('Cleaning up real-time subscription');
      supabase.removeChannel(channel);
    };
  }, [user, userProgramIds, isParticipantOnly, submittedSurveyIds]);

  const loadSurvey = async (surveyId: string) => {
    const { data: surveyData } = await supabase
      .from('surveys')
      .select('id, title, description, session_id, survey_type')
      .eq('id', surveyId)
      .single();

    if (!surveyData) return;

    setSurvey(surveyData);

    const { data: questionsData } = await supabase
      .from('survey_questions')
      .select('*')
      .eq('survey_id', surveyId)
      .order('order_index', { ascending: true });

    if (questionsData?.length) {
      setQuestions(
        questionsData.map(q => ({
          id: q.id,
          question_text: q.question_text,
          question_type: q.question_type as SurveyQuestion['question_type'],
          options: (q.options as string[]) || null,
          is_required: q.is_required || false,
          order_index: q.order_index || 0,
        }))
      );
      setOpen(true);
    }
  };

  const checkForPushSurveys = async () => {
    if (!user || userProgramIds.length === 0 || !isParticipantOnly) return;

    try {
      // Get sessions for user's programs
      const { data: sessions, error: sessionsError } = await supabase
        .from('sessions')
        .select('id')
        .in('program_id', userProgramIds);

      if (sessionsError || !sessions?.length) return;

      const sessionIds = sessions.map(s => s.id);

      // Find active push-enabled surveys for these sessions
      const { data: surveys, error: surveysError } = await supabase
        .from('surveys')
        .select('id, title, description, session_id, survey_type')
        .in('session_id', sessionIds)
        .eq('is_push_enabled', true)
        .eq('is_active', true);

      if (surveysError || !surveys?.length) return;

      // Check if user has already responded to any of these surveys
      for (const surveyItem of surveys) {
        // Skip if already submitted in this session
        if (submittedSurveyIds.has(surveyItem.id)) {
          console.log('Skipping already submitted survey:', surveyItem.id);
          continue;
        }

        const { data: existingResponse } = await supabase
          .from('survey_responses')
          .select('id')
          .eq('survey_id', surveyItem.id)
          .eq('user_id', user.id)
          .maybeSingle();

        if (!existingResponse) {
          // User hasn't responded to this survey, show it
          setSurvey(surveyItem);

          // Fetch questions
          const { data: questionsData } = await supabase
            .from('survey_questions')
            .select('*')
            .eq('survey_id', surveyItem.id)
            .order('order_index', { ascending: true });

          if (questionsData?.length) {
            setQuestions(
              questionsData.map(q => ({
                id: q.id,
                question_text: q.question_text,
                question_type: q.question_type as SurveyQuestion['question_type'],
                options: (q.options as string[]) || null,
                is_required: q.is_required || false,
                order_index: q.order_index || 0,
              }))
            );
            setOpen(true);
          }
          break;
        } else {
          // Add to submitted set to prevent future checks
          setSubmittedSurveyIds(prev => new Set([...prev, surveyItem.id]));
        }
      }
    } catch (error) {
      console.error('Error checking for push surveys:', error);
    }
  };

  const handleResponseChange = (questionId: string, value: string | string[]) => {
    setResponses(prev => ({ ...prev, [questionId]: value }));
  };

  const handleCheckboxChange = (questionId: string, option: string, checked: boolean) => {
    const currentValues = (responses[questionId] as string[]) || [];
    if (checked) {
      handleResponseChange(questionId, [...currentValues, option]);
    } else {
      handleResponseChange(questionId, currentValues.filter(v => v !== option));
    }
  };

  const handleSubmit = async () => {
    if (!user || !survey) return;

    // Validate required questions
    for (const question of questions) {
      if (question.is_required) {
        const response = responses[question.id];
        if (!response || (Array.isArray(response) && response.length === 0) || (typeof response === 'string' && !response.trim())) {
          toast.error(`Please answer: ${question.question_text}`);
          return;
        }
      }
    }

    setSubmitting(true);
    const currentSurveyId = survey.id;
    
    try {
      const { error } = await supabase
        .from('survey_responses')
        .insert({
          survey_id: currentSurveyId,
          user_id: user.id,
          responses: responses,
        });

      if (error) throw error;
      
      // Track submitted survey to prevent reappearance
      setSubmittedSurveyIds(prev => new Set([...prev, currentSurveyId]));
      
      toast.success('Survey submitted successfully!');
      setOpen(false);
      setSurvey(null);
      setQuestions([]);
      setResponses({});
      
      // Check for more surveys after a delay
      setTimeout(() => checkForPushSurveys(), 1000);
    } catch (error: any) {
      console.error('Error submitting survey:', error);
      toast.error('Failed to submit survey');
    } finally {
      setSubmitting(false);
    }
  };

  if (!survey || questions.length === 0) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{survey.title}</DialogTitle>
          {survey.description && (
            <DialogDescription>{survey.description}</DialogDescription>
          )}
          <Badge variant="secondary" className="w-fit">
            {survey.survey_type === 'pre' ? 'Pre-Session' : 'Post-Session'} Survey
          </Badge>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {questions.map((question, index) => (
            <div key={question.id} className="space-y-2">
              <Label className="flex items-start gap-1">
                <span>{index + 1}. {question.question_text}</span>
                {question.is_required && <span className="text-destructive">*</span>}
              </Label>

              {question.question_type === 'short_answer' && (
                <Input
                  value={(responses[question.id] as string) || ''}
                  onChange={(e) => handleResponseChange(question.id, e.target.value)}
                  placeholder="Your answer..."
                />
              )}

              {question.question_type === 'long_answer' && (
                <Textarea
                  value={(responses[question.id] as string) || ''}
                  onChange={(e) => handleResponseChange(question.id, e.target.value)}
                  placeholder="Your answer..."
                  rows={3}
                />
              )}

              {question.question_type === 'multiple_choice' && question.options && (
                <div className="space-y-2">
                  {question.options.map((option, optIndex) => (
                    <div key={optIndex} className="flex items-center gap-2">
                      <Checkbox
                        id={`global-${question.id}-${optIndex}`}
                        checked={((responses[question.id] as string[]) || []).includes(option)}
                        onCheckedChange={(checked) => handleCheckboxChange(question.id, option, !!checked)}
                      />
                      <Label htmlFor={`global-${question.id}-${optIndex}`} className="font-normal cursor-pointer">
                        {option}
                      </Label>
                    </div>
                  ))}
                </div>
              )}

              {question.question_type === 'scale' && (
                <RadioGroup
                  value={(responses[question.id] as string) || ''}
                  onValueChange={(value) => handleResponseChange(question.id, value)}
                  className="flex gap-4"
                >
                  {[1, 2, 3, 4, 5].map((num) => (
                    <div key={num} className="flex flex-col items-center gap-1">
                      <RadioGroupItem value={num.toString()} id={`global-${question.id}-${num}`} />
                      <Label htmlFor={`global-${question.id}-${num}`} className="text-xs font-normal">
                        {num}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              )}
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              'Submit Survey'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
