
create type public.app_role as enum ('lead_admin','partner_admin','partner_user');

create table public.organizations (id uuid primary key default gen_random_uuid(), code text unique not null, name text not null, sort int default 0);
grant select on public.organizations to authenticated; grant all on public.organizations to service_role;
alter table public.organizations enable row level security;
insert into public.organizations(code,name,sort) values
('WFG','Wirtschaftsförderung Raum Heilbronn GmbH',1),('WHF','WHF',2),('BW','Bildungswerk',3),('IGM','IG Metall',4),('IAO','Fraunhofer IAO',5);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, full_name text, initials text unique, org_id uuid references public.organizations(id),
  active boolean not null default false, last_seen_at timestamptz, dashboard_layout jsonb,
  created_at timestamptz not null default now());
grant select, update on public.profiles to authenticated; grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role app_role not null, unique(user_id, role));
grant select on public.user_roles to authenticated; grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from public.user_roles where user_id=_user_id and role=_role) $$;
create or replace function public.current_org() returns uuid language sql stable security definer set search_path=public as
$$ select org_id from public.profiles where id=auth.uid() $$;
create or replace function public.is_active_user() returns boolean language sql stable security definer set search_path=public as
$$ select coalesce((select active from public.profiles where id=auth.uid()), false) $$;
create or replace function public.is_lead() returns boolean language sql stable security definer set search_path=public as
$$ select public.has_role(auth.uid(),'lead_admin') $$;
create or replace function public.can_edit(_created_by uuid, _org uuid) returns boolean language sql stable security definer set search_path=public as
$$ select public.is_active_user() and (public.is_lead() or _created_by=auth.uid() or (public.has_role(auth.uid(),'partner_admin') and _org=public.current_org())) $$;

create policy "org read" on public.organizations for select to authenticated using (true);
create policy "profiles read" on public.profiles for select to authenticated using (id=auth.uid() or public.is_active_user());
create policy "profiles lead update" on public.profiles for update to authenticated using (public.is_lead() or id=auth.uid());
create policy "roles read" on public.user_roles for select to authenticated using (user_id=auth.uid() or public.is_active_user());

create or replace function public.protect_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is not null and not public.is_lead() then
    new.initials := old.initials; new.org_id := old.org_id; new.active := old.active; new.email := old.email;
  end if;
  return new;
end $$;
create trigger trg_protect_profile before update on public.profiles for each row execute function public.protect_profile();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare first boolean;
begin
  select not exists(select 1 from public.profiles) into first;
  insert into public.profiles(id,email,full_name,active,org_id,initials)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.email), first,
          case when first then (select id from public.organizations where code='WFG') end,
          case when first then 'ADM' end);
  insert into public.user_roles(user_id, role) values (new.id, case when first then 'lead_admin'::app_role else 'partner_user'::app_role end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.set_audit() returns trigger language plpgsql security definer set search_path=public as $$
declare p record;
begin
  select initials, org_id into p from public.profiles where id=auth.uid();
  if tg_op='INSERT' then
    new.created_by := auth.uid(); new.created_by_initials := p.initials; new.created_by_org := p.org_id; new.created_at := now();
  else
    new.created_by := old.created_by; new.created_by_initials := old.created_by_initials; new.created_by_org := old.created_by_org; new.created_at := old.created_at;
    if new.archived_at is distinct from old.archived_at and not (public.is_lead() or public.has_role(auth.uid(),'partner_admin')) then
      raise exception 'Nur Admins dürfen archivieren';
    end if;
  end if;
  new.updated_by := auth.uid(); new.updated_by_initials := p.initials; new.updated_at := now();
  return new;
end $$;

create table public.audit_log (id bigserial primary key, table_name text, row_id uuid, action text, changed_by uuid, changed_at timestamptz default now(), old_data jsonb, new_data jsonb);
grant select on public.audit_log to authenticated; grant all on public.audit_log to service_role;
alter table public.audit_log enable row level security;
create policy "audit lead read" on public.audit_log for select to authenticated using (public.is_lead());
create or replace function public.log_change() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.audit_log(table_name,row_id,action,changed_by,old_data,new_data)
  values (tg_table_name, coalesce(new.id, old.id), tg_op, auth.uid(), case when tg_op<>'INSERT' then to_jsonb(old) end, case when tg_op<>'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;

create sequence public.company_no_seq;
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  company_no text unique not null default ('UN-' || lpad(nextval('public.company_no_seq')::text, 4, '0')),
  name text not null, city text not null, website text, industry text not null, org_type text not null, size text not null,
  status text not null default 'ungeprüft', coop_agreement boolean default false, coop_date date, coop_link text,
  created_by uuid, created_by_initials text, created_by_org uuid, created_at timestamptz default now(),
  updated_by uuid, updated_by_initials text, updated_at timestamptz, archived_at timestamptz);
grant usage on sequence public.company_no_seq to authenticated;
create or replace function public.protect_company() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op='INSERT' then new.status := 'ungeprüft'; end if;
  if tg_op='UPDATE' then new.company_no := old.company_no;
    if new.status is distinct from old.status and not public.is_lead() then new.status := old.status; end if; end if;
  return new; end $$;
create trigger trg_company_protect before insert or update on public.companies for each row execute function public.protect_company();

create table public.events (
  id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('workshop','veranstaltung')),
  title text not null, date_from date not null, date_to date, partner_org_id uuid references public.organizations(id),
  format text, topic text, location text, run_no int, feedback_link text, satisfaction numeric,
  event_mode text, organizer_company_id uuid references public.companies(id), districts text[] default '{}', reached_estimate int,
  created_by uuid, created_by_initials text, created_by_org uuid, created_at timestamptz default now(),
  updated_by uuid, updated_by_initials text, updated_at timestamptz, archived_at timestamptz);

