DROP POLICY IF EXISTS "Anyone can view site settings" ON public.site_settings;
CREATE POLICY "Anyone can view site settings" ON public.site_settings
  FOR SELECT TO anon, authenticated USING (id = 1);

DROP POLICY IF EXISTS "Public read site assets" ON storage.objects;
CREATE POLICY "Read current site logo" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (
    bucket_id = 'site-assets'
    AND EXISTS (SELECT 1 FROM public.site_settings s WHERE s.id = 1 AND s.logo_path = storage.objects.name)
  );
CREATE POLICY "Admins read site assets" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'site-assets' AND public.has_role(auth.uid(), 'admin'));