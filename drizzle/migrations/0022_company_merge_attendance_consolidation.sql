CREATE OR REPLACE FUNCTION public.merge_companies(_source uuid, _target uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _attendance record; _keep uuid;
BEGIN
 IF NOT public.is_active_user() OR NOT public.is_lead() THEN RAISE EXCEPTION 'Nur Projektlead-Admins dürfen Unternehmen zusammenführen'; END IF;
 IF _source IS NULL OR _target IS NULL OR _source = _target THEN RAISE EXCEPTION 'Bitte zwei verschiedene Unternehmen wählen'; END IF;
 PERFORM id FROM public.companies WHERE id IN (_source,_target) ORDER BY id FOR UPDATE;
 IF NOT EXISTS (SELECT 1 FROM public.companies WHERE id=_source AND archived_at IS NULL) OR NOT EXISTS (SELECT 1 FROM public.companies WHERE id=_target AND archived_at IS NULL) THEN RAISE EXCEPTION 'Ein Unternehmen ist nicht mehr verfügbar'; END IF;
 UPDATE public.visits SET company_id=_target WHERE company_id=_source;
 PERFORM id FROM public.attendance WHERE company_id IN (_source,_target) ORDER BY id FOR UPDATE;
 FOR _attendance IN SELECT event_id,sum(registered) AS registered,sum(attended) AS attended FROM public.attendance WHERE company_id IN (_source,_target) AND archived_at IS NULL GROUP BY event_id HAVING count(*)>1 LOOP
  SELECT id INTO _keep FROM public.attendance WHERE event_id=_attendance.event_id AND company_id IN (_source,_target) AND archived_at IS NULL ORDER BY (company_id=_target) DESC,created_at,id LIMIT 1;
  UPDATE public.attendance SET company_id=_target,registered=_attendance.registered,attended=_attendance.attended WHERE id=_keep;
  DELETE FROM public.attendance WHERE event_id=_attendance.event_id AND company_id IN (_source,_target) AND archived_at IS NULL AND id<>_keep;
 END LOOP;
 UPDATE public.attendance SET company_id=_target WHERE company_id=_source;
 UPDATE public.events SET organizer_company_id=CASE WHEN organizer_company_id=_source THEN _target ELSE organizer_company_id END,
 organizer_company_ids=ARRAY(SELECT DISTINCT unnest(array_replace(organizer_company_ids,_source,_target))),
 cooperation_company_ids=ARRAY(SELECT DISTINCT unnest(array_replace(cooperation_company_ids,_source,_target)))
 WHERE organizer_company_id=_source OR _source=ANY(organizer_company_ids) OR _source=ANY(cooperation_company_ids);
 UPDATE public.projects SET company_ids=ARRAY(SELECT DISTINCT unnest(array_replace(company_ids,_source,_target))) WHERE _source=ANY(company_ids);
 UPDATE public.companies SET archived_at=now() WHERE id=_source;
END $$;