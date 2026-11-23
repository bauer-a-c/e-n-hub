CREATE TABLE public.newsletter_issues (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 period_from date NOT NULL,
 period_to date NOT NULL,
 snapshot jsonb NOT NULL DEFAULT '[]'::jsonb,
 created_by uuid, created_by_initials text, created_by_org uuid,
 created_at timestamptz DEFAULT now(), updated_by uuid, updated_by_initials text, updated_at timestamptz, archived_at timestamptz,
 CONSTRAINT newsletter_issue_period CHECK (period_to >= period_from)
);
GRANT SELECT ON public.newsletter_issues TO authenticated;
GRANT ALL ON public.newsletter_issues TO service_role;
ALTER TABLE public.newsletter_issues ENABLE ROW LEVEL SECURITY;
CREATE POLICY "active read" ON public.newsletter_issues FOR SELECT TO authenticated USING (public.is_active_user());
CREATE TABLE public.newsletter_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 issue_id uuid REFERENCES public.newsletter_issues(id),
 status text NOT NULL DEFAULT 'In Bearbeitung (TRAFO)',
 comments text NOT NULL DEFAULT '',
 category text NOT NULL,
 title text NOT NULL CHECK (length(trim(title)) > 0),
 start_date date, end_date date, start_time time, end_time time,
 location text NOT NULL DEFAULT '', additional_info text NOT NULL DEFAULT '', teaser_text text NOT NULL DEFAULT '', target_url text NOT NULL DEFAULT '',
 graphic_status text NOT NULL DEFAULT 'NEIN', graphic_path_or_note text NOT NULL DEFAULT '',
 created_by uuid, created_by_initials text, created_by_org uuid,
 created_at timestamptz DEFAULT now(), updated_by uuid, updated_by_initials text, updated_at timestamptz, archived_at timestamptz,
 CONSTRAINT newsletter_dates CHECK (end_date IS NULL OR (start_date IS NOT NULL AND end_date >= start_date)),
 CONSTRAINT newsletter_category CHECK (category IN ('Information','Netzwerk','Wissensaufbau')),
 CONSTRAINT newsletter_graphic CHECK (graphic_status IN ('JA','NEIN','BEANTRAGT')),
 CONSTRAINT newsletter_status CHECK (status IN ('In Bearbeitung (TRAFO)','Daten fehlen – siehe Kommentarfeld (TRAFO)','Daten vollständig (TRAFO)','An Kommunikation übergeben','In Bearbeitung (Kommunikation)','In Newsletter eingefügt'))
);
GRANT SELECT, INSERT, UPDATE ON public.newsletter_items TO authenticated;
GRANT ALL ON public.newsletter_items TO service_role;
ALTER TABLE public.newsletter_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "active read" ON public.newsletter_items FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY "active create" ON public.newsletter_items FOR INSERT TO authenticated WITH CHECK (public.is_active_user() AND issue_id IS NULL);
CREATE POLICY "edit own open" ON public.newsletter_items FOR UPDATE TO authenticated USING (issue_id IS NULL AND public.can_edit(created_by,created_by_org)) WITH CHECK (issue_id IS NULL AND public.can_edit(created_by,created_by_org));
CREATE INDEX newsletter_items_issue_idx ON public.newsletter_items(issue_id);
CREATE TRIGGER trg_audit BEFORE INSERT OR UPDATE ON public.newsletter_items FOR EACH ROW EXECUTE FUNCTION public.set_audit();
CREATE TRIGGER trg_log AFTER INSERT OR UPDATE ON public.newsletter_items FOR EACH ROW EXECUTE FUNCTION public.log_change();
CREATE TRIGGER trg_audit BEFORE INSERT OR UPDATE ON public.newsletter_issues FOR EACH ROW EXECUTE FUNCTION public.set_audit();
CREATE TRIGGER trg_log AFTER INSERT ON public.newsletter_issues FOR EACH ROW EXECUTE FUNCTION public.log_change();
CREATE FUNCTION public.protect_newsletter_assignment() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF TG_OP = 'INSERT' AND NEW.issue_id IS NOT NULL THEN RAISE EXCEPTION 'Beiträge müssen zuerst offen erfasst werden'; END IF;
 IF TG_OP = 'UPDATE' AND (OLD.issue_id IS NOT NULL OR NEW.issue_id IS DISTINCT FROM OLD.issue_id) AND NOT (public.is_active_user() AND public.is_lead() AND current_setting('app.newsletter_issue',true) = 'on') THEN RAISE EXCEPTION 'Zugeordnete Beiträge sind geschützt'; END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER trg_newsletter_protect BEFORE INSERT OR UPDATE ON public.newsletter_items FOR EACH ROW EXECUTE FUNCTION public.protect_newsletter_assignment();
CREATE FUNCTION public.create_newsletter_issue(_item_ids uuid[], _from date, _to date) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid; _count integer; _snapshot jsonb;
BEGIN
 IF NOT public.is_active_user() OR NOT public.is_lead() THEN RAISE EXCEPTION 'Nur Projektlead-Admins dürfen Newsletterausgaben erstellen'; END IF;
 IF _from IS NULL OR _to IS NULL OR _to < _from THEN RAISE EXCEPTION 'Bitte einen gültigen Zeitraum angeben'; END IF;
 IF cardinality(_item_ids) IS NULL OR cardinality(_item_ids) = 0 OR cardinality(_item_ids) <> (SELECT count(DISTINCT x) FROM unnest(_item_ids) x) THEN RAISE EXCEPTION 'Bitte offene Beiträge auswählen'; END IF;
 PERFORM id FROM public.newsletter_items WHERE id = ANY(_item_ids) AND issue_id IS NULL AND archived_at IS NULL ORDER BY id FOR UPDATE;
 SELECT count(*), jsonb_agg(to_jsonb(n) || jsonb_build_object('responsible_person',coalesce(p.full_name,n.created_by_initials,''),'created_by_initials',coalesce(p.initials,n.created_by_initials)) ORDER BY coalesce(n.end_date,n.start_date) DESC NULLS LAST,n.created_at DESC,n.id)
 INTO _count,_snapshot FROM public.newsletter_items n LEFT JOIN public.profiles p ON p.id=n.created_by WHERE n.id = ANY(_item_ids) AND n.issue_id IS NULL AND n.archived_at IS NULL;
 IF _count <> cardinality(_item_ids) THEN RAISE EXCEPTION 'Mindestens ein Beitrag ist bereits einer Ausgabe zugeordnet. Bitte Auswahl aktualisieren.'; END IF;
 INSERT INTO public.newsletter_issues(period_from,period_to,snapshot) VALUES (_from,_to,_snapshot) RETURNING id INTO _id;
 PERFORM set_config('app.newsletter_issue','on',true);
 UPDATE public.newsletter_items SET issue_id=_id WHERE id=ANY(_item_ids);
 PERFORM set_config('app.newsletter_issue','off',true);
 RETURN _id;
END;
$$;
REVOKE ALL ON FUNCTION public.create_newsletter_issue(uuid[],date,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_newsletter_issue(uuid[],date,date) TO authenticated;
