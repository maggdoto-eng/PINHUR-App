-- Enable REPLICA IDENTITY FULL for real-time updates on surveys table
ALTER TABLE public.surveys REPLICA IDENTITY FULL;

-- Add the table to the supabase_realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.surveys;