-- Exact profile count RPC — bypasses PostgREST window-function overhead
-- for the Users page count. Uses a simple SELECT count(*) which is fast
-- even on large tables.
create or replace function public.exact_profile_count()
returns bigint
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if public.get_my_role() not in ('system_admin', 'dc_admin') then
    return 0;
  end if;
  return (select count(*) from public.profiles);
end;
$$;

grant execute on function public.exact_profile_count() to authenticated;
revoke execute on function public.exact_profile_count() from anon, public;
