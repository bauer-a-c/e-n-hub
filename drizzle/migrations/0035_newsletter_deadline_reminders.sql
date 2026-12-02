ALTER TABLE public.newsletter_issues ADD COLUMN reminder_sent_at timestamptz;

CREATE OR REPLACE FUNCTION public.newsletter_reminder_date(_deadline date)
RETURNS date LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE d date := _deadline; n int := 0;
BEGIN
  WHILE n < 2 LOOP
    d := d - 1;
    IF extract(isodow FROM d) < 6 THEN n := n + 1; END IF;
  END LOOP;
  RETURN d;
END $$;

CREATE OR REPLACE FUNCTION public.send_newsletter_deadline_reminders()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  today date := (now() AT TIME ZONE 'Europe/Berlin')::date;
  iss record; cnt int; full_issue boolean; sent int := 0; frist text;
BEGIN
  FOR iss IN SELECT * FROM newsletter_issues
    WHERE closed_at IS NULL AND archived_at IS NULL AND deadline IS NOT NULL
      AND reminder_sent_at IS NULL AND deadline >= today
      AND newsletter_reminder_date(deadline) <= today
    FOR UPDATE
  LOOP
    SELECT count(*) INTO cnt FROM newsletter_items WHERE issue_id = iss.id AND archived_at IS NULL;
    full_issue := cnt >= iss.article_limit;
    frist := to_char(iss.deadline, 'DD.MM.YYYY');
    IF NOT full_issue THEN
      INSERT INTO notices (to_user, from_user, message)
      SELECT p.id, p.id,
        'Erinnerung: Die Frist für den Newsletter „' || iss.name || '“ endet am ' || frist || '. Aktuell sind ' || cnt || '/' || iss.article_limit || ' Beiträge eingetragen.'
        || CASE WHEN EXISTS (SELECT 1 FROM newsletter_items i WHERE i.issue_id = iss.id AND i.archived_at IS NULL AND i.created_by = p.id AND i.status = 'In Bearbeitung')
             THEN ' Ihr Beitrag steht noch auf „In Bearbeitung“ – bitte prüfen und auf „Daten vollständig“ setzen.' ELSE '' END
      FROM profiles p WHERE p.active;
    ELSE
      INSERT INTO notices (to_user, from_user, message)
      SELECT p.id, p.id,
        'Erinnerung: Die Frist für den Newsletter „' || iss.name || '“ endet am ' || frist || '. Ihr Beitrag „' || string_agg(i.title, '“, „') || '“ steht noch auf „In Bearbeitung“ – bitte prüfen und auf „Daten vollständig“ setzen.'
      FROM newsletter_items i JOIN profiles p ON p.id = i.created_by AND p.active
      WHERE i.issue_id = iss.id AND i.archived_at IS NULL AND i.status = 'In Bearbeitung'
      GROUP BY p.id;
    END IF;
    UPDATE newsletter_issues SET reminder_sent_at = now() WHERE id = iss.id;
    sent := sent + 1;
  END LOOP;
  RETURN sent;
END $$;

REVOKE ALL ON FUNCTION public.send_newsletter_deadline_reminders() FROM PUBLIC, anon, authenticated;