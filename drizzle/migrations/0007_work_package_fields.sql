ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS work_package text, ADD COLUMN IF NOT EXISTS sub_item text;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS work_package text, ADD COLUMN IF NOT EXISTS sub_item text;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS work_package text, ADD COLUMN IF NOT EXISTS sub_item text;