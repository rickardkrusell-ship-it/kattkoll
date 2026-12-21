begin;
create table if not exists public.daily_events (
  day date not null,
  event text not null check(length(event)<=90),
  total bigint not null default 1,
  primary key (day,event)
);
alter table public.daily_events enable row level security;
revoke all on public.daily_events from public, anon, authenticated;
grant select,insert,update on public.daily_events to service_role;

create or replace function public.count_event(p_event text)
returns void language sql security invoker set search_path='' as $$
  insert into public.daily_events as d(day,event)
  values ((statement_timestamp() at time zone 'Europe/Stockholm')::date,p_event)
  on conflict(day,event) do update set total=d.total+1;
$$;
revoke all on function public.count_event(text) from public, anon, authenticated;
grant execute on function public.count_event(text) to service_role;
commit;
