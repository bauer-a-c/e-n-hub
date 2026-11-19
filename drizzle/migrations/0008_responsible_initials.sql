ALTER TABLE public.visits ADD COLUMN responsible_initials text[] NOT NULL DEFAULT '{}'::text[];
ALTER TABLE public.events ADD COLUMN responsible_initials text[] NOT NULL DEFAULT '{}'::text[];
ALTER TABLE public.projects ADD COLUMN responsible_initials text[] NOT NULL DEFAULT '{}'::text[];