CREATE OR REPLACE FUNCTION public.cleanup_deleted_profile_notices()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.notices WHERE to_user = OLD.id OR from_user = OLD.id;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION public.cleanup_deleted_profile_notices() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER cleanup_deleted_profile_notices
AFTER DELETE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.cleanup_deleted_profile_notices();