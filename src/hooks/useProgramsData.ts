import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export function usePrograms(userId?: string) {
  const [programs, setPrograms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPrograms = useCallback(async () => {
    // Fetch all active programs
    const { data: allPrograms, error } = await supabase
      .from('programs')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching programs:', error);
      setLoading(false);
      return;
    }

    // If user is logged in, also get their memberships to include private programs they've joined
    if (userId) {
      const { data: memberships } = await supabase
        .from('program_cohorts')
        .select('program_id')
        .eq('user_id', userId);

      const joinedProgramIds = new Set(memberships?.map(m => m.program_id) || []);
      
      // Include programs that are either public OR the user has joined
      const accessiblePrograms = (allPrograms || []).filter(p => 
        p.visibility === 'public' || joinedProgramIds.has(p.id)
      );
      
      setPrograms(accessiblePrograms);
    } else {
      // Not logged in - only show public programs
      setPrograms((allPrograms || []).filter(p => p.visibility === 'public'));
    }
    
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchPrograms();
  }, [fetchPrograms]);

  return { programs, loading, refetch: fetchPrograms };
}

export function useUserProgramMemberships(userId?: string) {
  const [memberships, setMemberships] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMemberships = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('program_cohorts')
      .select('*')
      .eq('user_id', userId);
    
    if (!error && data) {
      setMemberships(data);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchMemberships();
  }, [fetchMemberships]);

  return { memberships, loading, refetch: fetchMemberships };
}

export function useProgramDetail(programId: string) {
  const [program, setProgram] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProgram = async () => {
      const { data, error } = await supabase
        .from('programs')
        .select('*')
        .eq('id', programId)
        .single();
      
      if (!error && data) {
        setProgram(data);
      }
      setLoading(false);
    };
    fetchProgram();
  }, [programId]);

  return { program, loading };
}

export function useProgramDays(programId: string) {
  const [days, setDays] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDays = async () => {
      const { data, error } = await supabase
        .from('program_days')
        .select('*')
        .eq('program_id', programId)
        .order('day_number', { ascending: true });
      
      if (!error && data) {
        setDays(data);
      }
      setLoading(false);
    };
    fetchDays();
  }, [programId]);

  return { days, loading };
}

export function useProgramSessions(programId: string) {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSessions = async () => {
      const { data, error } = await supabase
        .from('sessions')
        .select('*')
        .eq('program_id', programId)
        .eq('is_published', true)
        .order('session_date', { ascending: true })
        .order('start_time', { ascending: true });
      
      if (!error && data) {
        setSessions(data);
      }
      setLoading(false);
    };
    fetchSessions();
  }, [programId]);

  return { sessions, loading };
}

export function useProgramSpeakers(programId: string) {
  const [speakers, setSpeakers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSpeakers = async () => {
      const { data, error } = await supabase
        .from('program_speakers')
        .select('*')
        .eq('program_id', programId)
        .order('name', { ascending: true });
      
      if (!error && data) {
        setSpeakers(data);
      }
      setLoading(false);
    };
    fetchSpeakers();
  }, [programId]);

  return { speakers, loading };
}

export function useProgramResources(programId: string) {
  const [resources, setResources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResources = async () => {
      const { data, error } = await supabase
        .from('assets')
        .select('*')
        .eq('program_id', programId)
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        setResources(data);
      }
      setLoading(false);
    };
    fetchResources();
  }, [programId]);

  return { resources, loading };
}

export function useSessionDetail(sessionId: string, programId: string) {
  const [session, setSession] = useState<any>(null);
  const [program, setProgram] = useState<any>(null);
  const [day, setDay] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const [sessionResult, programResult] = await Promise.all([
        supabase.from('sessions').select('*').eq('id', sessionId).single(),
        supabase.from('programs').select('*').eq('id', programId).single()
      ]);

      if (sessionResult.data) {
        setSession(sessionResult.data);
        
        // Fetch day if session has day_id
        if (sessionResult.data.day_id) {
          const { data: dayData } = await supabase
            .from('program_days')
            .select('*')
            .eq('id', sessionResult.data.day_id)
            .single();
          if (dayData) setDay(dayData);
        }
      }

      if (programResult.data) {
        setProgram(programResult.data);
      }

      setLoading(false);
    };
    fetchData();
  }, [sessionId, programId]);

  return { session, program, day, loading };
}

export function useSessionResources(sessionId: string) {
  const [resources, setResources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResources = async () => {
      const { data, error } = await supabase
        .from('session_resources')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });
      
      if (!error && data) {
        setResources(data);
      }
      setLoading(false);
    };
    fetchResources();
  }, [sessionId]);

  return { resources, loading };
}
