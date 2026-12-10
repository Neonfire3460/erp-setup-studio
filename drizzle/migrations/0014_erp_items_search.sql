CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
CREATE INDEX IF NOT EXISTS erp_items_code_trgm ON public.erp_items USING gin (item_code extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS erp_items_desc_trgm ON public.erp_items USING gin (description extensions.gin_trgm_ops);

-- _pattern is an ILIKE pattern built by the server (escaped, wrapped in %). _brands: upper-case brand names, null = every brand.
CREATE OR REPLACE FUNCTION public.erp_search_items(_pattern text, _brands text[] DEFAULT NULL, _limit integer DEFAULT 200)
RETURNS SETOF public.erp_items
LANGUAGE sql STABLE
SET search_path TO 'public'
AS $$
  SELECT i.* FROM public.erp_items i
  JOIN public.erp_imports m ON m.id = i.import_id AND m.active
  WHERE (i.item_code ILIKE _pattern OR i.description ILIKE _pattern)
    AND (_brands IS NULL OR upper(i.brand_activity) = ANY(_brands))
  ORDER BY i.item_code, i.entity_code
  LIMIT least(greatest(_limit, 1), 1000)
$$;
REVOKE ALL ON FUNCTION public.erp_search_items(text, text[], integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.erp_search_items(text, text[], integer) TO service_role;