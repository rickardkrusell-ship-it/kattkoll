begin;
create table if not exists public.ai_quota (
  day date not null,
  bucket text not null,
  used smallint not null check (used between 1 and 3),
  primary key (day, bucket)
);
alter table public.ai_quota enable row level security;
revoke all on public.ai_quota from public, anon, authenticated;
grant select,insert,update,delete on public.ai_quota to service_role;

-- A single conditional upsert serializes competing requests for the last slot.
create or replace function public.ai_allowance(p_bucket text, p_consume boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  today date := (statement_timestamp() at time zone 'Europe/Stockholm')::date;
  count_used integer;
  accepted boolean := true;
begin
  if p_consume then
    delete from public.ai_quota where day < today;
    insert into public.ai_quota as q (day,bucket,used) values(today,p_bucket,1)
    on conflict (day,bucket) do update set used=q.used+1 where q.used<3
    returning used into count_used;
    if not found then
      accepted := false;
      count_used := 3;
    end if;
  else
    select used into count_used from public.ai_quota where day=today and bucket=p_bucket;
  end if;
  return jsonb_build_object('remaining',3-coalesce(count_used,0),'accepted',accepted,'day',today);
end $$;
revoke all on function public.ai_allowance(text,boolean) from public, anon, authenticated;
grant execute on function public.ai_allowance(text,boolean) to service_role;
commit;
