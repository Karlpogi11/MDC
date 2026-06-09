const PROJECT_REF = "ldgzyabotayrmkgyjbvp";
const API_TOKEN = "sbp_9dc32348ee5c87ca6bdb6445dedddc4b54c76cea";
const TOTAL = 200000;
const CHUNK_SIZE = 10000;
const CHUNKS = TOTAL / CHUNK_SIZE;

async function runSQL(sql) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${API_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  if (res.status >= 300) throw new Error(`SQL error (${res.status}): ${text}`);
  return text;
}

// Phase 1: create batch, get its ID, disable audit triggers, fetch parts+site meta
console.log("Phase 1: Creating batch & disabling audit triggers...");
const setupSQL = `
set local statement_timeout = '120s';
insert into public.stock_in_batches
  (source_type, source_file_name, imported_by, total_rows, success_rows, failed_rows)
select 'manual', 'test_200k_auto.csv', id, ${TOTAL}, 0, 0
from public.profiles limit 1
returning id;
`;
const setupRes = await runSQL(setupSQL);
const idMatch = setupRes.match(/"id":"([a-f0-9-]+)"/);
if (!idMatch) throw new Error("Could not get batch ID: " + setupRes);
const BATCH_ID = idMatch[1];
console.log("Batch ID:", BATCH_ID);

// Disable triggers
await runSQL(`set local statement_timeout = '30s'; alter table public.serial_numbers disable trigger trg_audit_serial_numbers; alter table public.serial_numbers disable trigger trg_audit_serial_stock_in;`);

// Get part IDs and DC site
const metaSQL = `select (select jsonb_agg(id order by id) from public.parts where is_active = true)::text as parts, (select id::text from public.sites where is_dc = true limit 1) as dc_site;`;
const metaRes = await runSQL(metaSQL);
const meta = JSON.parse(metaRes);
const PARTS = JSON.parse(meta[0].parts);
const DC_SITE = meta[0].dc_site;
const NUM_PARTS = PARTS.length;
console.log(`Using ${NUM_PARTS} parts, DC site: ${DC_SITE}`);

// Phase 2: insert in chunks
console.log(`Phase 2: Inserting ${TOTAL.toLocaleString()} serials...`);
const startTime = Date.now();

const inserts = [];
for (let c = 0; c < CHUNKS; c++) {
  const start = c * CHUNK_SIZE + 1;
  const end = (c + 1) * CHUNK_SIZE;
  const partId = PARTS[c % NUM_PARTS];
  const chunkSQL = `
set local statement_timeout = '120s';
insert into public.serial_numbers (serial_number, part_id, current_site_id, status, stock_in_batch_id)
select
  'TEST-200K-' || lpad(s.i::text, 8, '0'),
  '${partId}'::uuid,
  '${DC_SITE}'::uuid,
  'in_stock'::text,
  '${BATCH_ID}'::uuid
from generate_series(${start}, ${end}) s(i)
on conflict (serial_number) do nothing;
`;
  inserts.push(runSQL(chunkSQL));

  // Run in batches of 5 concurrent requests
  if (inserts.length >= 5 || c === CHUNKS - 1) {
    await Promise.all(inserts);
    inserts.length = 0;
    const done = (c + 1) * CHUNK_SIZE;
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`  ${done.toLocaleString()} / ${TOTAL.toLocaleString()} rows (${elapsed}s)`);
  }
}

// Phase 3: Re-enable triggers & update batch count
console.log("Phase 3: Re-enabling triggers & finalizing...");
await runSQL(`
alter table public.serial_numbers enable trigger trg_audit_serial_numbers;
alter table public.serial_numbers enable trigger trg_audit_serial_stock_in;
update public.stock_in_batches
set success_rows = (select count(*) from public.serial_numbers where stock_in_batch_id = '${BATCH_ID}'::uuid)
where id = '${BATCH_ID}'::uuid;
`);

const totalTime = ((Date.now() - startTime) / 1000).toFixed(1);
console.log(`DONE - Batch: ${BATCH_ID}, Total time: ${totalTime}s`);
