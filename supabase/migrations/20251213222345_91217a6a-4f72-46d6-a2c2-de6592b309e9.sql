-- Add session survey support columns to existing surveys table
ALTER TABLE public.surveys 
ADD COLUMN IF NOT EXISTS session_id uuid REFERENCES public.sessions(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS survey_type text CHECK (survey_type IN ('pre', 'post')),
ADD COLUMN IF NOT EXISTS is_push_enabled boolean DEFAULT false;

-- Create index for faster session lookups
CREATE INDEX IF NOT EXISTS idx_surveys_session_id ON public.surveys(session_id);

-- Update RLS policies to allow organizers to manage session surveys via program
CREATE POLICY "Organizers can manage session surveys via session program"
ON public.surveys
FOR ALL
USING (
  session_id IS NOT NULL AND 
  EXISTS (
    SELECT 1 FROM public.sessions s 
    WHERE s.id = surveys.session_id 
    AND is_program_organizer(auth.uid(), s.program_id)
  )
);

-- Also allow organizers to manage survey questions for their program surveys
CREATE POLICY "Organizers can manage survey questions"
ON public.survey_questions
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.surveys sv
    JOIN public.sessions s ON s.id = sv.session_id
    WHERE sv.id = survey_questions.survey_id
    AND is_program_organizer(auth.uid(), s.program_id)
  )
);