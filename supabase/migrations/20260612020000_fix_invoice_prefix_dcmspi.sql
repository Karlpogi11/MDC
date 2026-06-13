update public.sites
set invoice_prefix = 'DCMSPI#'
where is_dc = true
  and invoice_prefix = 'DCMS#';
