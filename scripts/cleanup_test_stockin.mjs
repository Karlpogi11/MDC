const PROJECT_REF = "ldgzyabotayrmkgyjbvp";
const API_TOKEN = "sbp_9dc32348ee5c87ca6bdb6445dedddc4b54c76cea";

const SQL = `
do $$
declare
  v_batch_ids      uuid[];
  v_deleted_serials int;
  v_deleted_items   int;
  v_deleted_batches int;
  v_deleted_profiles int;
begin
  -- Collect all test batch IDs (TEST-200K- serials)
  select array_agg(distinct stock_in_batch_id) into v_batch_ids
  from public.serial_numbers
  where serial_number like 'TEST-200K-%';

  raise notice 'Found % test batches to clean up', coalesce(array_length(v_batch_ids, 1), 0);

  -- Delete stock_in_items linked to those batches
  delete from public.stock_in_items
  where batch_id = any(coalesce(v_batch_ids, '{}'::uuid[]));
  GET DIAGNOSTICS v_deleted_items = ROW_COUNT;
  raise notice 'Deleted % stock_in_items', v_deleted_items;

  -- Delete serial_numbers
  delete from public.serial_numbers
  where serial_number like 'TEST-200K-%';
  GET DIAGNOSTICS v_deleted_serials = ROW_COUNT;
  raise notice 'Deleted % serial_numbers', v_deleted_serials;

  -- Delete test batches
  delete from public.stock_in_batches
  where id = any(coalesce(v_batch_ids, '{}'::uuid[]));
  GET DIAGNOSTICS v_deleted_batches = ROW_COUNT;
  raise notice 'Deleted % stock_in_batches', v_deleted_batches;

  -- Delete test profiles
  delete from public.profiles
  where email like 'test-user-%@test.local';
  GET DIAGNOSTICS v_deleted_profiles = ROW_COUNT;
  raise notice 'Deleted % test profiles', v_deleted_profiles;

  raise notice 'Cleanup complete.';
end;
$$;
`;

const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
  method: "POST",
  headers: { Authorization: `Bearer ${API_TOKEN}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query: SQL }),
});
const text = await res.text();
console.log("Status:", res.status);
console.log("Response:", text);
