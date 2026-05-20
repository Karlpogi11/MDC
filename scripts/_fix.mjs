const sql = `
create or replace function public.transition_transfer_status(
  p_transfer_id uuid,
  p_new_status  text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_status text;
  v_role           text;
begin
  v_role := get_my_claim_role();

  select status into v_current_status
  from public.transfers
  where id = p_transfer_id;

  if not found then
    raise exception 'Transfer not found or access denied';
  end if;

  if p_new_status not in ('packed','in_transit','received','cancelled') then
    raise exception 'Invalid status: %', p_new_status;
  end if;

  -- State machine
  if not (
    (v_current_status = 'draft'      and p_new_status in ('packed','cancelled'))    or
    (v_current_status = 'packed'     and p_new_status in ('in_transit','cancelled')) or
    (v_current_status = 'in_transit' and p_new_status in ('received','cancelled'))
  ) then
    raise exception 'Invalid transition: % → %', v_current_status, p_new_status;
  end if;

  -- Role gate
  if v_role not in ('system_admin','dc_admin') then
    if p_new_status = 'received' then
      raise exception 'Only dc_admin can mark a transfer as received';
    end if;
    if p_new_status = 'cancelled' and v_current_status != 'draft' then
      raise exception 'Only dc_admin can cancel a transfer that is already packed or in transit';
    end if;
  end if;

  update public.transfers
  set
    status    = p_new_status,
    packed_at = case when p_new_status = 'packed' then now() else packed_at end,
    updated_at = now()
  where id = p_transfer_id;
end;
$$;

grant execute on function public.transition_transfer_status(uuid, text) to authenticated;
`;

const res = await fetch("https://api.supabase.com/v1/projects/ldgzyabotayrmkgyjbvp/database/query", {
  method: "POST",
  headers: {
    "Authorization": "Bearer sbp_9dc32348ee5c87ca6bdb6445dedddc4b54c76cea",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ query: sql }),
});
const text = await res.text();
console.log(res.status, text);
