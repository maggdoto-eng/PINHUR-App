import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Search, Users } from 'lucide-react';
import { format } from 'date-fns';

interface Participant {
  id: string;
  user_id: string;
  program_id: string;
  joined_at: string;
  status: string;
  profile: {
    id: string;
    first_name: string;
    last_name: string;
    avatar_url: string | null;
    designation: string | null;
    organization: string | null;
    email: string;
  } | null;
}

interface ParticipantsManagerProps {
  programId: string;
}

export function ParticipantsManager({ programId }: ParticipantsManagerProps) {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const { toast } = useToast();

  const fetchParticipants = async () => {
    try {
      // First get cohorts
      const { data: cohortsData, error: cohortsError } = await supabase
        .from('program_cohorts')
        .select('id, user_id, program_id, joined_at, status')
        .eq('program_id', programId)
        .order('joined_at', { ascending: false });

      if (cohortsError) throw cohortsError;

      if (!cohortsData || cohortsData.length === 0) {
        setParticipants([]);
        setLoading(false);
        return;
      }

      // Get profiles for these users
      const userIds = cohortsData.map(c => c.user_id);
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, avatar_url, designation, organization, email')
        .in('id', userIds);

      if (profilesError) throw profilesError;

      // Merge data
      const profilesMap = new Map(profilesData?.map(p => [p.id, p]) || []);
      const merged = cohortsData.map(cohort => ({
        ...cohort,
        profile: profilesMap.get(cohort.user_id) || null,
      }));

      setParticipants(merged);
    } catch (error) {
      console.error('Error fetching participants:', error);
      toast({ title: 'Error', description: 'Failed to load participants', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchParticipants();
  }, [programId]);

  const filteredParticipants = participants.filter((p) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const name = `${p.profile?.first_name || ''} ${p.profile?.last_name || ''}`.toLowerCase();
    const org = (p.profile?.organization || '').toLowerCase();
    return name.includes(query) || org.includes(query);
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <CardTitle>Participants</CardTitle>
          <Badge variant="secondary">{participants.length}</Badge>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search participants..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 w-64"
          />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : participants.length === 0 ? (
          <div className="text-center py-8">
            <Users className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
            <p className="text-muted-foreground">No participants have joined this program yet.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Participant</TableHead>
                <TableHead>Designation & Organization</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredParticipants.map((participant) => (
                <TableRow key={participant.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={participant.profile?.avatar_url || ''} />
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {participant.profile?.first_name?.[0] || ''}
                          {participant.profile?.last_name?.[0] || ''}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">
                          {participant.profile?.first_name} {participant.profile?.last_name}
                        </p>
                        <p className="text-sm text-muted-foreground">{participant.profile?.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {participant.profile?.designation || participant.profile?.organization ? (
                      <span className="text-sm">
                        {participant.profile?.designation}
                        {participant.profile?.designation && participant.profile?.organization && ', '}
                        {participant.profile?.organization}
                      </span>
                    ) : (
                      <span className="text-muted-foreground text-sm">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {format(new Date(participant.joined_at), 'MMM d, yyyy')}
                  </TableCell>
                  <TableCell>
                    <Badge variant={participant.status === 'active' ? 'default' : 'secondary'}>
                      {participant.status || 'active'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
