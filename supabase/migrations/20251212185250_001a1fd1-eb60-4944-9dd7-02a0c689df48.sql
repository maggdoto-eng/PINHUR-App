-- =============================================
-- PROGRAMS MODULE
-- =============================================

CREATE TABLE public.programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  start_date DATE,
  end_date DATE,
  location TEXT,
  partners TEXT[],
  join_code TEXT UNIQUE,
  qr_code_url TEXT,
  districts TEXT[] DEFAULT '{}',
  categories_enabled TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.program_cohorts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'blocked')),
  UNIQUE(program_id, user_id)
);

CREATE TABLE public.program_organizers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(program_id, user_id)
);

-- =============================================
-- SESSIONS MODULE
-- =============================================

CREATE TABLE public.sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  session_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME,
  duration_minutes INTEGER,
  location TEXT,
  facilitator_name TEXT,
  facilitator_bio TEXT,
  facilitator_avatar TEXT,
  status TEXT DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'live', 'past')),
  is_published BOOLEAN DEFAULT false,
  join_link TEXT,
  recording_url TEXT,
  tags TEXT[] DEFAULT '{}',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.session_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.sessions(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  resource_type TEXT CHECK (resource_type IN ('pdf', 'link', 'video', 'document')),
  url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- CONTENT/FEED MODULE
-- =============================================

CREATE TYPE public.post_type AS ENUM ('announcement', 'highlight', 'story', 'challenge', 'resource', 'video');

CREATE TABLE public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT,
  post_type post_type NOT NULL,
  media_url TEXT,
  media_type TEXT CHECK (media_type IN ('image', 'video', 'none')),
  program_id UUID REFERENCES public.programs(id) ON DELETE SET NULL,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  tags TEXT[] DEFAULT '{}',
  district_tags TEXT[] DEFAULT '{}',
  is_published BOOLEAN DEFAULT true,
  is_pinned BOOLEAN DEFAULT false,
  is_featured BOOLEAN DEFAULT false,
  scheduled_at TIMESTAMPTZ,
  likes_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.post_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);

CREATE TABLE public.post_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);

-- =============================================
-- MEDIA/ASSETS MODULE
-- =============================================

CREATE TABLE public.assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  asset_type TEXT CHECK (asset_type IN ('image', 'pdf', 'video', 'document')),
  url TEXT NOT NULL,
  folder TEXT,
  program_id UUID REFERENCES public.programs(id) ON DELETE SET NULL,
  uploaded_by UUID REFERENCES auth.users(id),
  file_size INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- PROJECTS MODULE
-- =============================================

CREATE TYPE public.project_category AS ENUM ('education', 'health', 'environment', 'culture', 'technology');
CREATE TYPE public.project_status AS ENUM ('idea', 'in_progress', 'completed', 'rejected');

CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  problem TEXT,
  solution TEXT,
  category project_category NOT NULL,
  status project_status DEFAULT 'idea',
  district TEXT,
  program_id UUID REFERENCES public.programs(id) ON DELETE SET NULL,
  creator_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  is_approved BOOLEAN DEFAULT true,
  volunteer_open BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.project_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role TEXT DEFAULT 'member' CHECK (role IN ('creator', 'member', 'volunteer')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, user_id)
);

CREATE TABLE public.project_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  media_url TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- EVENTS MODULE
-- =============================================

CREATE TYPE public.event_status AS ENUM ('upcoming', 'ongoing', 'completed', 'cancelled');

CREATE TABLE public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  program_id UUID REFERENCES public.programs(id) ON DELETE SET NULL,
  event_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  location TEXT,
  max_volunteers INTEGER,
  status event_status DEFAULT 'upcoming',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.event_rsvps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'going' CHECK (status IN ('going', 'maybe', 'not_going')),
  attended BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

-- =============================================
-- SURVEYS MODULE
-- =============================================

CREATE TYPE public.question_type AS ENUM ('multiple_choice', 'scale', 'short_answer', 'long_answer');

