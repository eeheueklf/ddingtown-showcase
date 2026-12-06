drop function if exists public.get_latest_inscription_prices();

create function public.get_latest_inscription_prices()
returns table (
  item_key text,
  price bigint,
  prev_price bigint,
  created_at timestamptz,
  reporter_id uuid,
  nickname text,
  minecraft_id text
)
language sql
stable
as $$
  select distinct on (r.item_key)
    r.item_key, r.price, r.prev_price, r.created_at, r.reporter_id, p.nickname, p.minecraft_id
  from (
    select *, lag(price) over (partition by item_key order by created_at) as prev_price
    from public.inscription_price_reports
  ) r
  left join public.profiles p on p.id = r.reporter_id
  order by r.item_key, r.created_at desc;
$$;
