import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { QrCode, HelpCircle, Users } from 'lucide-react';
import { usePrograms, useUserProgramMemberships } from '@/hooks/useProgramsData';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface ProgramsListProps {
  onProgramSelect: (programId: string) => void;
}

export function ProgramsList({ onProgramSelect }: ProgramsListProps) {
  const { user } = useAuth();
  const { programs, loading, refetch: refetchPrograms } = usePrograms(user?.id);
  const { memberships, loading: membershipsLoading, refetch: refetchMemberships } = useUserProgramMemberships(user?.id);
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);

  const refetchAll = () => {
    refetchPrograms();
    refetchMemberships();
  };

  const joinedProgramIds = new Set(memberships.map(m => m.program_id));

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { className: string; label: string }> = {
      ongoing: { className: 'bg-primary/10 text-primary border-primary/20', label: 'Ongoing' },
      upcoming: { className: 'bg-orange-500/10 text-orange-600 border-orange-500/20', label: 'Upcoming' },
      planned: { className: 'bg-blue-500/10 text-blue-600 border-blue-500/20', label: 'Planned' },
      completed: { className: 'bg-muted text-muted-foreground border-border', label: 'Completed' },
    };
    const variant = variants[status] || variants.planned;
    return <Badge variant="outline" className={variant.className}>{variant.label}</Badge>;
  };

  const handleJoinWithCode = async () => {
    if (!joinCode.trim()) {
      toast.error('Please enter a program code');
      return;
    }

    if (!user) {
      toast.error('Please log in to join a program');
      return;
    }

    setJoining(true);
    try {
      // Find program by join code
      const { data: program, error: findError } = await supabase
        .from('programs')
        .select('id, name')
        .eq('join_code', joinCode.trim().toUpperCase())
        .maybeSingle();

      if (findError || !program) {
        toast.error('Invalid program code');
        (await import('@/lib/haptics')).hapticNotification('error');
        return;
      }

      // Check if already joined
      const { data: existing } = await supabase
        .from('program_cohorts')
        .select('id')
        .eq('program_id', program.id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existing) {
        toast.info('You have already joined this program');
        (await import('@/lib/haptics')).hapticSelection();
        setJoinCode('');
        onProgramSelect(program.id);
        return;
      }

      // Join the program
      const { error: joinError } = await supabase
        .from('program_cohorts')
        .insert({ program_id: program.id, user_id: user.id });

      if (joinError) throw joinError;

      toast.success(`Successfully joined ${program.name}!`);
      (await import('@/lib/haptics')).hapticNotification('success');
      setJoinCode('');
      refetchAll();
      onProgramSelect(program.id);
    } catch (error) {
      console.error('Error joining program:', error);
      toast.error('Failed to join program');
    } finally {
      setJoining(false);
    }
  };

  const handleJoinProgram = async (programId: string) => {
    if (!user) {
      toast.error('Please log in to join a program');
      return;
    }

    try {
      const { error } = await supabase
        .from('program_cohorts')
        .insert({ program_id: programId, user_id: user.id });

      if (error) throw error;

      toast.success('Successfully joined the program!');
      (await import('@/lib/haptics')).hapticNotification('success');
      refetchAll();
      onProgramSelect(programId);
    } catch (error) {
      console.error('Error joining program:', error);
      toast.error('Failed to join program');
    }
  };

  // Separate joined and available programs
  // Joined programs show regardless of visibility (user has access)
  // Available programs only show public ones
  const joinedPrograms = programs.filter(p => joinedProgramIds.has(p.id));
  const availablePrograms = programs.filter(p => !joinedProgramIds.has(p.id) && p.visibility === 'public');

  const isLoading = loading || membershipsLoading;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-lg border-b border-border/50">
        <div className="px-4 py-4">
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-chart-4">Join a Program</h1>
        </div>
      </header>

      <div className="px-4 py-6 space-y-6">
        {/* Join with Code Section */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-foreground">Have a program code?</span>
            <Tooltip>
              <TooltipTrigger>
                <HelpCircle className="h-4 w-4 text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs">Private programs require a code to join. Ask your program organizer for the code.</p>
              </TooltipContent>
            </Tooltip>
          </div>
          
          <div className="relative">
            <Input
              placeholder="e.g., ACIP-AROR-2025"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              className="pr-10"
            />
            <QrCode className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          </div>
          
          <Button 
            className="w-full" 
            onClick={handleJoinWithCode}
            disabled={joining || !joinCode.trim()}
          >
            {joining ? 'Joining...' : 'Join with Code'}
          </Button>
        </div>

        {/* Divider */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">or</span>
          </div>
        </div>

        {/* Joined Programs */}
        {joinedPrograms.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Your Programs</h2>
            {joinedPrograms.map((program) => (
              <ProgramCard
                key={program.id}
                program={program}
                isJoined={true}
                onSelect={() => onProgramSelect(program.id)}
                getStatusBadge={getStatusBadge}
              />
            ))}
          </div>
        )}

        {/* Available Programs */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Available Programs</h2>
          
          {isLoading ? (
            Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-40 w-full" />
            ))
          ) : availablePrograms.length > 0 ? (
            availablePrograms.map((program) => (
              <ProgramCard
                key={program.id}
                program={program}
                isJoined={false}
                onSelect={() => handleJoinProgram(program.id)}
                getStatusBadge={getStatusBadge}
              />
            ))
          ) : (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">No programs available at the moment</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

interface ProgramCardProps {
  program: any;
  isJoined: boolean;
  onSelect: () => void;
  getStatusBadge: (status: string) => React.ReactNode;
}

function ProgramCard({ program, isJoined, onSelect, getStatusBadge }: ProgramCardProps) {
  const isComingSoon = program.status === 'planned' || program.status === 'upcoming';
  const isClickable = isJoined || program.status === 'ongoing';

  return (
    <Card 
      className={cn(
        "p-4 space-y-3 transition-opacity motion-card",
        !isClickable && !isJoined && "opacity-70"
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1 flex-1">
          <h3 className="font-semibold text-foreground leading-tight">
            {program.display_title || program.name}
          </h3>
          <p className="text-sm text-muted-foreground">{program.location}</p>
        </div>
        {getStatusBadge(program.status || 'planned')}
      </div>

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        {program.number_of_days && (
          <span>{program.number_of_days}-Day Workshop</span>
        )}
        {program.target_participants && (
          <>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3" />
              {program.target_participants} {program.theme_text || 'Youth'} Participants
            </span>
          </>
        )}
      </div>

      {program.description && (
        <p className="text-sm text-muted-foreground line-clamp-2">
          {program.description}
        </p>
      )}

      {isJoined ? (
        <Button className="w-full" onClick={async () => { (await import('@/lib/haptics')).hapticSelection(); onSelect(); }}>
          Resume Program
        </Button>
      ) : isComingSoon ? (
        <Button variant="outline" className="w-full" disabled>
          Coming Soon
        </Button>
      ) : (
        <Button className="w-full" onClick={async () => { (await import('@/lib/haptics')).hapticMedium(); onSelect(); }}>
          Join Program
        </Button>
      )}
    </Card>
  );
}