CREATE TABLE public.surveys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  program_id UUID REFERENCES public.programs(id) ON DELETE SET NULL,
  target_districts TEXT[] DEFAULT '{}',
  target_age_min INTEGER,
  target_age_max INTEGER,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.survey_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id UUID REFERENCES public.surveys(id) ON DELETE CASCADE NOT NULL,
  question_text TEXT NOT NULL,
  question_type question_type NOT NULL,
  options JSONB,
  is_required BOOLEAN DEFAULT false,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.survey_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id UUID REFERENCES public.surveys(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  responses JSONB NOT NULL,
  completed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  program_id UUID REFERENCES public.programs(id) ON DELETE SET NULL,
  start_date TIMESTAMPTZ DEFAULT NOW(),
  end_date TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.poll_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID REFERENCES public.polls(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  option_index INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(poll_id, user_id)
);

-- =============================================
-- OPPORTUNITIES MODULE
-- =============================================

CREATE TYPE public.opportunity_category AS ENUM ('course', 'scholarship', 'job', 'volunteer', 'grant');

CREATE TABLE public.opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  category opportunity_category NOT NULL,
  organization TEXT,
  source_tag TEXT,
  location TEXT,
  is_online BOOLEAN DEFAULT false,
  eligibility TEXT,
  deadline TIMESTAMPTZ,
  apply_link TEXT,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  is_featured BOOLEAN DEFAULT false,
  program_id UUID REFERENCES public.programs(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.opportunity_saves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id UUID REFERENCES public.opportunities(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(opportunity_id, user_id)
);

-- =============================================
-- CHALLENGES & GAMIFICATION MODULE
-- =============================================

CREATE TYPE public.challenge_category AS ENUM ('kindness', 'leadership', 'community', 'culture', 'environment');

CREATE TABLE public.challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  instructions TEXT,
  category challenge_category NOT NULL,
  points INTEGER DEFAULT 0,
  proof_required TEXT,
  deadline TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  auto_approve BOOLEAN DEFAULT false,
  program_id UUID REFERENCES public.programs(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.challenge_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id UUID REFERENCES public.challenges(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  proof_text TEXT,
  proof_media_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  points_awarded INTEGER DEFAULT 0,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  color TEXT,
  criteria TEXT,
  points_required INTEGER DEFAULT 0,
  challenge_id UUID REFERENCES public.challenges(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.user_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  badge_id UUID REFERENCES public.badges(id) ON DELETE CASCADE NOT NULL,
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, badge_id)
);

CREATE TABLE public.leaderboard_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE,
  is_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(program_id)
);

-- =============================================
-- NOTIFICATIONS MODULE
-- =============================================

CREATE TYPE public.notification_type AS ENUM ('announcement', 'session_reminder', 'survey_reminder', 'challenge_reminder', 'opportunity_deadline', 'general');

CREATE TABLE public.notification_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  notification_type notification_type NOT NULL,
  target_programs UUID[],
  target_districts TEXT[],
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sent')),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES public.notification_campaigns(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  is_read BOOLEAN DEFAULT false,
  opened_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- MODERATION MODULE
-- =============================================

CREATE TYPE public.report_type AS ENUM ('post', 'project', 'comment', 'user');
CREATE TYPE public.report_status AS ENUM ('pending', 'reviewed', 'resolved', 'dismissed');

CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_type report_type NOT NULL,
  target_id UUID NOT NULL,
  reporter_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reason TEXT,
  status report_status DEFAULT 'pending',
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  action_taken TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.community_guidelines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  version INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id UUID,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- RLS POLICIES
-- =============================================

ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.program_cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.program_organizers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_saves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_guidelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(_user_id, 'admin')
$$;

-- Helper function to check if user is organizer for a program
CREATE OR REPLACE FUNCTION public.is_program_organizer(_user_id UUID, _program_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.program_organizers
    WHERE user_id = _user_id AND program_id = _program_id
  ) OR public.has_role(_user_id, 'admin')
$$;

-- PROGRAMS POLICIES
CREATE POLICY "Anyone can view active programs" ON public.programs FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage all programs" ON public.programs FOR ALL USING (public.is_admin(auth.uid()));
CREATE POLICY "Organizers can update their programs" ON public.programs FOR UPDATE USING (public.is_program_organizer(auth.uid(), id));

-- PROGRAM COHORTS POLICIES
CREATE POLICY "Users can view their cohort membership" ON public.program_cohorts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage cohorts" ON public.program_cohorts FOR ALL USING (public.is_admin(auth.uid()));
CREATE POLICY "Organizers can manage program cohorts" ON public.program_cohorts FOR ALL USING (public.is_program_organizer(auth.uid(), program_id));
CREATE POLICY "Users can join programs" ON public.program_cohorts FOR INSERT WITH CHECK (auth.uid() = user_id);

-- PROGRAM ORGANIZERS POLICIES
CREATE POLICY "Admins can manage organizers" ON public.program_organizers FOR ALL USING (public.is_admin(auth.uid()));
CREATE POLICY "Organizers can view their assignments" ON public.program_organizers FOR SELECT USING (auth.uid() = user_id);

-- SESSIONS POLICIES
CREATE POLICY "Anyone can view published sessions" ON public.sessions FOR SELECT USING (is_published = true);
CREATE POLICY "Admins can manage all sessions" ON public.sessions FOR ALL USING (public.is_admin(auth.uid()));
CREATE POLICY "Organizers can manage program sessions" ON public.sessions FOR ALL USING (public.is_program_organizer(auth.uid(), program_id));

-- SESSION RESOURCES POLICIES
CREATE POLICY "Anyone can view session resources" ON public.session_resources FOR SELECT USING (true);
CREATE POLICY "Admins can manage resources" ON public.session_resources FOR ALL USING (public.is_admin(auth.uid()));

-- POSTS POLICIES
CREATE POLICY "Anyone can view published posts" ON public.posts FOR SELECT USING (is_published = true);
CREATE POLICY "Admins can manage all posts" ON public.posts FOR ALL USING (public.is_admin(auth.uid()));
CREATE POLICY "Organizers can manage program posts" ON public.posts FOR ALL USING (public.is_program_organizer(auth.uid(), program_id));
CREATE POLICY "Authors can update their posts" ON public.posts FOR UPDATE USING (auth.uid() = author_id);

-- POST LIKES/BOOKMARKS POLICIES
CREATE POLICY "Users can manage their likes" ON public.post_likes FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Anyone can view likes" ON public.post_likes FOR SELECT USING (true);
CREATE POLICY "Users can manage their bookmarks" ON public.post_bookmarks FOR ALL USING (auth.uid() = user_id);

-- ASSETS POLICIES
CREATE POLICY "Authenticated users can view assets" ON public.assets FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage assets" ON public.assets FOR ALL USING (public.is_admin(auth.uid()));
CREATE POLICY "Organizers can manage program assets" ON public.assets FOR ALL USING (public.is_program_organizer(auth.uid(), program_id));

-- PROJECTS POLICIES
CREATE POLICY "Anyone can view approved projects" ON public.projects FOR SELECT USING (is_approved = true);
CREATE POLICY "Users can create projects" ON public.projects FOR INSERT TO authenticated WITH CHECK (auth.uid() = creator_id);
CREATE POLICY "Creators can update their projects" ON public.projects FOR UPDATE USING (auth.uid() = creator_id);
CREATE POLICY "Admins can manage all projects" ON public.projects FOR ALL USING (public.is_admin(auth.uid()));

-- PROJECT MEMBERS POLICIES
CREATE POLICY "Anyone can view project members" ON public.project_members FOR SELECT USING (true);
CREATE POLICY "Users can join open projects" ON public.project_members FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can manage members" ON public.project_members FOR ALL USING (public.is_admin(auth.uid()));

-- PROJECT UPDATES POLICIES
CREATE POLICY "Anyone can view project updates" ON public.project_updates FOR SELECT USING (true);
CREATE POLICY "Members can add updates" ON public.project_updates FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Admins can manage updates" ON public.project_updates FOR ALL USING (public.is_admin(auth.uid()));

-- EVENTS POLICIES
CREATE POLICY "Anyone can view upcoming events" ON public.events FOR SELECT USING (status != 'cancelled');
CREATE POLICY "Admins can manage all events" ON public.events FOR ALL USING (public.is_admin(auth.uid()));
CREATE POLICY "Organizers can manage program events" ON public.events FOR ALL USING (public.is_program_organizer(auth.uid(), program_id));
CREATE POLICY "Users can create events" ON public.events FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);

-- EVENT RSVPS POLICIES
CREATE POLICY "Users can manage their RSVPs" ON public.event_rsvps FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Anyone can view RSVPs" ON public.event_rsvps FOR SELECT USING (true);

-- SURVEYS POLICIES
CREATE POLICY "Anyone can view active surveys" ON public.surveys FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage surveys" ON public.surveys FOR ALL USING (public.is_admin(auth.uid()));
CREATE POLICY "Organizers can manage program surveys" ON public.surveys FOR ALL USING (public.is_program_organizer(auth.uid(), program_id));

-- SURVEY QUESTIONS POLICIES
CREATE POLICY "Anyone can view survey questions" ON public.survey_questions FOR SELECT USING (true);
CREATE POLICY "Admins can manage questions" ON public.survey_questions FOR ALL USING (public.is_admin(auth.uid()));

-- SURVEY RESPONSES POLICIES
CREATE POLICY "Users can submit responses" ON public.survey_responses FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view their responses" ON public.survey_responses FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all responses" ON public.survey_responses FOR SELECT USING (public.is_admin(auth.uid()));

-- POLLS POLICIES
CREATE POLICY "Anyone can view active polls" ON public.polls FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage polls" ON public.polls FOR ALL USING (public.is_admin(auth.uid()));

-- POLL VOTES POLICIES
CREATE POLICY "Users can vote" ON public.poll_votes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view their votes" ON public.poll_votes FOR SELECT USING (auth.uid() = user_id);

-- OPPORTUNITIES POLICIES
CREATE POLICY "Anyone can view open opportunities" ON public.opportunities FOR SELECT USING (status = 'open');
CREATE POLICY "Admins can manage opportunities" ON public.opportunities FOR ALL USING (public.is_admin(auth.uid()));
CREATE POLICY "Organizers can manage program opportunities" ON public.opportunities FOR ALL USING (public.is_program_organizer(auth.uid(), program_id));

-- OPPORTUNITY SAVES POLICIES
CREATE POLICY "Users can manage their saves" ON public.opportunity_saves FOR ALL USING (auth.uid() = user_id);

-- CHALLENGES POLICIES
CREATE POLICY "Anyone can view active challenges" ON public.challenges FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage challenges" ON public.challenges FOR ALL USING (public.is_admin(auth.uid()));
CREATE POLICY "Organizers can manage program challenges" ON public.challenges FOR ALL USING (public.is_program_organizer(auth.uid(), program_id));

-- CHALLENGE SUBMISSIONS POLICIES
CREATE POLICY "Users can submit challenges" ON public.challenge_submissions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view their submissions" ON public.challenge_submissions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage submissions" ON public.challenge_submissions FOR ALL USING (public.is_admin(auth.uid()));

-- BADGES POLICIES
CREATE POLICY "Anyone can view badges" ON public.badges FOR SELECT USING (true);
CREATE POLICY "Admins can manage badges" ON public.badges FOR ALL USING (public.is_admin(auth.uid()));

-- USER BADGES POLICIES
CREATE POLICY "Users can view their badges" ON public.user_badges FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage user badges" ON public.user_badges FOR ALL USING (public.is_admin(auth.uid()));

-- LEADERBOARD SETTINGS POLICIES
CREATE POLICY "Anyone can view leaderboard settings" ON public.leaderboard_settings FOR SELECT USING (true);
CREATE POLICY "Admins can manage leaderboard" ON public.leaderboard_settings FOR ALL USING (public.is_admin(auth.uid()));

-- NOTIFICATION CAMPAIGNS POLICIES
CREATE POLICY "Admins can manage campaigns" ON public.notification_campaigns FOR ALL USING (public.is_admin(auth.uid()));

-- NOTIFICATION LOGS POLICIES
CREATE POLICY "Users can view their notifications" ON public.notification_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can mark as read" ON public.notification_logs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage notifications" ON public.notification_logs FOR ALL USING (public.is_admin(auth.uid()));

-- REPORTS POLICIES
CREATE POLICY "Users can submit reports" ON public.reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "Admins can manage reports" ON public.reports FOR ALL USING (public.is_admin(auth.uid()));

-- COMMUNITY GUIDELINES POLICIES
CREATE POLICY "Anyone can view guidelines" ON public.community_guidelines FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage guidelines" ON public.community_guidelines FOR ALL USING (public.is_admin(auth.uid()));

-- AUDIT LOGS POLICIES
CREATE POLICY "Admins can view audit logs" ON public.audit_logs FOR SELECT USING (public.is_admin(auth.uid()));
CREATE POLICY "System can create logs" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (true);

-- =============================================
-- TRIGGERS FOR UPDATED_AT
-- =============================================

CREATE TRIGGER update_programs_updated_at BEFORE UPDATE ON public.programs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_sessions_updated_at BEFORE UPDATE ON public.sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_surveys_updated_at BEFORE UPDATE ON public.surveys FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_opportunities_updated_at BEFORE UPDATE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_challenges_updated_at BEFORE UPDATE ON public.challenges FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

CREATE INDEX idx_program_cohorts_program ON public.program_cohorts(program_id);
CREATE INDEX idx_program_cohorts_user ON public.program_cohorts(user_id);
CREATE INDEX idx_sessions_program ON public.sessions(program_id);
CREATE INDEX idx_sessions_date ON public.sessions(session_date);
CREATE INDEX idx_posts_program ON public.posts(program_id);
CREATE INDEX idx_posts_created ON public.posts(created_at DESC);
CREATE INDEX idx_projects_program ON public.projects(program_id);
CREATE INDEX idx_projects_category ON public.projects(category);
CREATE INDEX idx_opportunities_category ON public.opportunities(category);
CREATE INDEX idx_opportunities_deadline ON public.opportunities(deadline);
CREATE INDEX idx_challenges_deadline ON public.challenges(deadline);
CREATE INDEX idx_notification_logs_user ON public.notification_logs(user_id);