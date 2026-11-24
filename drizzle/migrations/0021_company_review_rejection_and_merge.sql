CREATE FUNCTION public.merge_companies(_source uuid, _target uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.is_active_user() OR NOT public.is_lead() THEN RAISE EXCEPTION 'Nur Projektlead-Admins dürfen Unternehmen zusammenführen'; END IF;
 IF _source IS NULL OR _target IS NULL OR _source = _target THEN RAISE EXCEPTION 'Bitte zwei verschiedene Unternehmen wählen'; END IF;
 PERFORM id FROM public.companies WHERE id IN (_source,_target) ORDER BY id FOR UPDATE;
 IF NOT EXISTS (SELECT 1 FROM public.companies WHERE id=_source AND archived_at IS NULL) OR NOT EXISTS (SELECT 1 FROM public.companies WHERE id=_target AND archived_at IS NULL) THEN RAISE EXCEPTION 'Ein Unternehmen ist nicht mehr verfügbar'; END IF;
 UPDATE public.visits SET company_id=_target WHERE company_id=_source;
 UPDATE public.attendance SET company_id=_target WHERE company_id=_source;
 UPDATE public.events SET organizer_company_id=CASE WHEN organizer_company_id=_source THEN _target ELSE organizer_company_id END,
 organizer_company_ids=ARRAY(SELECT DISTINCT unnest(array_replace(organizer_company_ids,_source,_target))),
 cooperation_company_ids=ARRAY(SELECT DISTINCT unnest(array_replace(cooperation_company_ids,_source,_target)))
 WHERE organizer_company_id=_source OR _source=ANY(organizer_company_ids) OR _source=ANY(cooperation_company_ids);
 UPDATE public.projects SET company_ids=ARRAY(SELECT DISTINCT unnest(array_replace(company_ids,_source,_target))) WHERE _source=ANY(company_ids);
 UPDATE public.companies SET archived_at=now() WHERE id=_source;
END $$;
REVOKE ALL ON FUNCTION public.merge_companies(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.merge_companies(uuid,uuid) TO authenticated;
CREATE FUNCTION public.reject_pending_company(_source uuid, _target uuid DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _company public.companies;
BEGIN
 IF NOT public.is_active_user() OR NOT public.is_lead() THEN RAISE EXCEPTION 'Nur Projektlead-Admins dürfen Unternehmen ablehnen'; END IF;
 PERFORM id FROM public.companies WHERE id IN (_source,_target) ORDER BY id FOR UPDATE;
 SELECT * INTO _company FROM public.companies WHERE id=_source;
 IF _company.id IS NULL OR _company.archived_at IS NOT NULL OR _company.status <> 'ungeprüft' THEN RAISE EXCEPTION 'Nur ungeprüfte Unternehmen können abgelehnt werden'; END IF;
 IF _target IS NOT NULL THEN
  PERFORM public.merge_companies(_source,_target);
  RETURN;
 END IF;
 UPDATE public.projects SET trigger_activity_id=NULL, trigger_activity_type=NULL,
 trigger_activity_text=coalesce(nullif(trigger_activity_text,''),'Unternehmensbesuch bei ' || _company.name || ' (gelöscht)')
 WHERE trigger_activity_type='visit' AND trigger_activity_id IN (SELECT id FROM public.visits WHERE company_id=_source);
 DELETE FROM public.attendance WHERE company_id=_source;
 DELETE FROM public.visits WHERE company_id=_source;
 UPDATE public.events SET organizer_company_id=CASE WHEN organizer_company_id=_source THEN NULL ELSE organizer_company_id END,
 organizer_company_ids=array_remove(organizer_company_ids,_source), cooperation_company_ids=array_remove(cooperation_company_ids,_source)
 WHERE organizer_company_id=_source OR _source=ANY(organizer_company_ids) OR _source=ANY(cooperation_company_ids);
 UPDATE public.projects SET company_ids=array_remove(company_ids,_source) WHERE _source=ANY(company_ids);
 DELETE FROM public.companies WHERE id=_source;
END $$;
REVOKE ALL ON FUNCTION public.reject_pending_company(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.reject_pending_company(uuid,uuid) TO authenticated;