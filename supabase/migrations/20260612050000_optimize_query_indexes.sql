-- Optimize slow queries by adding missing indexes

-- 1. stock_in_batch_id on serial_numbers is queried by ImportHistoryTab and ReportsPage
--    but has no index (only FK, no automatic index in Postgres)
create index if not exists idx_serial_numbers_stock_in_batch_id
  on public.serial_numbers (stock_in_batch_id);

-- 2. status alone on serial_numbers is queried without part_id filter
--    (e.g. status = 'transferred' for stocked-out counts, status = 'in_stock' for dashboard)
create index if not exists idx_serial_numbers_status
  on public.serial_numbers (status);

-- 3. Composite for SerialNumbersTab: filter by status + order by stock_in_at DESC
create index if not exists idx_serial_numbers_status_stock_in_at
  on public.serial_numbers (status, stock_in_at desc);

-- 4. Composite for SiteInventoryTab: filter by current_site_id + status
create index if not exists idx_serial_numbers_site_status
  on public.serial_numbers (current_site_id, status);

-- 5. Drop duplicate partial index idx_sn_in_stock (identical to idx_serial_numbers_in_stock)
drop index if exists idx_sn_in_stock;

-- 6. Index on stock_in_items.part_id for inventory_snapshot DISTINCT scan
create index if not exists idx_stock_in_items_part_id
  on public.stock_in_items (part_id);
