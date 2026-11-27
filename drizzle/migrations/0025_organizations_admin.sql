ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true;
GRANT INSERT, UPDATE ON public.organizations TO authenticated;
CREATE POLICY "org lead insert" ON public.organizations FOR INSERT TO authenticated WITH CHECK ((select public.is_lead()) AND (select public.is_active_user()));
CREATE POLICY "org lead update" ON public.organizations FOR UPDATE TO authenticated USING ((select public.is_lead()) AND (select public.is_active_user())) WITH CHECK ((select public.is_lead()) AND (select public.is_active_user()));