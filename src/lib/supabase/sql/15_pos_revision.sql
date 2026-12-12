BEGIN;
ALTER TABLE public.pos_receipts
 ADD COLUMN replaces uuid UNIQUE REFERENCES public.pos_receipts(id),
 ADD COLUMN replaced_by uuid UNIQUE REFERENCES public.pos_receipts(id),
 ADD COLUMN revision_key uuid,
 ADD COLUMN revision_edits jsonb,
 ADD UNIQUE(workspace_id,revision_key);
GRANT SELECT(replaces,replaced_by,returned_by,return_reason) ON public.pos_receipts TO authenticated;

CREATE FUNCTION public.pos_revise_v2(p_workspace_id uuid,p_receipt_id uuid,p_key uuid,p_reason text,p_edits jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE old public.pos_receipts%ROWTYPE; prior public.pos_receipts%ROWTYPE; items jsonb; subtotal numeric; replacement jsonb; request jsonb;
BEGIN
 PERFORM 1 FROM public.workspace_members WHERE workspace_id=p_workspace_id AND user_id=auth.uid() AND role IN ('owner','admin') FOR SHARE;
 IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
 IF p_key IS NULL OR p_reason IS NULL OR p_reason !~ '[^[:space:]]' THEN RAISE invalid_parameter_value USING MESSAGE='Alasan dan kunci revisi wajib diisi'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('revision:'||p_workspace_id::text||p_key::text,0));
 SELECT * INTO prior FROM public.pos_receipts WHERE workspace_id=p_workspace_id AND revision_key=p_key;
 IF FOUND THEN
  IF prior.id IS DISTINCT FROM p_receipt_id OR prior.returned_by IS DISTINCT FROM auth.uid() OR prior.return_reason<>btrim(p_reason) OR prior.revision_edits IS DISTINCT FROM p_edits THEN RAISE invalid_parameter_value USING MESSAGE='Kunci revisi sudah digunakan'; END IF;
  RETURN (SELECT receipt FROM public.pos_receipts WHERE workspace_id=p_workspace_id AND id=prior.replaced_by);
 END IF;
 SELECT * INTO STRICT old FROM public.pos_receipts WHERE workspace_id=p_workspace_id AND id=p_receipt_id FOR UPDATE;
 IF old.returned_at IS NOT NULL THEN RAISE check_violation USING MESSAGE='Struk telah diretur atau direvisi'; END IF;
 IF jsonb_typeof(p_edits->'quantities') IS DISTINCT FROM 'array' OR jsonb_typeof(p_edits->'discount') IS DISTINCT FROM 'number' OR jsonb_typeof(p_edits->'received') IS DISTINCT FROM 'number' THEN RAISE invalid_parameter_value; END IF;
 IF jsonb_array_length(p_edits->'quantities')<>jsonb_array_length(old.request->'p_items') OR EXISTS(SELECT FROM jsonb_array_elements(p_edits->'quantities') q WHERE jsonb_typeof(q)<>'number') THEN RAISE invalid_parameter_value; END IF;
 SELECT jsonb_agg(line || jsonb_build_object('qty',q) ORDER BY n), sum(round((line->>'unit_price')::numeric*q::numeric,2)) INTO items,subtotal
 FROM jsonb_array_elements(old.request->'p_items') WITH ORDINALITY x(line,n) JOIN jsonb_array_elements(p_edits->'quantities') WITH ORDINALITY y(q,n) USING(n);
 request:=old.request || jsonb_build_object('p_cashier_id',auth.uid(),'p_items',items,'p_discount',p_edits->'discount','received',p_edits->'received','p_total_amount',subtotal-(p_edits->>'discount')::numeric);
 PERFORM public.pos_return_v2(p_workspace_id,old.id,p_reason);
 replacement:=public.pos_pay_v2(p_workspace_id,gen_random_uuid(),request);
 UPDATE public.pos_receipts SET replaces=old.id WHERE id=(replacement->>'id')::uuid;
 UPDATE public.pos_receipts SET replaced_by=(replacement->>'id')::uuid,revision_key=p_key,revision_edits=p_edits WHERE id=old.id;
 RETURN replacement;
END $$;
REVOKE ALL ON FUNCTION public.pos_revise_v2(uuid,uuid,uuid,text,jsonb) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION public.pos_revise_v2(uuid,uuid,uuid,text,jsonb) TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
