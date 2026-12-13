-- Manual only: drain legacy tabs and retire the rollback frontend first.
BEGIN;
SET LOCAL lock_timeout='2s';
REVOKE ALL ON FUNCTION public.pos_checkout_atomic(uuid,uuid,jsonb,text,numeric,uuid,uuid,uuid,uuid,numeric)
 FROM PUBLIC, anon, authenticated, service_role;
NOTIFY pgrst,'reload schema';
COMMIT;
