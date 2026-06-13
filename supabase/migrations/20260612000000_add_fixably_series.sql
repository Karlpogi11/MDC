alter table if exists public.transfers
  add column if not exists fixably_series text;
