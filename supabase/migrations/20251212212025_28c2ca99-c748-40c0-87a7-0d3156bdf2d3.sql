-- Add new columns to programs table
ALTER TABLE public.programs 
ADD COLUMN IF NOT EXISTS display_title text,
ADD COLUMN IF NOT EXISTS visibility text DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
ADD COLUMN IF NOT EXISTS status text DEFAULT 'planned' CHECK (status IN ('planned', 'upcoming', 'ongoing', 'completed')),
ADD COLUMN IF NOT EXISTS number_of_days integer DEFAULT 1,
ADD COLUMN IF NOT EXISTS target_participants integer;

-- Create program_days table for organizing sessions by day
CREATE TABLE IF NOT EXISTS public.program_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  day_number integer NOT NULL,
  title text NOT NULL,
  description text,
  date date,
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(program_id, day_number)
);

-- Create program_speakers table
CREATE TABLE IF NOT EXISTS public.program_speakers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  name text NOT NULL,
  organization text,
  bio text,
  avatar_url text,
  created_at timestamp with time zone DEFAULT now()
);

-- Create session_speakers junction table
CREATE TABLE IF NOT EXISTS public.session_speakers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  speaker_id uuid NOT NULL REFERENCES public.program_speakers(id) ON DELETE CASCADE,
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(session_id, speaker_id)
);

-- Add new columns to sessions table
ALTER TABLE public.sessions
ADD COLUMN IF NOT EXISTS day_id uuid REFERENCES public.program_days(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS facilitator_organization text,
ADD COLUMN IF NOT EXISTS learning_outcomes jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS reflection_prompt text,
ADD COLUMN IF NOT EXISTS allow_self_attendance boolean DEFAULT true;

-- Create session_reflections table
CREATE TABLE IF NOT EXISTS public.session_reflections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  reflection_text text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(session_id, user_id)
);

-- Create session_attendance table
CREATE TABLE IF NOT EXISTS public.session_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  marked_at timestamp with time zone DEFAULT now(),
  marked_by uuid,
  UNIQUE(session_id, user_id)
);

-- Enable RLS on new tables
ALTER TABLE public.program_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.program_speakers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_speakers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_reflections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_attendance ENABLE ROW LEVEL SECURITY;

-- RLS for program_days
CREATE POLICY "Anyone can view program days" ON public.program_days FOR SELECT USING (true);
CREATE POLICY "Admins can manage program days" ON public.program_days FOR ALL USING (is_admin(auth.uid()));
CREATE POLICY "Organizers can manage program days" ON public.program_days FOR ALL USING (is_program_organizer(auth.uid(), program_id));

-- RLS for program_speakers
CREATE POLICY "Anyone can view program speakers" ON public.program_speakers FOR SELECT USING (true);
CREATE POLICY "Admins can manage program speakers" ON public.program_speakers FOR ALL USING (is_admin(auth.uid()));
CREATE POLICY "Organizers can manage program speakers" ON public.program_speakers FOR ALL USING (is_program_organizer(auth.uid(), program_id));

-- RLS for session_speakers
CREATE POLICY "Anyone can view session speakers" ON public.session_speakers FOR SELECT USING (true);
CREATE POLICY "Admins can manage session speakers" ON public.session_speakers FOR ALL USING (is_admin(auth.uid()));

-- RLS for session_reflections
CREATE POLICY "Users can view their own reflections" ON public.session_reflections FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own reflections" ON public.session_reflections FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own reflections" ON public.session_reflections FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all reflections" ON public.session_reflections FOR SELECT USING (is_admin(auth.uid()));

-- RLS for session_attendance
CREATE POLICY "Users can view their own attendance" ON public.session_attendance FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can mark their own attendance" ON public.session_attendance FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can manage all attendance" ON public.session_attendance FOR ALL USING (is_admin(auth.uid()));

-- Trigger for updating session_reflections updated_at
CREATE TRIGGER update_session_reflections_updated_at
  BEFORE UPDATE ON public.session_reflections
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();