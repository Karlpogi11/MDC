const PROJECT_REF = "ldgzyabotayrmkgyjbvp";
const API_TOKEN = "sbp_9dc32348ee5c87ca6bdb6445dedddc4b54c76cea";
const TOTAL = 500000;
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

// Phase 1: Drop FK constraint so we can insert profiles without auth.users
console.log("Phase 1: Dropping FK constraint profiles.id -> auth.users...");
await runSQL(`alter table public.profiles drop constraint if exists profiles_id_fkey;`);
console.log("  FK dropped.");

// Phase 2: Get a reference profile for roles to cycle through
const ROLES = ["dc_operator", "dc_operator", "dc_operator", "dc_viewer", "dc_admin"];

// Phase 3: Insert in chunks
console.log(`Phase 2: Inserting ${TOTAL.toLocaleString()} test profiles...`);
const startTime = Date.now();
const inserts = [];
for (let c = 0; c < CHUNKS; c++) {
  const start = c * CHUNK_SIZE + 1;
  const end = (c + 1) * CHUNK_SIZE;
  const chunkSQL = `
set local statement_timeout = '120s';
insert into public.profiles (id, email, username, full_name, role, is_active)
select
  gen_random_uuid(),
  'test-user-' || lpad(s.i::text, 8, '0') || '@test.local',
  'testuser' || lpad(s.i::text, 8, '0'),
  'Test User ' || s.i::text,
  '${ROLES[c % ROLES.length]}'::text,
  true
from generate_series(${start}, ${end}) s(i)
on conflict (email) do nothing;
`;
  inserts.push(runSQL(chunkSQL));

  if (inserts.length >= 5 || c === CHUNKS - 1) {
    await Promise.all(inserts);
    inserts.length = 0;
    const done = (c + 1) * CHUNK_SIZE;
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`  ${done.toLocaleString()} / ${TOTAL.toLocaleString()} rows (${elapsed}s)`);
  }
}

const totalTime = ((Date.now() - startTime) / 1000).toFixed(1);
console.log(`DONE - ${TOTAL.toLocaleString()} test profiles created in ${totalTime}s`);
console.log("Note: FK constraint profiles.id -> auth.users was dropped so test profiles can exist without real auth users.");
