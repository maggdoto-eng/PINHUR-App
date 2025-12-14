-- Add SELECT policy for program_cohorts for admins and organizers
-- This ensures admins and organizers can see all participants in programs they manage

-- First, let's add a policy that allows admins to select all cohorts
CREATE POLICY "Admins can view all cohorts" 
ON public.program_cohorts 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Add policy for organizers to view cohorts of their programs
CREATE POLICY "Organizers can view program cohorts" 
ON public.program_cohorts 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.program_organizers 
    WHERE program_organizers.program_id = program_cohorts.program_id 
    AND program_organizers.user_id = auth.uid()
  )
);