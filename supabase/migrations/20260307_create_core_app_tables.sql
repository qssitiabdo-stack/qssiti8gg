create table if not exists public.app_users (
  id text primary key,
  name text not null,
  email text not null unique,
  password text,
  phone text,
  avatar text,
  role text not null check (role in ('client', 'barber')),
  is_online boolean not null default true,
  city text,
  district text,
  bio text,
  location_latitude double precision,
  location_longitude double precision,
  location_accuracy double precision,
  location_captured_at timestamptz,
  location_permission_status text check (location_permission_status in ('granted', 'denied', 'undetermined')),
  notifications_enabled boolean not null default true,
  notify_booking_updates boolean not null default true,
  notify_reminders boolean not null default true,
  notify_messages boolean not null default true,
  notify_promotions boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.app_bookings (
  id text primary key,
  client_id text not null,
  barber_id text not null,
  service_id text not null,
  date text not null,
  time text not null,
  status text not null check (status in ('pending', 'confirmed', 'completed', 'canceled')),
  notes text,
  total_price numeric not null,
  duration integer not null,
  created_at timestamptz not null default now(),
  barber_name text not null,
  barber_avatar text,
  client_name text not null,
  client_avatar text,
  service_name text not null,
  barber_location text not null
);

create table if not exists public.app_notifications (
  id text primary key,
  user_id text not null,
  kind text not null,
  title text not null,
  body text not null,
  created_at timestamptz not null default now(),
  is_read boolean not null default false,
  booking_id text
);

create table if not exists public.app_favorites (
  user_id text not null,
  barber_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, barber_id)
);

create index if not exists app_bookings_client_id_idx on public.app_bookings (client_id);
create index if not exists app_bookings_barber_id_idx on public.app_bookings (barber_id);
create index if not exists app_bookings_status_idx on public.app_bookings (status);
create index if not exists app_notifications_user_id_idx on public.app_notifications (user_id);
create index if not exists app_notifications_booking_id_idx on public.app_notifications (booking_id);
create index if not exists app_favorites_user_id_idx on public.app_favorites (user_id);
create index if not exists app_favorites_barber_id_idx on public.app_favorites (barber_id);

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.app_users to anon, authenticated, service_role;
grant select, insert, update, delete on public.app_bookings to anon, authenticated, service_role;
grant select, insert, update, delete on public.app_notifications to anon, authenticated, service_role;
grant select, insert, update, delete on public.app_favorites to anon, authenticated, service_role;

alter table public.app_users enable row level security;
alter table public.app_bookings enable row level security;
alter table public.app_notifications enable row level security;
alter table public.app_favorites enable row level security;

drop policy if exists app_users_open_access on public.app_users;
create policy app_users_open_access
on public.app_users
for all
using (true)
with check (true);

drop policy if exists app_bookings_open_access on public.app_bookings;
create policy app_bookings_open_access
on public.app_bookings
for all
using (true)
with check (true);

drop policy if exists app_notifications_open_access on public.app_notifications;
create policy app_notifications_open_access
on public.app_notifications
for all
using (true)
with check (true);

drop policy if exists app_favorites_open_access on public.app_favorites;
create policy app_favorites_open_access
on public.app_favorites
for all
using (true)
with check (true);

do $$
begin
  if exists(select 1 from pg_publication where pubname = 'supabase_realtime') then
    if to_regclass('public.app_users') is not null then
      begin
        alter publication supabase_realtime add table public.app_users;
      exception when duplicate_object then null;
      end;
    end if;

    if to_regclass('public.app_bookings') is not null then
      begin
        alter publication supabase_realtime add table public.app_bookings;
      exception when duplicate_object then null;
      end;
    end if;

    if to_regclass('public.app_notifications') is not null then
      begin
        alter publication supabase_realtime add table public.app_notifications;
      exception when duplicate_object then null;
      end;
    end if;
  end if;
end $$;
