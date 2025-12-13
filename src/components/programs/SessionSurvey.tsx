import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Loader2, CheckCircle, ClipboardList } from 'lucide-react';

interface SessionSurveyProps {
  sessionId: string;
  surveyType: 'pre' | 'post';
}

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
}

export function SessionSurvey({ sessionId, surveyType }: SessionSurveyProps) {
  const { user } = useAuth();
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [questions, setQuestions] = useState<SurveyQuestion[]>([]);
  const [responses, setResponses] = useState<Record<string, string | string[]>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchSurvey();
  }, [sessionId, surveyType, user]);

  const fetchSurvey = async () => {
    try {
      // Fetch survey for this session and type
      // Show if: (push enabled AND active) OR (push not enabled - always show in session)
      const { data: surveyData, error: surveyError } = await supabase
        .from('surveys')
        .select('id, title, description, is_push_enabled, is_active')
        .eq('session_id', sessionId)
        .eq('survey_type', surveyType)
        .order('created_at', { ascending: false })
        .limit(1);

      if (surveyError) throw surveyError;
      if (!surveyData || surveyData.length === 0) {
        setLoading(false);
        return;
      }

      // Only show survey if: not push-enabled (always visible in session) OR pushed (is_active = true)
      const surveyItem = surveyData[0];
      if (surveyItem.is_push_enabled && !surveyItem.is_active) {
        // Push survey that hasn't been pushed yet - don't show
        setLoading(false);
        return;
      }

      const survey = surveyData[0];
      setSurvey(survey);

      // Fetch questions
      const { data: questionsData, error: questionsError } = await supabase
        .from('survey_questions')
        .select('*')
        .eq('survey_id', survey.id)
        .order('order_index', { ascending: true });

      if (questionsError) throw questionsError;
      setQuestions(
        (questionsData || []).map(q => ({
          id: q.id,
          question_text: q.question_text,
          question_type: q.question_type as SurveyQuestion['question_type'],
          options: (q.options as string[]) || null,
          is_required: q.is_required || false,
          order_index: q.order_index || 0,
        }))
      );

      // Check if user already submitted
      if (user) {
        const { data: responseData } = await supabase
          .from('survey_responses')
          .select('id')
          .eq('survey_id', survey.id)
          .eq('user_id', user.id)
          .maybeSingle();

        if (responseData) {
          setAlreadySubmitted(true);
        }
      }
    } catch (error) {
      console.error('Error fetching survey:', error);
    } finally {
      setLoading(false);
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
    try {
      const { error } = await supabase
        .from('survey_responses')
        .insert({
          survey_id: survey.id,
          user_id: user.id,
          responses: responses,
        });

      if (error) throw error;
      toast.success('Survey submitted successfully!');
      setAlreadySubmitted(true);
    } catch (error: any) {
      console.error('Error submitting survey:', error);
      toast.error('Failed to submit survey');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return null;
  }

  if (!survey || questions.length === 0) {
    return null;
  }

  if (alreadySubmitted) {
    return (
      <Card className="p-4 bg-primary/5 border-primary/20">
        <div className="flex items-center gap-3">
          <CheckCircle className="h-5 w-5 text-primary" />
          <div>
            <p className="font-medium text-foreground">
              {surveyType === 'pre' ? 'Pre-Session' : 'Post-Session'} Survey Completed
            </p>
            <p className="text-sm text-muted-foreground">Thank you for your feedback!</p>
          </div>
        </div>
      </Card>
    );
  }

  // Show Fill Survey button if form is not open yet
  if (!showForm) {
    return (
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ClipboardList className="h-5 w-5 text-primary" />
            <div>
              <h3 className="font-semibold text-foreground">
                {surveyType === 'pre' ? 'Pre-Session' : 'Post-Session'} Survey
              </h3>
              {survey.description && (
                <p className="text-sm text-muted-foreground">{survey.description}</p>
              )}
            </div>
          </div>
          <Button onClick={() => setShowForm(true)}>
            Fill Survey
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <ClipboardList className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-foreground">
          {surveyType === 'pre' ? 'Pre-Session' : 'Post-Session'} Survey
        </h3>
      </div>

      <Card className="p-4 space-y-6">
        {survey.description && (
          <p className="text-sm text-muted-foreground">{survey.description}</p>
        )}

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
                      id={`${question.id}-${optIndex}`}
                      checked={((responses[question.id] as string[]) || []).includes(option)}
                      onCheckedChange={(checked) => handleCheckboxChange(question.id, option, !!checked)}
                    />
                    <Label htmlFor={`${question.id}-${optIndex}`} className="font-normal cursor-pointer">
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
                    <RadioGroupItem value={num.toString()} id={`${question.id}-${num}`} />
                    <Label htmlFor={`${question.id}-${num}`} className="text-xs font-normal">
                      {num}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            )}
          </div>
        ))}

        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowForm(false)} className="flex-1">
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting} className="flex-1">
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
      </Card>
    </div>
  );
}
