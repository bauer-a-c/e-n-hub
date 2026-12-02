CREATE OR REPLACE FUNCTION public.is_newsletter_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT public.is_active_user() AND (public.is_lead() OR public.has_role(auth.uid(),'newsletter_admin')) $$;
REVOKE ALL ON FUNCTION public.is_newsletter_admin() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.is_newsletter_admin() TO authenticated, service_role;

ALTER TABLE public.newsletter_items DROP CONSTRAINT IF EXISTS newsletter_status;
SELECT set_config('app.sync_initials','on',true);
UPDATE public.newsletter_items SET status = CASE WHEN status IN ('Daten vollständig (TRAFO)') THEN 'Daten vollständig' WHEN status IN ('An Kommunikation übergeben','In Bearbeitung (Kommunikation)','In Newsletter eingefügt') THEN 'Angelegt' ELSE 'In Bearbeitung' END WHERE status NOT IN ('In Bearbeitung','Daten vollständig','Angelegt');
SELECT set_config('app.sync_initials','off',true);
UPDATE public.newsletter_items SET status='Angelegt' WHERE status<>'Angelegt' AND issue_id IN (SELECT id FROM public.newsletter_issues WHERE closed_at IS NOT NULL) AND false;
ALTER TABLE public.newsletter_items ALTER COLUMN status SET DEFAULT 'In Bearbeitung';
ALTER TABLE public.newsletter_items ADD CONSTRAINT newsletter_status CHECK (status IN ('In Bearbeitung','Daten vollständig','Angelegt'));

CREATE OR REPLACE FUNCTION public.protect_newsletter_status() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.status NOT IN ('In Bearbeitung','Daten vollständig','Angelegt') THEN
  IF TG_OP='UPDATE' AND OLD.status='Angelegt' THEN NEW.status := OLD.status;
  ELSIF NEW.status='Daten vollständig (TRAFO)' THEN NEW.status := 'Daten vollständig';
  ELSE NEW.status := 'In Bearbeitung'; END IF;
 END IF;
 IF auth.uid() IS NOT NULL AND NOT public.is_newsletter_admin() THEN
  IF TG_OP='INSERT' AND NEW.status='Angelegt' THEN RAISE EXCEPTION 'Nur Newsletter-Admins dürfen Beiträge auf „Angelegt“ setzen'; END IF;
  IF TG_OP='UPDATE' AND (OLD.status='Angelegt' OR NEW.status='Angelegt') THEN RAISE EXCEPTION 'Angelegte Beiträge können nur Newsletter-Admins bearbeiten'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.protect_newsletter_status() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER trg_newsletter_status BEFORE INSERT OR UPDATE ON public.newsletter_items FOR EACH ROW EXECUTE FUNCTION public.protect_newsletter_status();

