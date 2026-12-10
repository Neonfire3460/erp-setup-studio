CREATE OR REPLACE FUNCTION public.erp_search_items(_pattern text, _brands text[] DEFAULT NULL, _limit integer DEFAULT 200)
RETURNS SETOF public.erp_items
LANGUAGE sql STABLE
SET search_path TO 'public'
AS $$
  SELECT * FROM (
    (SELECT i.* FROM public.erp_items i
       JOIN public.erp_imports m ON m.id = i.import_id AND m.active
      WHERE i.item_code ILIKE _pattern
        AND (_brands IS NULL OR upper(i.brand_activity) = ANY(_brands))
      LIMIT least(greatest(_limit, 1), 1000))
    UNION ALL
    (SELECT i.* FROM public.erp_items i
       JOIN public.erp_imports m ON m.id = i.import_id AND m.active
      WHERE i.description ILIKE _pattern AND i.item_code NOT ILIKE _pattern
        AND (_brands IS NULL OR upper(i.brand_activity) = ANY(_brands))
      LIMIT least(greatest(_limit, 1), 1000))
  ) x
  LIMIT least(greatest(_limit, 1), 1000)
$$;