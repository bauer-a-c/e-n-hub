CREATE FUNCTION public.update_newsletter_issue(_issue_id uuid, _name text, _deadline date) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.is_active_user() OR NOT public.is_lead() THEN RAISE EXCEPTION 'Nur Projektlead-Admins dürfen Newsletterausgaben bearbeiten'; END IF;
 IF _name IS NULL OR length(trim(_name)) = 0 OR _deadline IS NULL THEN RAISE EXCEPTION 'Bitte Name und Frist angeben'; END IF;
 UPDATE public.newsletter_issues SET name = trim(_name), deadline = _deadline WHERE id = _issue_id AND archived_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Ausgabe nicht gefunden'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.update_newsletter_issue(uuid,text,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.update_newsletter_issue(uuid,text,date) TO authenticated;