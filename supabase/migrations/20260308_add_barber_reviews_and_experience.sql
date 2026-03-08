alter table if exists public.app_users
  add column if not exists years_experience integer,
  add column if not exists rating_avg numeric(3,2),
  add column if not exists review_count integer;

update public.app_users
set
  years_experience = coalesce(years_experience, 5),
  rating_avg = coalesce(rating_avg, 4.6),
  review_count = coalesce(review_count, 0)
where role = 'barber';

create table if not exists public.app_reviews (
  id text primary key,
  booking_id text not null unique,
  barber_id text not null,
  client_id text not null,
  client_name text not null,
  client_avatar text,
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text,
  created_at timestamptz not null default now()
);

create index if not exists app_reviews_barber_id_idx on public.app_reviews (barber_id);
create index if not exists app_reviews_client_id_idx on public.app_reviews (client_id);
create index if not exists app_reviews_booking_id_idx on public.app_reviews (booking_id);

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.app_reviews to anon, authenticated, service_role;

alter table public.app_reviews enable row level security;

drop policy if exists app_reviews_open_access on public.app_reviews;
create policy app_reviews_open_access
on public.app_reviews
for all
using (true)
with check (true);

do $$
begin
  if exists(select 1 from pg_publication where pubname = 'supabase_realtime')
     and to_regclass('public.app_reviews') is not null then
    begin
      alter publication supabase_realtime add table public.app_reviews;
    exception when duplicate_object then
      null;
    end;
  end if;
end $$;
