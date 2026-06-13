-- Speed up duplicate invoice sequence lookup: range scan on month prefix
create index if not exists idx_transfers_invoice_ref on public.transfers (invoice_ref text_pattern_ops);