create table public.attendance (
  id uuid primary key default gen_random_uuid(), event_id uuid not null references public.events(id) on delete cascade,
  company_id uuid references public.companies(id), no_company_type text, registered int not null default 0, attended int not null default 0,
  created_by uuid, created_by_initials text, created_by_org uuid, created_at timestamptz default now(),
  updated_by uuid, updated_by_initials text, updated_at timestamptz, archived_at timestamptz);

create table public.visits (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id), visit_date date not null,
  partner_org_id uuid references public.organizations(id), intent text not null, topics text[] not null default '{}',
  in_workshop boolean not null default false, workshop_id uuid references public.events(id), feedback text, notes text,
  created_by uuid, created_by_initials text, created_by_org uuid, created_at timestamptz default now(),
  updated_by uuid, updated_by_initials text, updated_at timestamptz, archived_at timestamptz);

create table public.projects (
  id uuid primary key default gen_random_uuid(), title text not null, kind text not null, funding numeric default 0,
  description text, company_text text, report_date date not null default current_date, partner_org_id uuid references public.organizations(id),
  created_by uuid, created_by_initials text, created_by_org uuid, created_at timestamptz default now(),
  updated_by uuid, updated_by_initials text, updated_at timestamptz, archived_at timestamptz);

do $$ declare t text; begin
  foreach t in array array['companies','events','attendance','visits','projects'] loop
    execute format('grant select, insert, update on public.%I to authenticated; grant all on public.%I to service_role;', t, t);
    execute format('alter table public.%I enable row level security;', t);
    execute format('create policy "read" on public.%I for select to authenticated using (public.is_active_user());', t);
    execute format('create policy "insert" on public.%I for insert to authenticated with check (public.is_active_user());', t);
    execute format('create policy "update" on public.%I for update to authenticated using (public.can_edit(created_by, created_by_org));', t);
    execute format('create trigger trg_audit before insert or update on public.%I for each row execute function public.set_audit();', t);
    execute format('create trigger trg_log after insert or update or delete on public.%I for each row execute function public.log_change();', t);
  end loop; end $$;
grant delete on public.attendance to authenticated;
create policy "delete" on public.attendance for delete to authenticated using (public.can_edit(created_by, created_by_org));

create table public.kpi_targets (code text primary key, name text not null, kind text not null, target numeric not null default 100, sort int);
grant select, update on public.kpi_targets to authenticated; grant all on public.kpi_targets to service_role;
alter table public.kpi_targets enable row level security;
create policy "read" on public.kpi_targets for select to authenticated using (public.is_active_user());
create policy "lead update" on public.kpi_targets for update to authenticated using (public.is_lead());
insert into public.kpi_targets(code,name,kind,sort) values
('PKPI1','Unternehmens- und Institutionsbesuche','projekt',1),('PKPI2','Wiederholte Unternehmensinteraktion','projekt',2),
('PKPI3','Veranstaltungen und Transferformate','projekt',3),('PKPI4','Workshops und Qualifizierungsformate','projekt',4),
('PKPI5','Angestoßene Projekte und Projektskizzen','projekt',5),('PKPI6','Transformations- und Qualifikationsbedarfe','projekt',6),
('RKPI1','Beschäftigung Automotive','regional',7),('RKPI2','Anteil Automotive-Beschäftigte','regional',8),
('RKPI3','Industrielle Wertschöpfung','regional',9),('RKPI4','Kurzarbeit','regional',10),
('RKPI5','Arbeitslosigkeit','regional',11),('RKPI6','Insolvenzen','regional',12);

