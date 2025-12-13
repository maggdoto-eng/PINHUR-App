import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Send, CheckCircle, XCircle, User, Download, BarChart3, Users } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

interface SurveyAnalyticsProps {
  surveyId: string;
  surveyTitle: string;
  programId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface SurveyQuestion {
  id: string;
  question_text: string;
  question_type: string;
  order_index: number;
  options: string[] | null;
}

interface UserResponse {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  hasResponded: boolean;
  responses: Record<string, any> | null;
  completedAt: string | null;
}

const CHART_COLORS = [
  'hsl(var(--primary))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
  'hsl(142, 76%, 36%)',
  'hsl(47, 100%, 50%)',
  'hsl(280, 65%, 60%)',
];

export function SurveyAnalytics({ surveyId, surveyTitle, programId, open, onOpenChange }: SurveyAnalyticsProps) {
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState<SurveyQuestion[]>([]);
  const [userResponses, setUserResponses] = useState<UserResponse[]>([]);
  const [pushingUserId, setPushingUserId] = useState<string | null>(null);
  const chartRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchAnalytics();
    }
  }, [open, surveyId]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      // Fetch survey questions
      const { data: questionsData, error: questionsError } = await supabase
        .from('survey_questions')
        .select('id, question_text, question_type, order_index, options')
        .eq('survey_id', surveyId)
        .order('order_index', { ascending: true });

      if (questionsError) throw questionsError;
      setQuestions((questionsData || []).map(q => ({
        ...q,
        options: q.options as string[] | null
      })));

      // Fetch all participants in this program
      const { data: cohortData, error: cohortError } = await supabase
        .from('program_cohorts')
        .select('user_id')
        .eq('program_id', programId)
        .eq('status', 'active');

      if (cohortError) throw cohortError;

      const userIds = (cohortData || []).map(c => c.user_id);

      if (userIds.length === 0) {
        setUserResponses([]);
        setLoading(false);
        return;
      }

      // Fetch user profiles
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .in('id', userIds);

      if (profilesError) throw profilesError;

      // Fetch survey responses
      const { data: responsesData, error: responsesError } = await supabase
        .from('survey_responses')
        .select('user_id, responses, completed_at')
        .eq('survey_id', surveyId)
        .in('user_id', userIds);

      if (responsesError) throw responsesError;

      // Map responses to users
      const responseMap = new Map<string, { responses: Record<string, any>; completedAt: string }>();
      (responsesData || []).forEach(r => {
        responseMap.set(r.user_id!, { 
          responses: r.responses as Record<string, any>, 
          completedAt: r.completed_at || '' 
        });
      });

      // Build user responses list
      const userResponsesList: UserResponse[] = (profilesData || []).map(profile => {
        const responseData = responseMap.get(profile.id);
        return {
          userId: profile.id,
          firstName: profile.first_name,
          lastName: profile.last_name,
          email: profile.email,
          hasResponded: !!responseData,
          responses: responseData?.responses || null,
          completedAt: responseData?.completedAt || null,
        };
      });

      // Sort: not responded first, then by name
      userResponsesList.sort((a, b) => {
        if (a.hasResponded !== b.hasResponded) {
          return a.hasResponded ? 1 : -1;
        }
        return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
      });

      setUserResponses(userResponsesList);
    } catch (error) {
      console.error('Error fetching analytics:', error);
      toast({ title: 'Error', description: 'Failed to load analytics', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handlePushToUser = async (userId: string) => {
    setPushingUserId(userId);
    try {
      const { error } = await supabase
        .from('notification_logs')
        .insert({
          user_id: userId,
          title: 'Survey Reminder',
          body: `Please complete the survey: ${surveyTitle}`,
        });

      if (error) throw error;
      toast({ title: 'Success', description: 'Reminder sent to user' });
    } catch (error: any) {
      console.error('Error pushing to user:', error);
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setPushingUserId(null);
    }
  };

  const getChartDataForQuestion = (question: SurveyQuestion) => {
    const respondedUsers = userResponses.filter(u => u.hasResponded && u.responses);
    
    if (question.question_type === 'multiple_choice' && question.options) {
      const counts: Record<string, number> = {};
      question.options.forEach(opt => counts[opt] = 0);
      
      respondedUsers.forEach(user => {
        const answer = user.responses?.[question.id];
        if (answer && counts.hasOwnProperty(answer)) {
          counts[answer]++;
        }
      });
      
      return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }
    
    if (question.question_type === 'scale') {
      const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      
      respondedUsers.forEach(user => {
        const answer = user.responses?.[question.id];
        if (answer && typeof answer === 'number' && counts.hasOwnProperty(answer)) {
          counts[answer]++;
        }
      });
      
      return Object.entries(counts).map(([name, value]) => ({ name: `${name} Star`, value: Number(value) }));
    }
    
    return null;
  };

  const downloadChart = async (questionId: string, questionText: string) => {
    const chartContainer = chartRefs.current[questionId];
    if (!chartContainer) return;

    try {
      const svgElement = chartContainer.querySelector('svg');
      if (!svgElement) return;

      const svgData = new XMLSerializer().serializeToString(svgElement);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      
      img.onload = () => {
        canvas.width = img.width * 2;
        canvas.height = img.height * 2;
        ctx?.scale(2, 2);
        ctx!.fillStyle = 'white';
        ctx!.fillRect(0, 0, canvas.width, canvas.height);
        ctx?.drawImage(img, 0, 0);
        
        const pngUrl = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.download = `chart-${questionText.slice(0, 30).replace(/[^a-z0-9]/gi, '_')}.png`;
        downloadLink.href = pngUrl;
        downloadLink.click();
        
        URL.revokeObjectURL(url);
      };
      
      img.src = url;
    } catch (error) {
      console.error('Error downloading chart:', error);
      toast({ title: 'Error', description: 'Failed to download chart', variant: 'destructive' });
    }
  };

  const respondedCount = userResponses.filter(u => u.hasResponded).length;
  const totalCount = userResponses.length;
  const responseRate = totalCount > 0 ? Math.round((respondedCount / totalCount) * 100) : 0;

  const getResponseDisplay = (questionId: string, response: Record<string, any> | null) => {
    if (!response || !response[questionId]) return '-';
    const value = response[questionId];
    if (Array.isArray(value)) {
      return value.join(', ');
    }
    return String(value);
  };

  const chartsQuestions = questions.filter(q => 
    q.question_type === 'multiple_choice' || q.question_type === 'scale'
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Survey Analytics: {surveyTitle}</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Summary Stats */}
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Participants</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{totalCount}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Responses</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{respondedCount}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Response Rate</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{responseRate}%</div>
                </CardContent>
              </Card>
            </div>

            <Tabs defaultValue="charts" className="space-y-4">
              <TabsList>
                <TabsTrigger value="charts" className="gap-2">
                  <BarChart3 className="h-4 w-4" /> Charts
                </TabsTrigger>
                <TabsTrigger value="responses" className="gap-2">
                  <Users className="h-4 w-4" /> Individual Responses
                </TabsTrigger>
              </TabsList>

              <TabsContent value="charts">
                {chartsQuestions.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <p className="text-muted-foreground">No multiple choice or scale questions to visualize.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid gap-6 md:grid-cols-2">
                    {chartsQuestions.map((question) => {
                      const chartData = getChartDataForQuestion(question);
                      if (!chartData) return null;
                      
                      return (
                        <Card key={question.id}>
                          <CardHeader className="pb-2">
                            <div className="flex items-start justify-between">
                              <CardTitle className="text-sm font-medium">{question.question_text}</CardTitle>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => downloadChart(question.id, question.question_text)}
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                            </div>
                          </CardHeader>
                          <CardContent>
                            <div 
                              ref={(el) => chartRefs.current[question.id] = el}
                              className="h-64"
                            >
                              {question.question_type === 'scale' ? (
                                <ResponsiveContainer width="100%" height="100%">
                                  <BarChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="name" />
                                    <YAxis allowDecimals={false} />
                                    <Tooltip />
                                    <Bar dataKey="value" fill="hsl(var(--primary))" />
                                  </BarChart>
                                </ResponsiveContainer>
                              ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                  <PieChart>
                                    <Pie
                                      data={chartData}
                                      cx="50%"
                                      cy="50%"
                                      labelLine={false}
                                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                                      outerRadius={80}
                                      fill="#8884d8"
                                      dataKey="value"
                                    >
                                      {chartData.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                      ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend />
                                  </PieChart>
                                </ResponsiveContainer>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="responses">
                {userResponses.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <p className="text-muted-foreground">No participants enrolled in this program yet.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Participant Responses</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <Accordion type="single" collapsible className="w-full">
                        {userResponses.map((user) => (
                          <AccordionItem key={user.userId} value={user.userId}>
                            <AccordionTrigger className="px-4 hover:no-underline">
                              <div className="flex items-center gap-4 w-full">
                                <div className="flex items-center gap-2">
                                  <User className="h-4 w-4 text-muted-foreground" />
                                  <span className="font-medium">{user.firstName} {user.lastName}</span>
                                </div>
                                <span className="text-sm text-muted-foreground">{user.email}</span>
                                <div className="ml-auto mr-4 flex items-center gap-2">
                                  {user.hasResponded ? (
                                    <Badge variant="default" className="gap-1">
                                      <CheckCircle className="h-3 w-3" />
                                      Completed
                                    </Badge>
                                  ) : (
                                    <>
                                      <Badge variant="destructive" className="gap-1">
                                        <XCircle className="h-3 w-3" />
                                        Not Filled
                                      </Badge>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handlePushToUser(user.userId);
                                        }}
                                        disabled={pushingUserId === user.userId}
                                      >
                                        {pushingUserId === user.userId ? (
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                          <Send className="h-3 w-3" />
                                        )}
                                        <span className="ml-1">Push</span>
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </AccordionTrigger>
                            <AccordionContent>
                              {user.hasResponded && user.responses ? (
                                <div className="px-4 pb-4">
                                  <Table>
                                    <TableHeader>
                                      <TableRow>
                                        <TableHead className="w-1/2">Question</TableHead>
                                        <TableHead>Response</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {questions.map((question) => (
                                        <TableRow key={question.id}>
                                          <TableCell className="font-medium">{question.question_text}</TableCell>
                                          <TableCell>{getResponseDisplay(question.id, user.responses)}</TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                  {user.completedAt && (
                                    <p className="text-xs text-muted-foreground mt-2">
                                      Completed: {new Date(user.completedAt).toLocaleString()}
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <div className="px-4 pb-4">
                                  <p className="text-muted-foreground text-sm">No responses yet.</p>
                                </div>
                              )}
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
