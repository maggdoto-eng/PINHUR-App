-- Create storage bucket for report images
INSERT INTO storage.buckets (id, name, public)
VALUES ('report-images', 'report-images', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload images
CREATE POLICY "Authenticated users can upload report images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'report-images');

-- Allow public read access
CREATE POLICY "Anyone can view report images"
ON storage.objects FOR SELECT
USING (bucket_id = 'report-images');

-- Allow users to update their uploaded images
CREATE POLICY "Users can update their report images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'report-images');

-- Allow users to delete their uploaded images
CREATE POLICY "Users can delete their report images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'report-images');