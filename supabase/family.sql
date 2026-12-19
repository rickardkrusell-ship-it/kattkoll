begin;
-- Each version holds one profile and its diary. Compare version on every update.
create table public.cat_books (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users on delete cascade,
 version integer not null default 1,
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<4000000),
 unique(id, owner_id)
);
create table public.cat_readers (
 cat_id uuid not null,
 owner_id uuid not null,
 reader_id uuid not null references auth.users on delete cascade,
 email text not null,
 primary key(cat_id,reader_id),
 foreign key(cat_id,owner_id) references public.cat_books(id,owner_id) on delete cascade
);
alter table public.cat_books enable row level security;
alter table public.cat_readers enable row level security;
revoke all on public.cat_books,public.cat_readers from public,anon,authenticated;
grant select,insert,update(data,version) on public.cat_books to authenticated;
grant select,delete on public.cat_readers to authenticated;

create policy manage_books on public.cat_books for all to authenticated
 using (owner_id=auth.uid()) with check(owner_id=auth.uid());
create policy see_access on public.cat_readers for select to authenticated
 using (owner_id=auth.uid() or reader_id=auth.uid());
create policy revoke_access on public.cat_readers for delete to authenticated
 using (owner_id=auth.uid() or reader_id=auth.uid());
create policy read_shared on public.cat_books for select to authenticated
 using (exists(select 1 from public.cat_readers r where r.cat_id=id and r.reader_id=auth.uid()));

-- Resolve a verified account only after checking ownership. Never accept a client-supplied owner.
create function public.share_cat(book_id uuid, recipient text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.cat_books b where b.id=book_id and b.owner_id=auth.uid()) then return false; end if;
 insert into public.cat_readers(cat_id,owner_id,reader_id,email)
 select book_id,auth.uid(),u.id,u.email from auth.users u
 where lower(u.email)=lower(trim(recipient)) and u.email_confirmed_at is not null
 and u.id<>auth.uid() and u.deleted_at is null
 on conflict do nothing;
 return found;
end $$;
revoke all on function public.share_cat(uuid,text) from public,anon;
grant execute on function public.share_cat(uuid,text) to authenticated;
commit;
