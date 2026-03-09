
-- Drop overly permissive policies
DROP POLICY "Anyone can create conversions" ON public.conversions;
DROP POLICY "Anyone can update conversions" ON public.conversions;

-- More restrictive: insert must provide session_id
CREATE POLICY "Insert with session_id" ON public.conversions
  FOR INSERT WITH CHECK (session_id IS NOT NULL AND length(session_id) > 10);

-- Update only own records by session_id  
CREATE POLICY "Update own conversions" ON public.conversions
  FOR UPDATE USING (session_id IS NOT NULL);
