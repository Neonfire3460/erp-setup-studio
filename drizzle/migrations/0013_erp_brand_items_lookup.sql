CREATE OR REPLACE FUNCTION public.erp_brand_items(_entity text, _brand text)
RETURNS SETOF public.erp_items
LANGUAGE sql STABLE
SET search_path TO 'public'
AS $$
  SELECT i.* FROM public.erp_items i
  JOIN public.erp_imports m ON m.id = i.import_id AND m.active
  WHERE i.entity_code = _entity AND upper(i.brand_activity) = upper(btrim(_brand))
$$;
REVOKE ALL ON FUNCTION public.erp_brand_items(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.erp_brand_items(text, text) TO service_role;