alter table if exists public.app_users
  add column if not exists is_online boolean not null default true;

update public.app_users
set is_online = true
where is_online is null;

do $$
begin
  if exists(select 1 from pg_publication where pubname = 'supabase_realtime')
     and to_regclass('public.app_users') is not null then
    begin
      alter publication supabase_realtime add table public.app_users;
    exception when duplicate_object then
      null;
    end;
  end if;
end $$;
