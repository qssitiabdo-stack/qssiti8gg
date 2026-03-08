create table if not exists public.app_services (
  id text primary key,
  barber_id text not null,
  name text not null,
  description text,
  duration integer not null check (duration > 0),
  price numeric not null check (price > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists app_services_barber_id_idx
  on public.app_services (barber_id);
create index if not exists app_services_created_at_idx
  on public.app_services (created_at desc);

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.app_services to anon, authenticated, service_role;

alter table public.app_services enable row level security;

drop policy if exists app_services_open_access on public.app_services;
create policy app_services_open_access
on public.app_services
for all
using (true)
with check (true);

do $$
begin
  if exists(select 1 from pg_publication where pubname = 'supabase_realtime')
     and to_regclass('public.app_services') is not null then
    begin
      alter publication supabase_realtime add table public.app_services;
    exception when duplicate_object then
      null;
    end;
  end if;
end $$;
