-- Create storage bucket for partner ID documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  false, -- Private bucket
  10485760, -- 10MB limit
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for partner ID documents
-- Allow authenticated users to upload their own documents
CREATE POLICY "Users can upload their own documents"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'documents' AND
  (storage.foldername(name))[1] = 'partner-ids' AND
  (storage.filename(name))::text LIKE (auth.uid()::text || '-%')
);

-- Allow authenticated users to view their own documents
CREATE POLICY "Users can view their own documents"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'documents' AND
  (storage.foldername(name))[1] = 'partner-ids' AND
  split_part((storage.filename(name))::text, '-', 1)::text = (auth.uid())::text
);

-- Allow super admins to view all documents
CREATE POLICY "Super admins can view all documents"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'documents' AND
  EXISTS (
    SELECT 1 FROM users
    WHERE users.uid = (auth.uid())::text
    AND users.role = 'super_admin'
  )
);

-- Allow system to delete documents
CREATE POLICY "System can delete documents"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'documents' AND
  EXISTS (
    SELECT 1 FROM users
    WHERE users.uid = (auth.uid())::text
    AND users.role = 'super_admin'
  )
);
