CREATE OR REPLACE FUNCTION public.set_audit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
declare p record;
begin
  if current_setting('app.sync_initials', true) = 'on' then
    return new;
  end if;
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

CREATE OR REPLACE FUNCTION public.sync_initials()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.initials IS DISTINCT FROM OLD.initials THEN
    PERFORM set_config('app.sync_initials', 'on', true);
    UPDATE public.companies  SET created_by_initials = NEW.initials WHERE created_by = NEW.id;
    UPDATE public.companies  SET updated_by_initials = NEW.initials WHERE updated_by = NEW.id;
    UPDATE public.visits     SET created_by_initials = NEW.initials WHERE created_by = NEW.id;
    UPDATE public.visits     SET updated_by_initials = NEW.initials WHERE updated_by = NEW.id;
    UPDATE public.events     SET created_by_initials = NEW.initials WHERE created_by = NEW.id;
    UPDATE public.events     SET updated_by_initials = NEW.initials WHERE updated_by = NEW.id;
    UPDATE public.attendance SET created_by_initials = NEW.initials WHERE created_by = NEW.id;
    UPDATE public.attendance SET updated_by_initials = NEW.initials WHERE updated_by = NEW.id;
    UPDATE public.projects   SET created_by_initials = NEW.initials WHERE created_by = NEW.id;
    UPDATE public.projects   SET updated_by_initials = NEW.initials WHERE updated_by = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;