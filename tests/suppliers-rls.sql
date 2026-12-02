-- Run after 01_init_schema.sql and the supplier migration in a disposable database.
BEGIN;
INSERT INTO public.workspaces(id,slug,name) VALUES
 ('00000000-0000-0000-0000-000000000001','supplier-test-a','A'),
 ('00000000-0000-0000-0000-000000000002','supplier-test-b','B');
INSERT INTO public.workspace_members(workspace_id,user_id) VALUES
 ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003');
INSERT INTO public.suppliers(workspace_id,name) VALUES ('00000000-0000-0000-0000-000000000002','Other');
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
DO $$ DECLARE a uuid := public.supplier_workspace('supplier-test-a'); BEGIN
 IF a IS NULL OR public.supplier_workspace('supplier-test-b') IS NOT NULL THEN RAISE EXCEPTION 'slug isolation failed'; END IF;
 INSERT INTO public.suppliers(workspace_id,name) VALUES(a,'Member');
 IF (SELECT count(*) FROM public.suppliers) <> 1 THEN RAISE EXCEPTION 'list isolation failed'; END IF;
 BEGIN
  INSERT INTO public.suppliers(workspace_id,name) VALUES ('00000000-0000-0000-0000-000000000002','Denied');
  RAISE EXCEPTION 'unexpected cross-workspace insert';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  INSERT INTO public.suppliers(workspace_id,name) VALUES (a,'   ');
  RAISE EXCEPTION 'accepted blank name';
 EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
SET LOCAL ROLE anon;
DO $$ BEGIN
 PERFORM id FROM public.suppliers; RAISE EXCEPTION 'anonymous access allowed';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
ROLLBACK;
