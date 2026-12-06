create or replace function public.get_inscription_price_sparklines(p_limit int default 20)
returns table (
  item_key text,
  prices bigint[]
)
language sql
stable
as $$
  select t.item_key, array_agg(t.price order by t.created_at)
  from (
    select item_key, price, created_at,
      row_number() over (partition by item_key order by created_at desc) as rn
    from public.inscription_price_reports
  ) t
  where t.rn <= p_limit
  group by t.item_key;
$$;
