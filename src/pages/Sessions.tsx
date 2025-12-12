import { AppLayout } from '@/components/layout/AppLayout';
import { SessionCard } from '@/components/sessions/SessionCard';
import { mockSessions } from '@/data/mockData';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, Video, PlayCircle } from 'lucide-react';

export default function Sessions() {
  const upcomingSessions = mockSessions.filter(s => s.status === 'upcoming' || s.status === 'live');
  const pastSessions = mockSessions.filter(s => s.status === 'past');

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
            {upcomingSessions.length > 0 ? (
              upcomingSessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))
            ) : (
              <div className="text-center py-12">
                <Video className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">No upcoming sessions</p>
                <p className="text-sm text-muted-foreground/70">Check back soon!</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="recordings" className="space-y-4">
            {pastSessions.length > 0 ? (
              pastSessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))
            ) : (
              <div className="text-center py-12">
                <PlayCircle className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">No recordings yet</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
