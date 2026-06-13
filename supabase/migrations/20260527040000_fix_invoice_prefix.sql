-- Fix DC site invoice_prefix: remove "#OWNED" from the prefix
update public.sites
set invoice_prefix = 'DCMS#'
where is_dc = true
  and invoice_prefix = 'DCMSPIOWNED#';
