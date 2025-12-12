import type { Tables } from '@/integrations/supabase/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Calendar, Clock, Play, Video } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

interface SessionCardProps {
  session: Tables<'sessions'>;
}

export function SessionCard({ session }: SessionCardProps) {
  const statusConfig = {
    upcoming: { label: 'Upcoming', className: 'bg-accent text-accent-foreground' },
    live: { label: 'Live Now', className: 'bg-destructive text-destructive-foreground animate-pulse' },
    completed: { label: 'Recording', className: 'bg-secondary text-secondary-foreground' },
  };

  const status = statusConfig[session.status as keyof typeof statusConfig] || statusConfig.upcoming;
  const tags = session.tags || [];
  const sessionDate = session.session_date ? new Date(session.session_date) : new Date();

  return (
    <Card className="overflow-hidden border-border/50 shadow-sm hover:shadow-md transition-all">
      <CardContent className="p-4">
        <div className="flex gap-4">
          <Avatar className="h-14 w-14 border-2 border-primary/20 shrink-0">
            <AvatarImage src={session.facilitator_avatar || ''} alt={session.facilitator_name || 'Facilitator'} />
            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
              {(session.facilitator_name || 'F').slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <h3 className="font-semibold text-foreground line-clamp-2">{session.title}</h3>
              <Badge className={cn("shrink-0 text-xs", status.className)}>
                {session.status === 'live' && <span className="mr-1 h-2 w-2 rounded-full bg-current" />}
                {status.label}
              </Badge>
            </div>
            
            <p className="text-sm text-muted-foreground mb-2">{session.facilitator_name}</p>
            {session.facilitator_bio && (
              <p className="text-xs text-muted-foreground/70 mb-3">{session.facilitator_bio}</p>
            )}
            
            <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {format(sessionDate, 'MMM d, yyyy')}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {session.start_time}
              </span>
            </div>

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs bg-accent/50">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}

            {session.status === 'upcoming' && session.join_link && (
              <Button size="sm" className="w-full gap-2" asChild>
                <a href={session.join_link} target="_blank" rel="noopener noreferrer">
                  <Video className="h-4 w-4" />
                  Join Session
                </a>
              </Button>
            )}
            
            {session.status === 'completed' && session.recording_url && (
              <Button variant="secondary" size="sm" className="w-full gap-2" asChild>
                <a href={session.recording_url} target="_blank" rel="noopener noreferrer">
                  <Play className="h-4 w-4" />
                  Watch Recording
                </a>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
