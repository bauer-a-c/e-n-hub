ALTER TABLE public.newsletter_items DROP CONSTRAINT newsletter_required_fields;
ALTER TABLE public.newsletter_items ADD CONSTRAINT newsletter_required_fields CHECK (
issue_id IS NOT NULL
AND length(trim(target_url)) > 0
AND target_url ~* '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$'
AND (graphic_status <> 'JA' OR length(trim(graphic_path_or_note)) = 0 OR graphic_path_or_note ~* '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$')
) NOT VALID;
ALTER TABLE public.newsletter_items DROP CONSTRAINT newsletter_dates;
ALTER TABLE public.newsletter_items ADD CONSTRAINT newsletter_dates CHECK (start_date IS NULL OR end_date IS NULL OR end_date >= start_date);