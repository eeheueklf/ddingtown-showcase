create table public.inscription_price_reports (
  id bigint generated always as identity primary key,
  item_key text not null check (item_key ~ '^(miner|fisher|farmer|hunter):[A-Z_]+:(rough|neat|precise)$'),
  price bigint not null check (price > 0 and price <= 100000000000),
  reporter_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index inscription_price_reports_item_created_idx
  on public.inscription_price_reports (item_key, created_at desc);

alter table public.inscription_price_reports enable row level security;

create policy "inscription_price_reports_select"
  on public.inscription_price_reports for select
  using (true);

create policy "inscription_price_reports_insert_own"
  on public.inscription_price_reports for insert
  to authenticated
  with check (reporter_id = auth.uid());

create or replace function public.get_latest_inscription_prices()
returns table (
  item_key text,
  price bigint,
  created_at timestamptz,
  reporter_id uuid,
  nickname text,
  minecraft_id text
)
language sql
stable
as $$
  select distinct on (r.item_key)
    r.item_key, r.price, r.created_at, r.reporter_id, p.nickname, p.minecraft_id
  from public.inscription_price_reports r
  left join public.profiles p on p.id = r.reporter_id
  order by r.item_key, r.created_at desc;
$$;

create or replace function public.get_inscription_price_reporters()
returns table (
  reporter_id uuid,
  count int,
  nickname text,
  minecraft_id text
)
language sql
stable
as $$
  select r.reporter_id, count(*)::int, p.nickname, p.minecraft_id
  from public.inscription_price_reports r
  left join public.profiles p on p.id = r.reporter_id
  group by r.reporter_id, p.nickname, p.minecraft_id
  order by count(*) desc
  limit 30;
$$;
