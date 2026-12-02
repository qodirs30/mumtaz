begin;
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (name ~ '[^[:space:]]'),
  contact text, email text, phone text, npwp text, address text, bank_account text, notes text
);
create index suppliers_workspace_name_idx on public.suppliers(workspace_id, name, id);
alter table public.suppliers enable row level security;
revoke all on public.suppliers from public, anon, authenticated;
grant select, insert(workspace_id,name,contact,email,phone,npwp,address,bank_account,notes) on public.suppliers to authenticated;

-- The base workspace_members SELECT policy references itself. Read only the
-- caller's membership here rather than changing policies for other modules.
create schema supplier_private;
revoke all on schema supplier_private from public, anon, authenticated;
grant usage on schema supplier_private to authenticated;
create function supplier_private.workspaces() returns table(id uuid, slug text)
language sql stable security definer set search_path = '' as $$
  select w.id, w.slug from public.workspace_members m join public.workspaces w on w.id=m.workspace_id
  where m.user_id=(select auth.uid())
$$;
revoke all on function supplier_private.workspaces() from public, anon;
grant execute on function supplier_private.workspaces() to authenticated;
create function public.supplier_workspace(workspace_slug text) returns uuid
language sql stable security invoker set search_path = '' as $$
  select id from supplier_private.workspaces() where slug=workspace_slug
$$;
revoke all on function public.supplier_workspace(text) from public, anon;
grant execute on function public.supplier_workspace(text) to authenticated;
create policy supplier_read on public.suppliers for select to authenticated
using (workspace_id in (select id from supplier_private.workspaces()));
create policy supplier_create on public.suppliers for insert to authenticated
with check (workspace_id in (select id from supplier_private.workspaces()));
commit;
