import { AppLayout } from '@/components/layout/AppLayout';
import { SessionCard } from '@/components/sessions/SessionCard';
import { useSessions } from '@/hooks/useSupabaseData';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';
import { Calendar, Video, PlayCircle } from 'lucide-react';

export default function Sessions() {
  const { sessions, loading } = useSessions();
  
  const upcomingSessions = sessions.filter(s => s.status === 'upcoming' || s.status === 'live');
  const pastSessions = sessions.filter(s => s.status === 'completed' && s.recording_url);

  return (
    <AppLayout>
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-lg border-b border-border/50">
        <div className="px-4 py-4">
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            Live Sessions
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Learn from experts and community leaders</p>
        </div>
      </header>

      <div className="px-4 py-4">
        <Tabs defaultValue="upcoming" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="upcoming" className="gap-2">
              <Video className="h-4 w-4" />
              Upcoming
            </TabsTrigger>
            <TabsTrigger value="recordings" className="gap-2">
              <PlayCircle className="h-4 w-4" />
              Recordings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="space-y-4">
            {loading ? (
              Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-40 w-full" />
              ))
            ) : upcomingSessions.length > 0 ? (
              upcomingSessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))
            ) : (
              <Card className="p-12 text-center">
                <Video className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">No upcoming sessions</p>
                <p className="text-sm text-muted-foreground/70">Check back soon!</p>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="recordings" className="space-y-4">
            {loading ? (
              Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-40 w-full" />
              ))
            ) : pastSessions.length > 0 ? (
              pastSessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))
            ) : (
              <Card className="p-12 text-center">
                <PlayCircle className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">No recordings yet</p>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
