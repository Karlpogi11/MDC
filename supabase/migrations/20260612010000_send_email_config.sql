insert into public.app_config (key, value)
values ('send_email_on_dispatch', 'true')
on conflict (key) do nothing;
