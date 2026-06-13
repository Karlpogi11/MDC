-- Add remaining domain tables to Supabase Realtime publication
-- so the transfers page and inventory page both get live updates.
-- Use IF NOT EXISTS to avoid errors on re-run.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sites'
  ) then
    alter publication supabase_realtime add table public.sites;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'stock_in_batches'
  ) then
    alter publication supabase_realtime add table public.stock_in_batches;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'stock_in_items'
  ) then
    alter publication supabase_realtime add table public.stock_in_items;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'serial_corrections'
  ) then
    alter publication supabase_realtime add table public.serial_corrections;
  end if;
end;
$$;
