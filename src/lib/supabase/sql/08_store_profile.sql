begin;
-- Base membership RLS recurses. This lookup only exposes the caller's memberships.
create schema profile_private;
revoke all on schema profile_private from public;
grant usage on schema profile_private to authenticated;
create function profile_private.memberships() returns table(id uuid,slug text,name text,role text)
language sql stable security definer set search_path='' as $$
 select w.id,w.slug,w.name,m.role from public.workspace_members m join public.workspaces w on w.id=m.workspace_id where m.user_id=(select auth.uid())
$$;
revoke all on function profile_private.memberships() from public;
grant execute on function profile_private.memberships() to authenticated;
create function public.profile_workspace(workspace_slug text) returns table(id uuid,name text,role text)
language sql stable security invoker set search_path='' as $$
 select m.id,m.name,m.role from profile_private.memberships() m where m.slug=workspace_slug
$$;
revoke all on function public.profile_workspace(text) from public,anon;
grant execute on function public.profile_workspace(text) to authenticated;
create table public.store_profiles(
 workspace_id uuid primary key references public.workspaces on delete cascade,
 name text not null check(length(name)<=120 and name ~ '[^[:space:]]'), address text not null default '' check(length(address)<=500),
 paper_mm smallint not null default 58 check(paper_mm in (58,80)), logo_path text, qris_path text,
 check(logo_path ~ ('^'||workspace_id||'/logo/[0-9a-f-]{36}[.](jpg|png)$')),
 check(qris_path ~ ('^'||workspace_id||'/qris/[0-9a-f-]{36}[.](jpg|png)$'))
);
alter table public.store_profiles enable row level security;
revoke all on public.store_profiles from public,anon,authenticated;
grant select, insert, update(name,address,paper_mm,logo_path,qris_path) on public.store_profiles to authenticated;
create policy profile_read on public.store_profiles for select to authenticated using(workspace_id in(select id from profile_private.memberships()));
create policy profile_insert on public.store_profiles for insert to authenticated with check(workspace_id in(select id from profile_private.memberships() where role in ('admin','owner')));
create policy profile_update on public.store_profiles for update to authenticated using(workspace_id in(select id from profile_private.memberships() where role in ('admin','owner'))) with check(workspace_id in(select id from profile_private.memberships() where role in ('admin','owner')));
create function profile_private.guard_qris() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.qris_path is distinct from (case when tg_op='UPDATE' then old.qris_path else null end) and not exists(select from profile_private.memberships() where id=new.workspace_id and role='owner') then
 raise insufficient_privilege using message='Hanya owner dapat mengubah QRIS'; end if;
 return new;
end $$;
create trigger profile_guard before insert or update on public.store_profiles for each row execute function profile_private.guard_qris();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('store-profile','store-profile',false,5242880,array['image/png','image/jpeg']);
create policy profile_asset_read on storage.objects for select to authenticated using(bucket_id='store-profile' and split_part(name,'/',1) in(select id::text from profile_private.memberships()));
-- Immutable object names: no overwrite, move or delete permission for clients.
create policy profile_asset_upload on storage.objects for insert to authenticated with check(bucket_id='store-profile' and name ~ '^[0-9a-f-]{36}/(logo|qris)/[0-9a-f-]{36}[.](jpg|png)$' and exists(select from profile_private.memberships() m where m.id::text=split_part(storage.objects.name,'/',1) and (m.role='owner' or (m.role='admin' and split_part(storage.objects.name,'/',2)='logo'))));
commit;
