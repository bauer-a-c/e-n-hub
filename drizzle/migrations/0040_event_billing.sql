ALTER TABLE public.events ADD COLUMN IF NOT EXISTS billing jsonb;
COMMENT ON COLUMN public.events.billing IS 'Optional Veranstaltungsabrechnung (Kopfdaten und Kostenpositionen) für den PDF-Export';