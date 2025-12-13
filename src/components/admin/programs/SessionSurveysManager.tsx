import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Plus, Loader2, Edit2, Trash2, GripVertical, Send, BarChart3, X, Download } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { SurveyAnalytics } from './SurveyAnalytics';

interface SessionSurveysManagerProps {
  programId: string;
}

interface Session {
  id: string;
  title: string;
  session_date: string;
}

interface Survey {
  id: string;
  title: string;
  description: string | null;
  session_id: string | null;
  survey_type: string | null;
  is_push_enabled: boolean;
  is_active: boolean;
  pushed_at: string | null;
  sessions?: Session;
}

interface SurveyQuestion {
  id?: string;
  question_text: string;
  question_type: 'short_answer' | 'long_answer' | 'multiple_choice' | 'scale';
  options: string[] | null;
  is_required: boolean;
  order_index: number;
}

export function SessionSurveysManager({ programId }: SessionSurveysManagerProps) {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSurvey, setEditingSurvey] = useState<Survey | null>(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    session_id: '',
    survey_type: 'pre' as 'pre' | 'post',
    is_push_enabled: false,
  });
  const [questions, setQuestions] = useState<SurveyQuestion[]>([]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [analyticsSurvey, setAnalyticsSurvey] = useState<Survey | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchData();
  }, [programId]);

  const fetchData = async () => {
    try {
      // Fetch sessions for this program
      const { data: sessionsData, error: sessionsError } = await supabase
        .from('sessions')
        .select('id, title, session_date')
        .eq('program_id', programId)
        .order('session_date', { ascending: true });

      if (sessionsError) throw sessionsError;
      setSessions(sessionsData || []);

      // Fetch surveys linked to sessions of this program
      const sessionIds = (sessionsData || []).map(s => s.id);
      if (sessionIds.length > 0) {
        const { data: surveysData, error: surveysError } = await supabase
          .from('surveys')
          .select('*, sessions(id, title, session_date)')
          .in('session_id', sessionIds)
          .order('created_at', { ascending: false });

        if (surveysError) throw surveysError;
        setSurveys(surveysData || []);
      } else {
        setSurveys([]);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({ title: 'Error', description: 'Failed to load surveys', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const openCreateDialog = () => {
    setEditingSurvey(null);
    setFormData({
      title: '',
      description: '',
      session_id: '',
      survey_type: 'pre',
      is_push_enabled: false,
    });
    setQuestions([]);
    setDialogOpen(true);
  };

  const openEditDialog = async (survey: Survey) => {
    setEditingSurvey(survey);
    setFormData({
      title: survey.title,
      description: survey.description || '',
      session_id: survey.session_id || '',
      survey_type: (survey.survey_type as 'pre' | 'post') || 'pre',
      is_push_enabled: survey.is_push_enabled || false,
    });

    // Fetch questions for this survey
    const { data: questionsData, error } = await supabase
      .from('survey_questions')
      .select('*')
      .eq('survey_id', survey.id)
      .order('order_index', { ascending: true });

    if (error) {
      console.error('Error fetching questions:', error);
      setQuestions([]);
    } else {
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
    }

    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.title.trim()) {
      toast({ title: 'Error', description: 'Survey title is required', variant: 'destructive' });
      return;
    }
    if (!formData.session_id) {
      toast({ title: 'Error', description: 'Please select a session', variant: 'destructive' });
      return;
    }
    if (questions.length === 0) {
      toast({ title: 'Error', description: 'Please add at least one question', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      const surveyData = {
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        session_id: formData.session_id,
        survey_type: formData.survey_type,
        is_push_enabled: formData.is_push_enabled,
        program_id: programId,
        is_active: editingSurvey ? editingSurvey.is_active : false,
      };

      let surveyId: string;

      if (editingSurvey) {
        const { error } = await supabase
          .from('surveys')
          .update(surveyData)
          .eq('id', editingSurvey.id);
        if (error) throw error;
        surveyId = editingSurvey.id;

        // Delete existing questions
        await supabase
          .from('survey_questions')
          .delete()
          .eq('survey_id', surveyId);
      } else {
        const { data, error } = await supabase
          .from('surveys')
          .insert([surveyData])
          .select()
          .single();
        if (error) throw error;
        surveyId = data.id;
      }

      // Insert questions
      const questionsToInsert = questions.map((q, index) => ({
        survey_id: surveyId,
        question_text: q.question_text,
        question_type: q.question_type,
        options: q.options,
        is_required: q.is_required,
        order_index: index,
      }));

      const { error: questionsError } = await supabase
        .from('survey_questions')
        .insert(questionsToInsert);

      if (questionsError) throw questionsError;

      toast({ title: 'Success', description: `Survey ${editingSurvey ? 'updated' : 'created'} successfully` });
      setDialogOpen(false);
      fetchData();
    } catch (error: any) {
      console.error('Error saving survey:', error);
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (surveyId: string) => {
    if (!confirm('Are you sure you want to delete this survey?')) return;

    try {
      // Delete questions first
      await supabase.from('survey_questions').delete().eq('survey_id', surveyId);
      // Delete survey
      const { error } = await supabase.from('surveys').delete().eq('id', surveyId);
      if (error) throw error;
      toast({ title: 'Success', description: 'Survey deleted' });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handlePush = async (survey: Survey) => {
    if (!survey.is_push_enabled) {
      toast({ title: 'Info', description: 'Enable push mode first to push the survey', variant: 'default' });
      return;
    }
    // Mark survey as active and set pushed_at timestamp
    try {
      const { error } = await supabase
        .from('surveys')
        .update({ is_active: true, pushed_at: new Date().toISOString() })
        .eq('id', survey.id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Survey pushed to participants!' });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  // Question management
  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        question_text: '',
        question_type: 'short_answer',
        options: null,
        is_required: false,
        order_index: questions.length,
      },
    ]);
  };

  const updateQuestion = (index: number, updates: Partial<SurveyQuestion>) => {
    const newQuestions = [...questions];
    newQuestions[index] = { ...newQuestions[index], ...updates };
    
    // Handle question type change - set/clear options
    if (updates.question_type) {
      if (['multiple_choice'].includes(updates.question_type)) {
        if (!newQuestions[index].options || newQuestions[index].options!.length === 0) {
          newQuestions[index].options = ['Option 1', 'Option 2'];
        }
      } else if (updates.question_type === 'scale') {
        newQuestions[index].options = null;
      } else {
        newQuestions[index].options = null;
      }
    }
    
    setQuestions(newQuestions);
  };

  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const addOption = (questionIndex: number) => {
    const newQuestions = [...questions];
    const options = newQuestions[questionIndex].options || [];
    newQuestions[questionIndex].options = [...options, `Option ${options.length + 1}`];
    setQuestions(newQuestions);
  };

  const updateOption = (questionIndex: number, optionIndex: number, value: string) => {
    const newQuestions = [...questions];
    const options = [...(newQuestions[questionIndex].options || [])];
    options[optionIndex] = value;
    newQuestions[questionIndex].options = options;
    setQuestions(newQuestions);
  };

  const removeOption = (questionIndex: number, optionIndex: number) => {
    const newQuestions = [...questions];
    const options = newQuestions[questionIndex].options || [];
    newQuestions[questionIndex].options = options.filter((_, i) => i !== optionIndex);
    setQuestions(newQuestions);
  };

  // Drag and drop reordering
  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newQuestions = [...questions];
    const draggedItem = newQuestions[draggedIndex];
    newQuestions.splice(draggedIndex, 1);
    newQuestions.splice(index, 0, draggedItem);
    setQuestions(newQuestions);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">Create sessions first to add surveys.</p>
        </CardContent>
      </Card>
    );
  }

  const exportAllSurveys = async () => {
    try {
      toast({ title: 'Exporting...', description: 'Preparing survey data' });
      
      // Fetch all survey responses for this program's surveys
      const surveyIds = surveys.map(s => s.id);
      if (surveyIds.length === 0) {
        toast({ title: 'No data', description: 'No surveys to export', variant: 'destructive' });
        return;
      }

      // Get all questions for all surveys
      const { data: allQuestions } = await supabase
        .from('survey_questions')
        .select('*')
        .in('survey_id', surveyIds)
        .order('order_index');

      // Get all responses
      const { data: allResponses } = await supabase
        .from('survey_responses')
        .select('*')
        .in('survey_id', surveyIds);

      // Get user profiles
      const userIds = [...new Set((allResponses || []).map(r => r.user_id).filter(Boolean))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
      const questionMap = new Map((allQuestions || []).map(q => [q.id, q]));
      const surveyMap = new Map(surveys.map(s => [s.id, s]));

      // Build CSV
      const rows: string[][] = [];
      const headers = ['Survey Title', 'Session', 'Survey Type', 'Participant Name', 'Participant Email', 'Completed At', 'Question', 'Response'];
      rows.push(headers);

      (allResponses || []).forEach(response => {
        const survey = surveyMap.get(response.survey_id);
        const profile = profileMap.get(response.user_id || '');
        const responses = response.responses as Record<string, any> || {};

        Object.entries(responses).forEach(([questionId, answer]) => {
          const question = questionMap.get(questionId);
          rows.push([
            survey?.title || 'Unknown',
            survey?.sessions?.title || 'Unknown',
            survey?.survey_type || '',
            profile ? `${profile.first_name} ${profile.last_name}` : 'Unknown',
            profile?.email || '',
            response.completed_at || '',
            question?.question_text || questionId,
            Array.isArray(answer) ? answer.join(', ') : String(answer),
          ]);
        });
      });

      const csvContent = rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `program-surveys-export-${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      URL.revokeObjectURL(url);

      toast({ title: 'Success', description: 'Survey data exported successfully' });
    } catch (error) {
      console.error('Export error:', error);
      toast({ title: 'Error', description: 'Failed to export surveys', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Session Surveys</h3>
          <p className="text-sm text-muted-foreground">Create pre and post session surveys</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportAllSurveys} disabled={surveys.length === 0}>
            <Download className="mr-2 h-4 w-4" /> Export All Surveys
          </Button>
          <Button onClick={openCreateDialog}>
            <Plus className="mr-2 h-4 w-4" /> Create Survey
          </Button>
        </div>
      </div>

      {surveys.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No surveys yet. Create your first survey.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Survey Title</TableHead>
                <TableHead>Session</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Push Mode</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {surveys.map((survey) => (
                <TableRow key={survey.id}>
                  <TableCell className="font-medium">{survey.title}</TableCell>
                  <TableCell>{survey.sessions?.title || 'Unknown'}</TableCell>
                  <TableCell>
                    <Badge variant={survey.survey_type === 'pre' ? 'secondary' : 'outline'}>
                      {survey.survey_type === 'pre' ? 'Pre-Session' : 'Post-Session'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={survey.is_push_enabled ? 'default' : 'outline'}>
                      {survey.is_push_enabled ? 'Push Enabled' : 'In Session'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Badge variant={survey.is_active ? 'default' : 'secondary'}>
                        {survey.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                      {survey.pushed_at && (
                        <p className="text-xs text-muted-foreground">
                          Pushed: {new Date(survey.pushed_at).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => {
                          setAnalyticsSurvey(survey);
                          setAnalyticsOpen(true);
                        }}
                        title="View Analytics"
                      >
                        <BarChart3 className="h-4 w-4" />
                      </Button>
                      {survey.is_push_enabled && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handlePush(survey)} 
                          title={survey.pushed_at ? "Push Again" : "Push Survey"}
                          disabled={survey.is_active}
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={() => openEditDialog(survey)} title="Edit">
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDelete(survey.id)} title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Survey Builder Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingSurvey ? 'Edit Survey' : 'Create Survey'}</DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Basic Info */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="survey-title">Survey Title *</Label>
                <Input
                  id="survey-title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Session Feedback Survey"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="survey-session">Link to Session *</Label>
                <Select value={formData.session_id} onValueChange={(v) => setFormData({ ...formData, session_id: v })}>
                  <SelectTrigger id="survey-session">
                    <SelectValue placeholder="Select a session" />
                  </SelectTrigger>
                  <SelectContent>
                    {sessions.map((session) => (
                      <SelectItem key={session.id} value={session.id}>
                        {session.title} ({session.session_date})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="survey-type">Survey Type *</Label>
                <Select value={formData.survey_type} onValueChange={(v) => setFormData({ ...formData, survey_type: v as 'pre' | 'post' })}>
                  <SelectTrigger id="survey-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pre">Pre-Session Survey</SelectItem>
                    <SelectItem value="post">Post-Session Survey</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="survey-description">Description</Label>
                <Input
                  id="survey-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of the survey"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 border rounded-lg bg-muted/50">
              <Switch
                id="push-mode"
                checked={formData.is_push_enabled}
                onCheckedChange={(c) => setFormData({ ...formData, is_push_enabled: c })}
              />
              <div>
                <Label htmlFor="push-mode" className="font-medium">Push Mode</Label>
                <p className="text-xs text-muted-foreground">
                  {formData.is_push_enabled
                    ? 'Survey will popup to users when pushed'
                    : 'Survey will appear in session details'}
                </p>
              </div>
            </div>

            {/* Questions Builder */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold">Questions</h4>
                <Button variant="outline" size="sm" onClick={addQuestion}>
                  <Plus className="mr-2 h-4 w-4" /> Add Question
                </Button>
              </div>

              {questions.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center">
                    <p className="text-muted-foreground">No questions yet. Add your first question.</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {questions.map((question, qIndex) => (
                    <Card
                      key={qIndex}
                      draggable
                      onDragStart={() => handleDragStart(qIndex)}
                      onDragOver={(e) => handleDragOver(e, qIndex)}
                      onDragEnd={handleDragEnd}
                      className={`transition-opacity ${draggedIndex === qIndex ? 'opacity-50' : ''}`}
                    >
                      <CardContent className="pt-4 space-y-4">
                        <div className="flex items-start gap-3">
                          <div className="cursor-grab pt-2">
                            <GripVertical className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div className="flex-1 space-y-4">
                            <div className="flex gap-3">
                              <div className="flex-1">
                                <Label>Question {qIndex + 1}</Label>
                                <Textarea
                                  value={question.question_text}
                                  onChange={(e) => updateQuestion(qIndex, { question_text: e.target.value })}
                                  placeholder="Enter your question..."
                                  rows={2}
                                />
                              </div>
                              <div className="w-48">
                                <Label>Type</Label>
                                <Select
                                  value={question.question_type}
                                  onValueChange={(v) => updateQuestion(qIndex, { question_type: v as SurveyQuestion['question_type'] })}
                                >
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="short_answer">Text</SelectItem>
                                    <SelectItem value="long_answer">Paragraph</SelectItem>
                                    <SelectItem value="multiple_choice">Single/Multiple Choice</SelectItem>
                                    <SelectItem value="scale">Rating Scale (1-5)</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>

                            {/* Options for choice questions */}
                            {question.question_type === 'multiple_choice' && (
                              <div className="space-y-2 pl-4 border-l-2">
                                <Label className="text-sm">Answer Options</Label>
                                {(question.options || []).map((option, oIndex) => (
                                  <div key={oIndex} className="flex items-center gap-2">
                                    <Input
                                      value={option}
                                      onChange={(e) => updateOption(qIndex, oIndex, e.target.value)}
                                      placeholder={`Option ${oIndex + 1}`}
                                      className="flex-1"
                                    />
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => removeOption(qIndex, oIndex)}
                                      disabled={(question.options?.length || 0) <= 2}
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                  </div>
                                ))}
                                <Button variant="ghost" size="sm" onClick={() => addOption(qIndex)}>
                                  <Plus className="mr-2 h-4 w-4" /> Add Option
                                </Button>
                              </div>
                            )}

                            {question.question_type === 'scale' && (
                              <p className="text-sm text-muted-foreground pl-4">
                                Participants will rate from 1 (Low) to 5 (High)
                              </p>
                            )}

                            <div className="flex items-center justify-between pt-2 border-t">
                              <div className="flex items-center gap-2">
                                <Checkbox
                                  id={`required-${qIndex}`}
                                  checked={question.is_required}
                                  onCheckedChange={(c) => updateQuestion(qIndex, { is_required: !!c })}
                                />
                                <Label htmlFor={`required-${qIndex}`} className="text-sm">Required</Label>
                              </div>
                              <Button variant="ghost" size="sm" onClick={() => removeQuestion(qIndex)}>
                                <Trash2 className="h-4 w-4 mr-2" /> Remove
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {editingSurvey ? 'Update Survey' : 'Create Survey'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Analytics Dialog */}
      {analyticsSurvey && (
        <SurveyAnalytics
          surveyId={analyticsSurvey.id}
          surveyTitle={analyticsSurvey.title}
          programId={programId}
          open={analyticsOpen}
          onOpenChange={setAnalyticsOpen}
        />
      )}
    </div>
  );
}
