import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { Tables } from '@/integrations/supabase/types';

export function usePosts() {
  const [posts, setPosts] = useState<Tables<'posts'>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPosts = async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      
      if (!error && data) {
        setPosts(data);
      }
      setLoading(false);
    };
    fetchPosts();
  }, []);

  return { posts, loading };
}

export function useChallenges() {
  const [challenges, setChallenges] = useState<Tables<'challenges'>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChallenges = async () => {
      const { data, error } = await supabase
        .from('challenges')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        setChallenges(data);
      }
      setLoading(false);
    };
    fetchChallenges();
  }, []);

  return { challenges, loading };
}

export function useOpportunities() {
  const [opportunities, setOpportunities] = useState<Tables<'opportunities'>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOpportunities = async () => {
      const { data, error } = await supabase
        .from('opportunities')
        .select('*')
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        setOpportunities(data);
      }
      setLoading(false);
    };
    fetchOpportunities();
  }, []);

  return { opportunities, loading };
}

export function useProjects() {
  const [projects, setProjects] = useState<Tables<'projects'>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjects = async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        setProjects(data);
      }
      setLoading(false);
    };
    fetchProjects();
  }, []);

  return { projects, loading };
}

export function useSessions() {
  const [sessions, setSessions] = useState<Tables<'sessions'>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSessions = async () => {
      const { data, error } = await supabase
        .from('sessions')
        .select('*')
        .order('session_date', { ascending: true });
      
      if (!error && data) {
        setSessions(data);
      }
      setLoading(false);
    };
    fetchSessions();
  }, []);

  return { sessions, loading };
}

export function useUserProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Tables<'profiles'> | null>(null);
  const [badges, setBadges] = useState<Tables<'badges'>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      const [profileResult, badgesResult] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        supabase
          .from('user_badges')
          .select('*, badges(*)')
          .eq('user_id', user.id)
      ]);

      if (profileResult.data) {
        setProfile(profileResult.data);
      }

      if (badgesResult.data) {
        const earnedBadges = badgesResult.data
          .map((ub: any) => ub.badges)
          .filter(Boolean);
        setBadges(earnedBadges);
      }

      setLoading(false);
    };
    fetchProfile();
  }, [user]);

  return { profile, badges, loading };
}

export function useBadges() {
  const [badges, setBadges] = useState<Tables<'badges'>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBadges = async () => {
      const { data, error } = await supabase
        .from('badges')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        setBadges(data);
      }
      setLoading(false);
    };
    fetchBadges();
  }, []);

  return { badges, loading };
}

export function useChallengeSubmissions(userId?: string) {
  const [submissions, setSubmissions] = useState<Tables<'challenge_submissions'>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSubmissions = async () => {
      if (!userId) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('challenge_submissions')
        .select('*')
        .eq('user_id', userId);
      
      if (!error && data) {
        setSubmissions(data);
      }
      setLoading(false);
    };
    fetchSubmissions();
  }, [userId]);

  return { submissions, loading };
}
