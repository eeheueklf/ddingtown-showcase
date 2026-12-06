drop policy "inscription_price_reports_insert_own" on public.inscription_price_reports;

create policy "inscription_price_reports_insert_own"
  on public.inscription_price_reports for insert
  to authenticated
  with check (
    reporter_id = auth.uid()
    and created_at = now()
    and not exists (
      select 1
      from public.inscription_price_reports r
      where r.reporter_id = auth.uid()
        and r.item_key = inscription_price_reports.item_key
        and r.created_at > now() - interval '1 minute'
    )
  );