CREATE OR REPLACE FUNCTION public.protect_newsletter_assignment() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $function$
BEGIN
 IF TG_OP = 'UPDATE' AND NEW.issue_id IS DISTINCT FROM OLD.issue_id AND NOT (current_user NOT IN ('authenticated','anon') AND auth.uid() IS NULL) AND NOT (current_setting('app.newsletter_move',true) = 'on' AND public.is_newsletter_admin()) THEN RAISE EXCEPTION 'Die Ausgabe eines Beitrags kann nicht geändert werden'; END IF;
 RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.newsletter_accepts_contributions(_issue_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT public.is_active_user() AND EXISTS (SELECT 1 FROM public.newsletter_issues i WHERE i.id=_issue_id AND i.archived_at IS NULL AND (public.is_newsletter_admin() OR (i.closed_at IS NULL AND (i.deadline IS NULL OR i.deadline >= (now() AT TIME ZONE 'Europe/Berlin')::date)))) $$;

CREATE OR REPLACE FUNCTION public.protect_newsletter_deadline() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _issue public.newsletter_issues;
BEGIN
 SELECT * INTO _issue FROM public.newsletter_issues WHERE id=NEW.issue_id FOR SHARE;
 IF auth.uid() IS NOT NULL AND (NOT public.is_active_user() OR _issue.id IS NULL OR _issue.archived_at IS NOT NULL OR (NOT public.is_newsletter_admin() AND (_issue.closed_at IS NOT NULL OR _issue.deadline < (now() AT TIME ZONE 'Europe/Berlin')::date))) THEN RAISE EXCEPTION 'Die Newsletterausgabe ist abgeschlossen oder die Frist ist abgelaufen'; END IF;
 RETURN NEW;
END $$;

DROP POLICY "edit assigned" ON public.newsletter_items;
CREATE POLICY "edit assigned" ON public.newsletter_items FOR UPDATE TO authenticated USING ((public.can_edit(created_by,created_by_org) OR public.is_newsletter_admin()) AND public.newsletter_accepts_contributions(issue_id)) WITH CHECK ((public.can_edit(created_by,created_by_org) OR public.is_newsletter_admin()) AND public.newsletter_accepts_contributions(issue_id));

CREATE OR REPLACE FUNCTION public.create_deadlined_newsletter_issue(_name text, _deadline date) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _id uuid;
BEGIN
 IF NOT public.is_newsletter_admin() THEN RAISE EXCEPTION 'Nur Newsletter-Admins dürfen Newsletterausgaben erstellen'; END IF;
 IF _name IS NULL OR length(trim(_name))=0 OR _deadline IS NULL THEN RAISE EXCEPTION 'Bitte Name und Frist angeben'; END IF;
 PERFORM pg_advisory_xact_lock(823719);
 INSERT INTO public.newsletter_issues(name,deadline,sort_order) VALUES(trim(_name),_deadline,(SELECT coalesce(max(sort_order),0)+1 FROM public.newsletter_issues)) RETURNING id INTO _id;
 RETURN _id;
END $$;

CREATE OR REPLACE FUNCTION public.update_newsletter_issue(_issue_id uuid, _name text, _deadline date) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.is_newsletter_admin() THEN RAISE EXCEPTION 'Nur Newsletter-Admins dürfen Newsletterausgaben bearbeiten'; END IF;
 IF _name IS NULL OR length(trim(_name)) = 0 OR _deadline IS NULL THEN RAISE EXCEPTION 'Bitte Name und Frist angeben'; END IF;
 UPDATE public.newsletter_issues SET name = trim(_name), deadline = _deadline WHERE id = _issue_id AND archived_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Ausgabe nicht gefunden'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.reorder_newsletter_issue(_issue_id uuid,_direction integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _current public.newsletter_issues; _neighbor public.newsletter_issues;
BEGIN
 IF NOT public.is_newsletter_admin() THEN RAISE EXCEPTION 'Nur Newsletter-Admins dürfen Newsletterausgaben anordnen'; END IF;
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

CREATE OR REPLACE FUNCTION public.close_newsletter_issue_moving(_issue_id uuid, _move_item_ids uuid[], _target_issue_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.is_newsletter_admin() THEN RAISE EXCEPTION 'Nur Newsletter-Admins dürfen Newsletterausgaben abschließen'; END IF;
 PERFORM pg_advisory_xact_lock(823719);
 PERFORM 1 FROM public.newsletter_issues WHERE id=_issue_id AND archived_at IS NULL AND closed_at IS NULL FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Die Ausgabe ist nicht mehr offen'; END IF;
 IF coalesce(cardinality(_move_item_ids),0) > 0 THEN
  IF _target_issue_id IS NULL OR _target_issue_id=_issue_id OR NOT EXISTS (SELECT 1 FROM public.newsletter_issues WHERE id=_target_issue_id AND archived_at IS NULL AND closed_at IS NULL) THEN RAISE EXCEPTION 'Bitte eine offene Zielausgabe wählen'; END IF;
  PERFORM set_config('app.newsletter_move','on',true);
  UPDATE public.newsletter_items SET issue_id=_target_issue_id WHERE id=ANY(_move_item_ids) AND issue_id=_issue_id AND archived_at IS NULL;
  PERFORM set_config('app.newsletter_move','off',true);
 END IF;
 UPDATE public.newsletter_items SET status='Angelegt' WHERE issue_id=_issue_id AND status<>'Angelegt';
 UPDATE public.newsletter_issues SET closed_at=now() WHERE id=_issue_id;
END $$;

CREATE OR REPLACE FUNCTION public.close_newsletter_issue(_issue_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM public.close_newsletter_issue_moving(_issue_id, '{}'::uuid[], NULL);
END $$;

REVOKE ALL ON FUNCTION public.close_newsletter_issue_moving(uuid,uuid[],uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.close_newsletter_issue_moving(uuid,uuid[],uuid) TO authenticated;