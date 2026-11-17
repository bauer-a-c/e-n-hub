CREATE OR REPLACE FUNCTION public.sync_initials()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.initials IS DISTINCT FROM OLD.initials THEN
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

CREATE TRIGGER sync_initials_on_profile
AFTER UPDATE OF initials ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.sync_initials();