-- Create table to store organizer module permissions
CREATE TABLE public.organizer_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  module text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id, module)
);

-- Enable RLS
ALTER TABLE public.organizer_permissions ENABLE ROW LEVEL SECURITY;

-- Admins can manage all permissions
CREATE POLICY "Admins can manage organizer permissions"
ON public.organizer_permissions
FOR ALL
USING (is_admin(auth.uid()));

-- Organizers can view their own permissions
CREATE POLICY "Organizers can view their permissions"
ON public.organizer_permissions
FOR SELECT
USING (auth.uid() = user_id);