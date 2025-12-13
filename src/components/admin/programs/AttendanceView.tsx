import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2, CheckCircle, XCircle, Users, MessageSquare, Download } from 'lucide-react';
import { format } from 'date-fns';

interface Session {
  id: string;
  title: string;
  session_date: string;
}

interface AttendanceRecord {
  id: string;
  session_id: string;
  user_id: string;
  marked_at: string;
  user_name?: string;
  user_email?: string;
}

interface ReflectionRecord {
  id: string;
  session_id: string;
  user_id: string;
  reflection_text: string;
  created_at: string;
  user_name?: string;
  user_email?: string;
}

interface AttendanceViewProps {
  programId: string;
}

export function AttendanceView({ programId }: AttendanceViewProps) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [reflections, setReflections] = useState<ReflectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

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

      if (sessionsData && sessionsData.length > 0) {
        const sessionIds = sessionsData.map(s => s.id);

        // Fetch attendance for all sessions
        const { data: attendanceData, error: attendanceError } = await supabase
          .from('session_attendance')
          .select('*')
          .in('session_id', sessionIds);

        if (attendanceError) throw attendanceError;

        // Fetch reflections for all sessions
        const { data: reflectionsData, error: reflectionsError } = await supabase
          .from('session_reflections')
          .select('*')
          .in('session_id', sessionIds);

        if (reflectionsError) throw reflectionsError;

        // Get user profiles for attendance
        if (attendanceData && attendanceData.length > 0) {
          const userIds = [...new Set(attendanceData.map(a => a.user_id))];
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, first_name, last_name, email')
            .in('id', userIds);

          const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
          const enrichedAttendance = attendanceData.map(a => ({
            ...a,
            user_name: profileMap.get(a.user_id) 
              ? `${profileMap.get(a.user_id)!.first_name} ${profileMap.get(a.user_id)!.last_name}`
              : 'Unknown',
            user_email: profileMap.get(a.user_id)?.email || '',
          }));
          setAttendance(enrichedAttendance);
        }

        // Get user profiles for reflections
        if (reflectionsData && reflectionsData.length > 0) {
          const userIds = [...new Set(reflectionsData.map(r => r.user_id))];
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, first_name, last_name, email')
            .in('id', userIds);

          const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
          const enrichedReflections = reflectionsData.map(r => ({
            ...r,
            user_name: profileMap.get(r.user_id)
              ? `${profileMap.get(r.user_id)!.first_name} ${profileMap.get(r.user_id)!.last_name}`
              : 'Unknown',
            user_email: profileMap.get(r.user_id)?.email || '',
          }));
          setReflections(enrichedReflections);
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({ title: 'Error', description: 'Failed to load attendance data', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [programId]);

  const getSessionAttendance = (sessionId: string) => {
    return attendance.filter(a => a.session_id === sessionId);
  };

  const getSessionReflections = (sessionId: string) => {
    return reflections.filter(r => r.session_id === sessionId);
  };

  const exportAttendance = () => {
    const rows: string[][] = [];
    const headers = ['Session Title', 'Session Date', 'Participant Name', 'Participant Email', 'Marked At'];
    rows.push(headers);

    sessions.forEach(session => {
      const sessionAttendance = getSessionAttendance(session.id);
      sessionAttendance.forEach(record => {
        rows.push([
          session.title,
          format(new Date(session.session_date), 'MMM d, yyyy'),
          record.user_name || 'Unknown',
          record.user_email || '',
          format(new Date(record.marked_at), 'MMM d, yyyy h:mm a'),
        ]);
      });
    });

    const csvContent = rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance-export-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    
    toast({ title: 'Success', description: 'Attendance exported successfully' });
  };

  const exportReflections = () => {
    const rows: string[][] = [];
    const headers = ['Session Title', 'Session Date', 'Participant Name', 'Participant Email', 'Reflection', 'Submitted At'];
    rows.push(headers);

    sessions.forEach(session => {
      const sessionReflections = getSessionReflections(session.id);
      sessionReflections.forEach(record => {
        rows.push([
          session.title,
          format(new Date(session.session_date), 'MMM d, yyyy'),
          record.user_name || 'Unknown',
          record.user_email || '',
          record.reflection_text,
          format(new Date(record.created_at), 'MMM d, yyyy'),
        ]);
      });
    });

    const csvContent = rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reflections-export-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    
    toast({ title: 'Success', description: 'Reflections exported successfully' });
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Sessions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{sessions.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Attendance Records</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{attendance.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Reflections</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reflections.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Session-wise Data */}
      <Tabs defaultValue="attendance" className="space-y-4">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="attendance" className="gap-2">
              <Users className="h-4 w-4" /> Attendance
            </TabsTrigger>
            <TabsTrigger value="reflections" className="gap-2">
              <MessageSquare className="h-4 w-4" /> Reflections
            </TabsTrigger>
          </TabsList>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportAttendance} disabled={attendance.length === 0}>
              <Download className="mr-2 h-4 w-4" /> Export Attendance
            </Button>
            <Button variant="outline" size="sm" onClick={exportReflections} disabled={reflections.length === 0}>
              <Download className="mr-2 h-4 w-4" /> Export Reflections
            </Button>
          </div>
        </div>

        <TabsContent value="attendance">
          <Card>
            <CardHeader>
              <CardTitle>Attendance by Session</CardTitle>
              <CardDescription>View who attended each session</CardDescription>
            </CardHeader>
            <CardContent>
              {sessions.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No sessions found</p>
              ) : (
                <div className="space-y-6">
                  {sessions.map((session) => {
                    const sessionAttendance = getSessionAttendance(session.id);
                    return (
                      <div key={session.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <h4 className="font-medium">{session.title}</h4>
                            <p className="text-sm text-muted-foreground">
                              {format(new Date(session.session_date), 'MMM d, yyyy')}
                            </p>
                          </div>
                          <Badge variant="outline">
                            {sessionAttendance.length} attended
                          </Badge>
                        </div>
                        {sessionAttendance.length > 0 ? (
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Participant</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Marked At</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {sessionAttendance.map((record) => (
                                <TableRow key={record.id}>
                                  <TableCell className="font-medium">{record.user_name}</TableCell>
                                  <TableCell>{record.user_email}</TableCell>
                                  <TableCell>
                                    {format(new Date(record.marked_at), 'MMM d, yyyy h:mm a')}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        ) : (
                          <p className="text-sm text-muted-foreground text-center py-4">
                            No attendance recorded yet
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reflections">
          <Card>
            <CardHeader>
              <CardTitle>Reflections by Session</CardTitle>
              <CardDescription>View participant reflections for each session</CardDescription>
            </CardHeader>
            <CardContent>
              {sessions.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No sessions found</p>
              ) : (
                <div className="space-y-6">
                  {sessions.map((session) => {
                    const sessionReflections = getSessionReflections(session.id);
                    return (
                      <div key={session.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <h4 className="font-medium">{session.title}</h4>
                            <p className="text-sm text-muted-foreground">
                              {format(new Date(session.session_date), 'MMM d, yyyy')}
                            </p>
                          </div>
                          <Badge variant="outline">
                            {sessionReflections.length} reflections
                          </Badge>
                        </div>
                        {sessionReflections.length > 0 ? (
                          <div className="space-y-3">
                            {sessionReflections.map((reflection) => (
                              <div key={reflection.id} className="bg-muted/50 rounded-lg p-3">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="font-medium text-sm">{reflection.user_name}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {format(new Date(reflection.created_at), 'MMM d, yyyy')}
                                  </span>
                                </div>
                                <p className="text-sm text-foreground">{reflection.reflection_text}</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground text-center py-4">
                            No reflections submitted yet
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
