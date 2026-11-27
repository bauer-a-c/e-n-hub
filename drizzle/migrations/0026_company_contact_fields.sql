alter table public.companies add column if not exists phone text;
alter table public.companies add column if not exists email text;
comment on column public.companies.phone is 'Telefonnummer des Unternehmens';
comment on column public.companies.email is 'E-Mail-Adresse des Unternehmens';