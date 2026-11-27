CREATE OR REPLACE FUNCTION public.can_edit(_created_by uuid, _org uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$ select public.is_active_user() and (public.is_lead() or public.has_role(auth.uid(),'project_lead') or _created_by=auth.uid() or (public.has_role(auth.uid(),'partner_admin') and _org=public.current_org())) $function$;

CREATE OR REPLACE FUNCTION public.set_audit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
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
    if new.archived_at is distinct from old.archived_at and not (public.is_lead() or public.has_role(auth.uid(),'project_lead') or public.has_role(auth.uid(),'partner_admin')) then
      raise exception 'Nur Admins dürfen archivieren';
    end if;
  end if;
  new.updated_by := auth.uid(); new.updated_by_initials := p.initials; new.updated_at := now();
  return new;
end $function$;

DROP POLICY "admins send" ON public.notices;
CREATE POLICY "admins send" ON public.notices FOR INSERT TO authenticated WITH CHECK (public.is_lead() OR public.has_role(auth.uid(),'project_lead') OR (public.has_role(auth.uid(),'partner_admin') AND (SELECT org_id FROM public.profiles WHERE id=to_user)=public.current_org()));