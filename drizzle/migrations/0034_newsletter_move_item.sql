CREATE OR REPLACE FUNCTION public.protect_newsletter_assignment() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $function$
BEGIN
 IF TG_OP = 'UPDATE' AND NEW.issue_id IS DISTINCT FROM OLD.issue_id AND NOT (current_user NOT IN ('authenticated','anon') AND auth.uid() IS NULL) AND NOT (current_setting('app.newsletter_move',true) = 'on' AND public.is_newsletter_admin()) AND NOT (current_setting('app.newsletter_item_move',true) = 'on') THEN RAISE EXCEPTION 'Die Ausgabe eines Beitrags kann nicht geändert werden'; END IF;
 RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.move_newsletter_item(_item_id uuid, _target_issue_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _item public.newsletter_items; _target public.newsletter_issues; _count integer; _admin boolean;
BEGIN
 IF NOT public.is_active_user() THEN RAISE EXCEPTION 'Keine Berechtigung'; END IF;
 _admin := public.is_newsletter_admin();
 SELECT * INTO _item FROM public.newsletter_items WHERE id = _item_id AND archived_at IS NULL FOR UPDATE;
 IF _item.id IS NULL THEN RAISE EXCEPTION 'Beitrag nicht gefunden'; END IF;
 IF NOT _admin AND (NOT public.can_edit(_item.created_by, _item.created_by_org) OR _item.status = 'Angelegt' OR NOT public.newsletter_accepts_contributions(_item.issue_id)) THEN RAISE EXCEPTION 'Sie dürfen diesen Beitrag nicht verschieben'; END IF;
 IF _item.issue_id = _target_issue_id THEN RAISE EXCEPTION 'Der Beitrag ist bereits in dieser Ausgabe'; END IF;
 SELECT * INTO _target FROM public.newsletter_issues WHERE id = _target_issue_id FOR UPDATE;
 IF _target.id IS NULL OR _target.archived_at IS NOT NULL OR _target.closed_at IS NOT NULL OR NOT public.newsletter_accepts_contributions(_target_issue_id) THEN RAISE EXCEPTION 'Die Zielausgabe ist abgeschlossen oder die Frist ist abgelaufen'; END IF;
 SELECT count(*) INTO _count FROM public.newsletter_items WHERE issue_id = _target_issue_id AND archived_at IS NULL;
 IF _count >= _target.article_limit THEN RAISE EXCEPTION 'Das Artikellimit der Zielausgabe ist erreicht. Bitte wenden Sie sich an die Newsletterverantwortlichen.'; END IF;
 PERFORM set_config('app.newsletter_item_move', 'on', true);
 UPDATE public.newsletter_items SET issue_id = _target_issue_id WHERE id = _item_id;
 PERFORM set_config('app.newsletter_item_move', 'off', true);
END $$;

REVOKE EXECUTE ON FUNCTION public.move_newsletter_item(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.move_newsletter_item(uuid, uuid) TO authenticated;