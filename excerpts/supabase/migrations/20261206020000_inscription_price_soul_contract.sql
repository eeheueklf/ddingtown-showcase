alter table public.inscription_price_reports
  drop constraint inscription_price_reports_item_key_check;

alter table public.inscription_price_reports
  add constraint inscription_price_reports_item_key_check
  check (item_key ~ '^(miner|fisher|farmer|hunter):([A-Z_]+:(rough|neat|precise)|SOUL_CONTRACT)$');
