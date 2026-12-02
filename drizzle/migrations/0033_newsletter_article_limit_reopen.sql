ALTER TABLE public.newsletter_issues ADD COLUMN article_limit integer NOT NULL DEFAULT 9 CHECK (article_limit >= 1);

CREATE OR REPLACE FUNCTION public.create_limited_newsletter_issue(_name text, _deadline date, _limit integer)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _id uuid;
BEGIN
 IF _limit IS NULL OR _limit < 1 THEN RAISE EXCEPTION 'Das Artikellimit muss mindestens 1 sein'; END IF;
 _id := public.create_deadlined_newsletter_issue(_name, _deadline);
 UPDATE public.newsletter_issues SET article_limit = _limit WHERE id = _id;
 RETURN _id;
END $$;

CREATE OR REPLACE FUNCTION public.set_newsletter_issue_limit(_issue_id uuid, _limit integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
 IF NOT public.is_newsletter_admin() THEN RAISE EXCEPTION 'Nur Newsletter-Admins dürfen das Artikellimit ändern'; END IF;
 IF _limit IS NULL OR _limit < 1 THEN RAISE EXCEPTION 'Das Artikellimit muss mindestens 1 sein'; END IF;
 UPDATE public.newsletter_issues SET article_limit = _limit WHERE id = _issue_id AND archived_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Ausgabe nicht gefunden'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.reopen_newsletter_issue(_issue_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
 IF NOT public.is_newsletter_admin() THEN RAISE EXCEPTION 'Nur Newsletter-Admins dürfen Ausgaben wieder öffnen'; END IF;
 UPDATE public.newsletter_issues SET closed_at = NULL WHERE id = _issue_id AND archived_at IS NULL AND closed_at IS NOT NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Ausgabe nicht gefunden oder nicht abgeschlossen'; END IF;
 UPDATE public.newsletter_items SET status = 'Daten vollständig' WHERE issue_id = _issue_id AND archived_at IS NULL AND status = 'Angelegt';
END $$;

CREATE OR REPLACE FUNCTION public.enforce_newsletter_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _limit integer; _count integer;
BEGIN
 IF NEW.issue_id IS NULL THEN RETURN NEW; END IF;
 SELECT article_limit INTO _limit FROM public.newsletter_issues WHERE id = NEW.issue_id FOR UPDATE;
 SELECT count(*) INTO _count FROM public.newsletter_items WHERE issue_id = NEW.issue_id AND archived_at IS NULL;
 IF _limit IS NOT NULL AND _count >= _limit THEN RAISE EXCEPTION 'Das Artikellimit dieser Ausgabe ist erreicht. Bitte wenden Sie sich an die Newsletterverantwortlichen.'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER trg_newsletter_limit BEFORE INSERT ON public.newsletter_items FOR EACH ROW EXECUTE FUNCTION public.enforce_newsletter_limit();

REVOKE EXECUTE ON FUNCTION public.create_limited_newsletter_issue(text, date, integer) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.set_newsletter_issue_limit(uuid, integer) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.reopen_newsletter_issue(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_limited_newsletter_issue(text, date, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_newsletter_issue_limit(uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reopen_newsletter_issue(uuid) TO authenticated;