ALTER TABLE public.erp_imports ADD COLUMN IF NOT EXISTS active_count integer NOT NULL DEFAULT 0;

UPDATE public.erp_imports m SET
  row_count = c.n,
  active_count = c.a
FROM (
  SELECT i.import_id, count(*)::integer AS n, (count(*) FILTER (WHERE coalesce(i.inactive, 0) <> 1))::integer AS a
  FROM public.erp_items i GROUP BY i.import_id
) c
WHERE m.id = c.import_id AND m.active;

CREATE OR REPLACE FUNCTION public.merge_erp_import(_import_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ent text; expected integer; n integer; act uuid; b text[];
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT entity_code, row_count, brands INTO ent, expected, b FROM public.erp_imports WHERE id = _import_id AND NOT active FOR UPDATE;
  IF ent IS NULL THEN RAISE EXCEPTION 'Unknown import'; END IF;
  SELECT count(*) INTO n FROM public.erp_items WHERE import_id = _import_id;
  IF n = 0 OR n <> expected THEN RAISE EXCEPTION 'Row count mismatch: % of % rows loaded', n, expected; END IF;
  SELECT id INTO act FROM public.erp_imports WHERE entity_code = ent AND active FOR UPDATE;
  IF act IS NULL THEN
    UPDATE public.erp_imports SET active = true, imported_at = now(),
      active_count = (SELECT count(*) FROM public.erp_items WHERE import_id = _import_id AND coalesce(inactive, 0) <> 1)
    WHERE id = _import_id;
    RETURN n;
  END IF;
  DELETE FROM public.erp_items WHERE import_id = act
    AND upper(coalesce(brand_activity, '')) = ANY (SELECT upper(x) FROM unnest(b) x);
  DELETE FROM public.erp_items i WHERE i.import_id = act
    AND EXISTS (SELECT 1 FROM public.erp_items s WHERE s.import_id = _import_id AND s.item_code = i.item_code);
  UPDATE public.erp_items SET import_id = act WHERE import_id = _import_id;
  UPDATE public.erp_imports m SET row_count = c.n, active_count = c.a, imported_at = now()
  FROM (SELECT count(*)::integer AS n, (count(*) FILTER (WHERE coalesce(inactive, 0) <> 1))::integer AS a
        FROM public.erp_items WHERE import_id = act) c
  WHERE m.id = act;
  UPDATE public.erp_imports SET mode = 'merged', imported_at = now() WHERE id = _import_id;
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION public.activate_erp_import(_import_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ent text; expected integer; n integer;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT entity_code, row_count INTO ent, expected FROM public.erp_imports WHERE id = _import_id FOR UPDATE;
  IF ent IS NULL THEN RAISE EXCEPTION 'Unknown import'; END IF;
  SELECT count(*) INTO n FROM public.erp_items WHERE import_id = _import_id;
  IF n = 0 OR n <> expected THEN RAISE EXCEPTION 'Row count mismatch: % of % rows loaded', n, expected; END IF;
  UPDATE public.erp_imports SET active = false WHERE entity_code = ent AND active AND id <> _import_id;
  UPDATE public.erp_imports SET active = true, imported_at = now(),
    active_count = (SELECT count(*) FROM public.erp_items WHERE import_id = _import_id AND coalesce(inactive, 0) <> 1)
  WHERE id = _import_id;
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION public.erp_entity_stats()
RETURNS TABLE(entity_code text, row_count bigint, active_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Forbidden'; END IF;
  RETURN QUERY SELECT m.entity_code, m.row_count::bigint, m.active_count::bigint
    FROM public.erp_imports m WHERE m.active;
END $$;