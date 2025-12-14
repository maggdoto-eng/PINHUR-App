import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowLeft, BookOpen, Users, ChevronDown, ChevronUp, FileText, Link as LinkIcon, Building, Handshake } from 'lucide-react';
import { useProgramDetail, useProgramDays, useProgramSessions, useProgramSpeakers, useProgramResources } from '@/hooks/useProgramsData';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface ProgramDetailProps {
  programId: string;
  onBack: () => void;
  onSessionSelect: (sessionId: string) => void;
}

export function ProgramDetail({ programId, onBack, onSessionSelect }: ProgramDetailProps) {
  const { program, loading: programLoading } = useProgramDetail(programId);
  const [prefetched, setPrefetched] = useState(false);
  useEffect(() => {
    if (!prefetched) setTimeout(() => setPrefetched(true), 150);
  }, [prefetched]);
  const { days, loading: daysLoading } = useProgramDays(programId);
  const { sessions, loading: sessionsLoading } = useProgramSessions(programId);
  const { speakers, loading: speakersLoading } = useProgramSpeakers(programId);
  const { resources, loading: resourcesLoading } = useProgramResources(programId);

  const [openDays, setOpenDays] = useState<Set<string>>(new Set());
  const [partners, setPartners] = useState<any[]>([]);
  const [partnersLoading, setPartnersLoading] = useState(true);
  const [participants, setParticipants] = useState<any[]>([]);
  const [participantsLoading, setParticipantsLoading] = useState(true);

  useEffect(() => {
    const fetchPartners = async () => {
      const { data } = await supabase
        .from('program_partners')
        .select('*')
        .eq('program_id', programId);
      setPartners(data || []);
      setPartnersLoading(false);
    };
    const fetchParticipants = async () => {
      const { data } = await supabase
        .from('program_cohorts')
        .select(`*, profile:profiles!program_cohorts_user_id_fkey(id, first_name, last_name, avatar_url, designation, organization)`)
        .eq('program_id', programId);
      setParticipants((data as any[]) || []);
      setParticipantsLoading(false);
    };
    fetchPartners();
    fetchParticipants();
  }, [programId]);

  const toggleDay = (dayId: string) => {
    const newOpenDays = new Set(openDays);
    if (newOpenDays.has(dayId)) {
      newOpenDays.delete(dayId);
    } else {
      newOpenDays.add(dayId);
    }
    setOpenDays(newOpenDays);
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { className: string; label: string }> = {
      ongoing: { className: 'bg-primary/20 text-primary-foreground', label: 'Ongoing' },
      upcoming: { className: 'bg-orange-500/20 text-orange-100', label: 'Upcoming' },
      planned: { className: 'bg-blue-500/20 text-blue-100', label: 'Planned' },
      completed: { className: 'bg-muted text-muted-foreground', label: 'Completed' },
    };
    const variant = variants[status] || variants.planned;
    return <Badge className={cn("text-xs", variant.className)}>{variant.label}</Badge>;
  };

  const getSessionsByDay = (dayId: string) => {
    return sessions.filter(s => s.day_id === dayId);
  };

  const isLoading = programLoading || daysLoading || sessionsLoading;

  if (programLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Skeleton className="h-48 w-full" />
        <div className="p-4 space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!program) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Program not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header with Back Button */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-lg border-b border-border/50">
        <div className="flex items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="font-semibold text-foreground truncate">
            {program.display_title || program.name}
          </h1>
        </div>
      </header>

      {/* Program Hero */}
      <div 
        className="p-4 text-primary-foreground"
        style={{ backgroundColor: program.primary_color || 'hsl(var(--primary))' }}
      >
        <div className="flex items-start gap-4">
          <div className="h-16 w-16 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
            {program.logo_url ? (
              <img src={program.logo_url} alt={program.name} className="h-full w-full object-contain" />
            ) : (
              <BookOpen className="h-8 w-8" />
            )}
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            <h2 className="font-bold text-lg leading-tight">{program.name}</h2>
            <p className="text-sm opacity-90">
              {program.number_of_days} days • {program.target_participants} {program.theme_text || 'youth'}
            </p>
          </div>
        </div>
        <div className="mt-3">
          {getStatusBadge(program.status || 'planned')}
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="schedule" className="w-full">
        <TabsList className="w-full justify-start rounded-none border-b bg-transparent h-auto p-0">
          <TabsTrigger 
            value="schedule" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3 px-4"
          >
            Schedule
          </TabsTrigger>
          {/* Only show Resources tab if there are resources */}
          {!resourcesLoading && resources.length > 0 && (
            <TabsTrigger 
              value="resources"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3 px-4"
            >
              Resources
            </TabsTrigger>
          )}
          <TabsTrigger 
            value="speakers"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3 px-4"
          >
            Speakers
          </TabsTrigger>
          {!partnersLoading && partners.length > 0 && (
            <TabsTrigger 
              value="partners"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3 px-4"
            >
              Partners
            </TabsTrigger>
          )}
          <TabsTrigger 
            value="participants"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-3 px-4"
          >
            Participants
          </TabsTrigger>
        </TabsList>

        {/* Schedule Tab */}
        <TabsContent value="schedule" className="p-4 space-y-3 mt-0">
          {daysLoading || sessionsLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))
          ) : days.length > 0 ? (
            days.map((day) => {
              const daySessions = getSessionsByDay(day.id);
              const isOpen = openDays.has(day.id);
              const completedCount = daySessions.filter(s => s.status === 'completed').length;

              return (
                <Collapsible key={day.id} open={isOpen} onOpenChange={() => toggleDay(day.id)}>
                  <Card className="overflow-hidden">
                    <CollapsibleTrigger className="w-full p-4 flex items-center gap-3 text-left hover:bg-muted/50 transition-colors">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-semibold text-primary">{day.day_number}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-foreground">
                          Day {day.day_number} – {day.title}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {daySessions.length} session{daySessions.length !== 1 ? 's' : ''}
                          {completedCount > 0 && ` • ${completedCount} completed`}
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-muted-foreground" />
                      )}
                    </CollapsibleTrigger>
                    
                    <CollapsibleContent>
                      <div className="px-4 pb-4 space-y-2">
                        {daySessions.map((session) => (
                          <Card 
                            key={session.id}
                            className="p-3 cursor-pointer hover:bg-muted/50 transition-colors"
                            onClick={() => onSessionSelect(session.id)}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h4 className="font-medium text-foreground text-sm">{session.title}</h4>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {session.start_time?.slice(0, 5)} – {session.end_time?.slice(0, 5)} • {session.location || 'TBD'}
                                </p>
                              </div>
                              {session.status === 'completed' && (
                                <Badge variant="outline" className="text-primary border-primary/20 bg-primary/5 text-xs flex-shrink-0">
                                  Completed
                                </Badge>
                              )}
                            </div>
                          </Card>
                        ))}
                        {daySessions.length === 0 && (
                          <p className="text-sm text-muted-foreground text-center py-2">
                            No sessions scheduled yet
                          </p>
                        )}
                      </div>
                    </CollapsibleContent>
                  </Card>
                </Collapsible>
              );
            })
          ) : (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">No schedule available yet</p>
            </Card>
          )}
        </TabsContent>

        {/* Resources Tab */}
        <TabsContent value="resources" className="p-4 space-y-3 mt-0">
          {resourcesLoading ? (
            Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))
          ) : resources.length > 0 ? (
            resources.map((resource) => (
              <Card 
                key={resource.id}
                className="p-3 flex items-center gap-3 cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => window.open(resource.url, '_blank')}
              >
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  {resource.resource_type === 'link' ? (
                    <LinkIcon className="h-5 w-5 text-primary" />
                  ) : (
                    <FileText className="h-5 w-5 text-primary" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="font-medium text-foreground text-sm truncate">{resource.name}</h4>
                  <p className="text-xs text-muted-foreground uppercase">{resource.asset_type || 'File'}</p>
                </div>
              </Card>
            ))
          ) : (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">No resources available yet</p>
            </Card>
          )}
        </TabsContent>

        {/* Speakers Tab */}
        <TabsContent value="speakers" className="p-4 space-y-3 mt-0">
          {speakersLoading ? (
            Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))
          ) : speakers.length > 0 ? (
            speakers.map((speaker) => (
              <Card key={speaker.id} className="p-4 flex items-start gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={speaker.avatar_url || ''} alt={speaker.name} />
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {speaker.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <h4 className="font-medium text-foreground">{speaker.name}</h4>
                  {speaker.organization && (
                    <p className="text-sm text-muted-foreground">{speaker.organization}</p>
                  )}
                  {speaker.bio && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{speaker.bio}</p>
                  )}
                </div>
              </Card>
            ))
          ) : (
            <Card className="p-8 text-center">
              <Users className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
              <p className="text-muted-foreground">No speakers added yet</p>
            </Card>
          )}
        </TabsContent>

        {/* Partners Tab */}
        <TabsContent value="partners" className="p-4 space-y-3 mt-0">
          {partners.map((partner) => (
            <Card key={partner.id} className="p-4 flex items-center gap-3">
              <Avatar className="h-12 w-12 rounded-lg">
                <AvatarImage src={partner.logo_url || ''} className="object-contain" />
                <AvatarFallback className="rounded-lg bg-muted">
                  <Building className="h-6 w-6 text-muted-foreground" />
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <h4 className="font-medium text-foreground">{partner.name}</h4>
                <Badge variant="outline" className="text-xs">
                  {partner.relation_type === 'other' ? partner.custom_relation : partner.relation_type}
                </Badge>
              </div>
            </Card>
          ))}
        </TabsContent>

        {/* Participants Tab */}
        <TabsContent value="participants" className="p-4 space-y-3 mt-0">
          {participantsLoading ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)
          ) : participants.length > 0 ? (
            participants.map((p) => (
              <Card key={p.id} className="p-3 flex items-center gap-3">
                <Avatar>
                  <AvatarImage src={p.profile?.avatar_url || ''} />
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {p.profile?.first_name?.[0]}{p.profile?.last_name?.[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <h4 className="font-medium text-foreground text-sm">
                    {p.profile?.first_name} {p.profile?.last_name}
                  </h4>
                  {(p.profile?.designation || p.profile?.organization) && (
                    <p className="text-xs text-muted-foreground">
                      {p.profile?.designation}{p.profile?.designation && p.profile?.organization && ', '}{p.profile?.organization}
                    </p>
                  )}
                </div>
              </Card>
            ))
          ) : (
            <Card className="p-8 text-center">
              <Users className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
              <p className="text-muted-foreground">No participants yet</p>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
