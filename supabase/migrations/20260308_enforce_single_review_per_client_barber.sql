with ranked as (
  select
    id,
    row_number() over (
      partition by client_id, barber_id
      order by created_at desc, id desc
    ) as rn
  from public.app_reviews
)
delete from public.app_reviews r
using ranked d
where r.id = d.id
  and d.rn > 1;

create unique index if not exists app_reviews_client_barber_unique_idx
  on public.app_reviews (client_id, barber_id);
