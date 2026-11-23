ALTER TABLE public.newsletter_issues ADD COLUMN deadline date, ADD COLUMN closed_at timestamptz, ADD COLUMN sort_order integer NOT NULL DEFAULT 0;
WITH ranked AS (SELECT id, row_number() OVER (ORDER BY name,id)::integer AS position FROM public.newsletter_issues) UPDATE public.newsletter_issues i SET sort_order=r.position FROM ranked r WHERE r.id=i.id;
CREATE FUNCTION public.newsletter_accepts_contributions(_issue_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT public.is_active_user() AND EXISTS (SELECT 1 FROM public.newsletter_issues i WHERE i.id=_issue_id AND i.archived_at IS NULL AND (public.is_lead() OR (i.closed_at IS NULL AND (i.deadline IS NULL OR i.deadline >= (now() AT TIME ZONE 'Europe/Berlin')::date)))) $$;
REVOKE ALL ON FUNCTION public.newsletter_accepts_contributions(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.newsletter_accepts_contributions(uuid) TO authenticated;
DROP POLICY "active create assigned" ON public.newsletter_items;
DROP POLICY "edit assigned" ON public.newsletter_items;
CREATE POLICY "active create assigned" ON public.newsletter_items FOR INSERT TO authenticated WITH CHECK (public.newsletter_accepts_contributions(issue_id));
CREATE POLICY "edit assigned" ON public.newsletter_items FOR UPDATE TO authenticated USING (public.can_edit(created_by,created_by_org) AND public.newsletter_accepts_contributions(issue_id)) WITH CHECK (public.can_edit(created_by,created_by_org) AND public.newsletter_accepts_contributions(issue_id));
CREATE FUNCTION public.protect_newsletter_deadline() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _issue public.newsletter_issues;
BEGIN
 SELECT * INTO _issue FROM public.newsletter_issues WHERE id=NEW.issue_id FOR SHARE;
 IF auth.uid() IS NOT NULL AND (NOT public.is_active_user() OR _issue.id IS NULL OR _issue.archived_at IS NOT NULL OR (NOT public.is_lead() AND (_issue.closed_at IS NOT NULL OR _issue.deadline < (now() AT TIME ZONE 'Europe/Berlin')::date))) THEN RAISE EXCEPTION 'Die Newsletterausgabe ist abgeschlossen oder die Frist ist abgelaufen'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.protect_newsletter_deadline() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER trg_newsletter_deadline BEFORE INSERT OR UPDATE ON public.newsletter_items FOR EACH ROW EXECUTE FUNCTION public.protect_newsletter_deadline();
CREATE FUNCTION public.create_deadlined_newsletter_issue(_name text, _deadline date) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _id uuid;
BEGIN
 IF NOT public.is_active_user() OR NOT public.is_lead() THEN RAISE EXCEPTION 'Nur Projektlead-Admins dürfen Newsletterausgaben erstellen'; END IF;
 IF _name IS NULL OR length(trim(_name))=0 OR _deadline IS NULL THEN RAISE EXCEPTION 'Bitte Name und Frist angeben'; END IF;
 PERFORM pg_advisory_xact_lock(823719);
 INSERT INTO public.newsletter_issues(name,deadline,sort_order) VALUES(trim(_name),_deadline,(SELECT coalesce(max(sort_order),0)+1 FROM public.newsletter_issues)) RETURNING id INTO _id;
 RETURN _id;
END $$;
CREATE FUNCTION public.close_newsletter_issue(_issue_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.is_active_user() OR NOT public.is_lead() THEN RAISE EXCEPTION 'Nur Projektlead-Admins dürfen Newsletterausgaben abschließen'; END IF;
 PERFORM pg_advisory_xact_lock(823719);
 UPDATE public.newsletter_issues SET closed_at=now() WHERE id=_issue_id AND archived_at IS NULL AND closed_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Die Ausgabe ist nicht mehr offen'; END IF;
END $$;
CREATE FUNCTION public.reorder_newsletter_issue(_issue_id uuid,_direction integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _current public.newsletter_issues; _neighbor public.newsletter_issues;
BEGIN
 IF NOT public.is_active_user() OR NOT public.is_lead() THEN RAISE EXCEPTION 'Nur Projektlead-Admins dürfen Newsletterausgaben anordnen'; END IF;
 IF _direction IS NULL OR _direction NOT IN (-1,1) THEN RAISE EXCEPTION 'Ungültige Richtung'; END IF;
 PERFORM pg_advisory_xact_lock(823719);
 WITH ranked AS (SELECT id,row_number() OVER (ORDER BY sort_order,name,id)::integer AS position FROM public.newsletter_issues WHERE archived_at IS NULL) UPDATE public.newsletter_issues i SET sort_order=r.position FROM ranked r WHERE i.id=r.id;
 SELECT * INTO _current FROM public.newsletter_issues WHERE id=_issue_id AND archived_at IS NULL;
 IF _current.id IS NULL THEN RAISE EXCEPTION 'Ausgabe nicht gefunden'; END IF;
 SELECT * INTO _neighbor FROM public.newsletter_issues WHERE archived_at IS NULL AND (closed_at IS NULL)=(_current.closed_at IS NULL) AND CASE WHEN _direction=-1 THEN sort_order<_current.sort_order ELSE sort_order>_current.sort_order END ORDER BY CASE WHEN _direction=-1 THEN -sort_order ELSE sort_order END LIMIT 1;
 IF _neighbor.id IS NOT NULL THEN
 UPDATE public.newsletter_issues SET sort_order=CASE WHEN id=_current.id THEN _neighbor.sort_order ELSE _current.sort_order END WHERE id IN (_current.id,_neighbor.id);
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.create_deadlined_newsletter_issue(text,date),public.close_newsletter_issue(uuid),public.reorder_newsletter_issue(uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_deadlined_newsletter_issue(text,date),public.close_newsletter_issue(uuid),public.reorder_newsletter_issue(uuid,integer) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.create_named_newsletter_issue(text) FROM authenticated;
COMMENT ON FUNCTION public.create_named_newsletter_issue(text) IS 'DEPRECATED: replaced by create_deadlined_newsletter_issue(text,date)';