-- Add pushed_at column to track when survey was pushed
ALTER TABLE public.surveys ADD COLUMN pushed_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;