create table if not exists public.barber_live_locations (
  booking_id text primary key,
  barber_id text not null,
  client_id text not null,
  latitude double precision not null,
  longitude double precision not null,
  accuracy double precision,
  heading double precision,
  speed double precision,
  updated_at timestamptz not null default now()
);

create index if not exists barber_live_locations_barber_id_idx
  on public.barber_live_locations (barber_id);

create index if not exists barber_live_locations_client_id_idx
  on public.barber_live_locations (client_id);

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.barber_live_locations to anon, authenticated, service_role;

alter table public.barber_live_locations enable row level security;

drop policy if exists barber_live_locations_open_access on public.barber_live_locations;
create policy barber_live_locations_open_access
on public.barber_live_locations
for all
using (true)
with check (true);

do $$
begin
  if exists(select 1 from pg_publication where pubname = 'supabase_realtime')
     and to_regclass('public.barber_live_locations') is not null then
    begin
      alter publication supabase_realtime add table public.barber_live_locations;
    exception when duplicate_object then
      null;
    end;
  end if;
end $$;
