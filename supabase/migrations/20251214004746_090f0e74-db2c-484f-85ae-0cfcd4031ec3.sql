-- Create program_partners table for Donors/Partners
CREATE TABLE public.program_partners (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  program_id UUID NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  logo_url TEXT,
  relation_type TEXT NOT NULL DEFAULT 'partner', -- 'partner', 'donor', 'other'
  custom_relation TEXT, -- Used when relation_type is 'other'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.program_partners ENABLE ROW LEVEL SECURITY;

-- RLS Policies for program_partners
CREATE POLICY "Anyone can view program partners"
  ON public.program_partners FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage program partners"
  ON public.program_partners FOR ALL
  USING (is_admin(auth.uid()));

CREATE POLICY "Organizers can manage program partners"
  ON public.program_partners FOR ALL
  USING (is_program_organizer(auth.uid(), program_id));

-- Add designation and organization columns to profiles if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'designation') THEN
    ALTER TABLE public.profiles ADD COLUMN designation TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'organization') THEN
    ALTER TABLE public.profiles ADD COLUMN organization TEXT;
  END IF;
END $$;

-- Create index for faster queries
CREATE INDEX idx_program_partners_program_id ON public.program_partners(program_id);
CREATE INDEX idx_program_cohorts_program_id ON public.program_cohorts(program_id);