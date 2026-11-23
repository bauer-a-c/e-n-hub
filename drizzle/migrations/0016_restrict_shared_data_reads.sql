ALTER POLICY "read" ON public.option_lists TO authenticated USING (public.is_active_user());
ALTER POLICY "org read" ON public.organizations TO authenticated USING (public.is_active_user());
ALTER POLICY "read" ON public.app_settings TO authenticated USING (public.is_active_user());
CREATE POLICY "public branding read" ON public.app_settings FOR SELECT TO anon, authenticated USING (key = 'branding');