create table public.regional_values (id uuid primary key default gen_random_uuid(), code text not null references public.kpi_targets(code), year int not null, value numeric not null, source text, as_of date, unique(code, year));
grant select, insert, update, delete on public.regional_values to authenticated; grant all on public.regional_values to service_role;
alter table public.regional_values enable row level security;
create policy "read" on public.regional_values for select to authenticated using (public.is_active_user());
create policy "lead write" on public.regional_values for all to authenticated using (public.is_lead()) with check (public.is_lead());

create table public.option_lists (id uuid primary key default gen_random_uuid(), list_key text not null, value text not null, sort int default 0, active boolean default true, unique(list_key, value));
grant select, insert, update, delete on public.option_lists to authenticated; grant all on public.option_lists to service_role;
alter table public.option_lists enable row level security;
create policy "read" on public.option_lists for select to authenticated using (true);
create policy "lead write" on public.option_lists for all to authenticated using (public.is_lead()) with check (public.is_lead());
insert into public.option_lists(list_key,value,sort) select 'format', v, o from unnest(array['Präsenz','digital','hybrid']) with ordinality as x(v,o);
insert into public.option_lists(list_key,value,sort) select 'topic', v, o from unnest(array['Automatisierung und Robotik','Digitalisierung und Geschäftsmodelle','Marketing und Vertrieb','Fördermittel','Fachkräfte und Qualifizierung','Künstliche Intelligenz','E-Mobilität','Sonstiges']) with ordinality as x(v,o);
insert into public.option_lists(list_key,value,sort) select 'need', v, o from unnest(array['Automatisierung und Robotik','Digitalisierung','Geschäftsmodelle','Fachkräfte und Qualifizierung','Künstliche Intelligenz','E-Mobilität','Fördermittel','Sonstiges']) with ordinality as x(v,o);
insert into public.option_lists(list_key,value,sort) select 'district', v, o from unnest(array['Stadt Heilbronn','Landkreis Heilbronn','Hohenlohekreis','Main-Tauber-Kreis','Landkreis Schwäbisch Hall']) with ordinality as x(v,o);
insert into public.option_lists(list_key,value,sort) select 'intent', v, o from unnest(array['Erstkontakt','Bedarfsermittlung','Projektanbahnung','Netzwerkinformation','Sonstiges']) with ordinality as x(v,o);
insert into public.option_lists(list_key,value,sort) select 'industry', v, o from unnest(array['Maschinenbau','Automotive','Zulieferer','Sonstiges']) with ordinality as x(v,o);
insert into public.option_lists(list_key,value,sort) select 'org_type', v, o from unnest(array['Unternehmen','Institution','Berater']) with ordinality as x(v,o);
insert into public.option_lists(list_key,value,sort) select 'size', v, o from unnest(array['KMU','kein KMU']) with ordinality as x(v,o);
insert into public.option_lists(list_key,value,sort) select 'project_kind', v, o from unnest(array['Projekt innerhalb des Unternehmens','Förderskizze','Förderprojekt beantragt','Förderprojekt beauftragt']) with ordinality as x(v,o);
insert into public.option_lists(list_key,value,sort) select 'no_company_type', v, o from unnest(array['Institution','Berater','Privatperson']) with ordinality as x(v,o);

create table public.app_settings (key text primary key, value jsonb not null default '{}'::jsonb, updated_at timestamptz default now());
grant select, insert, update on public.app_settings to authenticated; grant select on public.app_settings to anon; grant all on public.app_settings to service_role;
alter table public.app_settings enable row level security;
create policy "read" on public.app_settings for select to anon, authenticated using (true);
create policy "lead write" on public.app_settings for all to authenticated using (public.is_lead()) with check (public.is_lead());
insert into public.app_settings(key,value) values
('branding','{"logo_url":null}'),
('project_overview','{"text":"Hier stehen die Steckbriefe der Formate. Der Inhalt wird in der Administration gepflegt."}'),
('partners','{"text":""}'),
('documents','{"items":[]}');

create table public.notices (id uuid primary key default gen_random_uuid(), to_user uuid not null, from_user uuid not null default auth.uid(), message text not null, created_at timestamptz default now(), read_at timestamptz);
grant select, insert, update on public.notices to authenticated; grant all on public.notices to service_role;
alter table public.notices enable row level security;
create policy "read own" on public.notices for select to authenticated using (to_user=auth.uid() or from_user=auth.uid());
create policy "admins send" on public.notices for insert to authenticated with check (public.is_lead() or (public.has_role(auth.uid(),'partner_admin') and (select org_id from public.profiles where id=to_user)=public.current_org()));
create policy "mark read" on public.notices for update to authenticated using (to_user=auth.uid());
