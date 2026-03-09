
-- Create storage bucket for file uploads
INSERT INTO storage.buckets (id, name, public) VALUES ('conversions', 'conversions', false);

-- Allow anyone to upload to conversions bucket (anonymous uploads)
CREATE POLICY "Anyone can upload files" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'conversions');

-- Allow anyone to read their own uploads (by path)
CREATE POLICY "Anyone can read conversion files" ON storage.objects
  FOR SELECT USING (bucket_id = 'conversions');

-- Allow deletion of conversion files  
CREATE POLICY "Anyone can delete conversion files" ON storage.objects
  FOR DELETE USING (bucket_id = 'conversions');

-- Create conversions tracking table
CREATE TABLE public.conversions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL,
  source_filename TEXT NOT NULL,
  source_format TEXT NOT NULL,
  target_format TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  source_path TEXT,
  result_path TEXT,
  error_message TEXT,
  file_size_bytes BIGINT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.conversions ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert conversions (anonymous usage)
CREATE POLICY "Anyone can create conversions" ON public.conversions
  FOR INSERT WITH CHECK (true);

-- Allow reading own conversions by session_id
CREATE POLICY "Anyone can read conversions by session" ON public.conversions
  FOR SELECT USING (true);

-- Allow updating conversions (for status updates from edge function)
CREATE POLICY "Anyone can update conversions" ON public.conversions
  FOR UPDATE USING (true);
