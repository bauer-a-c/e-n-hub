ALTER TABLE public.newsletter_issues ADD COLUMN name text NOT NULL DEFAULT '';
UPDATE public.newsletter_issues SET name = 'Newsletterausgabe ' || to_char(period_from,'DD.MM.YYYY') || CASE WHEN period_to <> period_from THEN '–' || to_char(period_to,'DD.MM.YYYY') ELSE '' END;
ALTER TABLE public.newsletter_issues ALTER COLUMN period_from SET DEFAULT CURRENT_DATE, ALTER COLUMN period_to SET DEFAULT CURRENT_DATE;
COMMENT ON COLUMN public.newsletter_issues.period_from IS 'DEPRECATED: replaced by free issue name';
COMMENT ON COLUMN public.newsletter_issues.period_to IS 'DEPRECATED: replaced by free issue name';
COMMENT ON COLUMN public.newsletter_issues.snapshot IS 'DEPRECATED: exports now read current issue contributions';
COMMENT ON COLUMN public.newsletter_items.status IS 'DEPRECATED: no editable status; export always uses Daten vollständig';
CREATE OR REPLACE FUNCTION public.protect_newsletter_assignment() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF TG_OP = 'UPDATE' AND NEW.issue_id IS DISTINCT FROM OLD.issue_id AND NOT (current_user NOT IN ('authenticated','anon') AND auth.uid() IS NULL) THEN RAISE EXCEPTION 'Die Ausgabe eines Beitrags kann nicht geändert werden'; END IF;
 RETURN NEW;
END;
$$;
WITH legacy AS (
 INSERT INTO public.newsletter_issues(name) SELECT 'Bisherige Beiträge' WHERE EXISTS (SELECT 1 FROM public.newsletter_items WHERE issue_id IS NULL) RETURNING id
) UPDATE public.newsletter_items SET issue_id = (SELECT id FROM legacy) WHERE issue_id IS NULL AND EXISTS (SELECT 1 FROM legacy);
ALTER TABLE public.newsletter_issues ADD CONSTRAINT newsletter_issue_name CHECK (length(trim(name)) > 0);
DROP POLICY "active create" ON public.newsletter_items;
DROP POLICY "edit own open" ON public.newsletter_items;
CREATE POLICY "active create assigned" ON public.newsletter_items FOR INSERT TO authenticated WITH CHECK (public.is_active_user() AND EXISTS (SELECT 1 FROM public.newsletter_issues i WHERE i.id=issue_id AND i.archived_at IS NULL));
CREATE POLICY "edit assigned" ON public.newsletter_items FOR UPDATE TO authenticated USING (public.can_edit(created_by,created_by_org)) WITH CHECK (public.can_edit(created_by,created_by_org) AND EXISTS (SELECT 1 FROM public.newsletter_issues i WHERE i.id=issue_id AND i.archived_at IS NULL));
ALTER TABLE public.newsletter_items ADD CONSTRAINT newsletter_required_fields CHECK (issue_id IS NOT NULL AND start_date IS NOT NULL AND end_date IS NOT NULL AND length(trim(target_url)) > 0 AND target_url ~* '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$' AND (graphic_status <> 'JA' OR graphic_path_or_note ~* '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$')) NOT VALID;
CREATE FUNCTION public.create_named_newsletter_issue(_name text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid;
BEGIN
 IF NOT public.is_active_user() OR NOT public.is_lead() THEN RAISE EXCEPTION 'Nur Projektlead-Admins dürfen Newsletterausgaben erstellen'; END IF;
 IF _name IS NULL OR length(trim(_name)) = 0 THEN RAISE EXCEPTION 'Bitte einen Namen angeben'; END IF;
 INSERT INTO public.newsletter_issues(name) VALUES(trim(_name)) RETURNING id INTO _id;
 RETURN _id;
END;
$$;
REVOKE ALL ON FUNCTION public.create_named_newsletter_issue(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_named_newsletter_issue(text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.create_newsletter_issue(uuid[],date,date) FROM authenticated;
COMMENT ON FUNCTION public.create_newsletter_issue(uuid[],date,date) IS 'DEPRECATED: replaced by create_named_newsletter_issue(text)';