-- Add new fields to programs table for branding and theming
ALTER TABLE public.programs
ADD COLUMN IF NOT EXISTS logo_url text,
ADD COLUMN IF NOT EXISTS primary_color text DEFAULT '#10b981',
ADD COLUMN IF NOT EXISTS secondary_color text DEFAULT '#059669',
ADD COLUMN IF NOT EXISTS theme_text text;

-- Create storage bucket for program assets (logos, speaker images, session resources)
INSERT INTO storage.buckets (id, name, public)
VALUES ('program-assets', 'program-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for program-assets bucket
CREATE POLICY "Anyone can view program assets"
ON storage.objects FOR SELECT
USING (bucket_id = 'program-assets');

CREATE POLICY "Admins can upload program assets"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'program-assets' AND public.is_admin(auth.uid()));

CREATE POLICY "Organizers can upload program assets"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'program-assets' AND EXISTS (
  SELECT 1 FROM public.program_organizers po
  WHERE po.user_id = auth.uid()
));

CREATE POLICY "Admins can update program assets"
ON storage.objects FOR UPDATE
USING (bucket_id = 'program-assets' AND public.is_admin(auth.uid()));

CREATE POLICY "Organizers can update program assets"
ON storage.objects FOR UPDATE
USING (bucket_id = 'program-assets' AND EXISTS (
  SELECT 1 FROM public.program_organizers po
  WHERE po.user_id = auth.uid()
));

CREATE POLICY "Admins can delete program assets"
ON storage.objects FOR DELETE
USING (bucket_id = 'program-assets' AND public.is_admin(auth.uid()));

CREATE POLICY "Organizers can delete program assets"
ON storage.objects FOR DELETE
USING (bucket_id = 'program-assets' AND EXISTS (
  SELECT 1 FROM public.program_organizers po
  WHERE po.user_id = auth.uid()
));