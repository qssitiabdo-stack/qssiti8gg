alter table if exists public.app_bookings
  add column if not exists payment_method text not null default 'cash',
  add column if not exists payment_status text not null default 'pending',
  add column if not exists payment_card_brand text,
  add column if not exists payment_card_last4 text,
  add column if not exists payment_paid_at timestamptz;

do $$
begin
  if to_regclass('public.app_bookings') is null then
    return;
  end if;

  begin
    alter table public.app_bookings
      add constraint app_bookings_payment_method_check
      check (payment_method in ('cash', 'card'));
  exception when duplicate_object then
    null;
  end;

  begin
    alter table public.app_bookings
      add constraint app_bookings_payment_status_check
      check (payment_status in ('pending', 'paid', 'failed'));
  exception when duplicate_object then
    null;
  end;
end
$$;

create index if not exists app_bookings_payment_method_idx
  on public.app_bookings (payment_method);

create index if not exists app_bookings_payment_status_idx
  on public.app_bookings (payment_status);
