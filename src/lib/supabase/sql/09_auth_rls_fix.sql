begin;
-- 1. Hilangkan infinite recursion RLS pada workspace_members, workspaces, coa_accounts, pos_shifts
drop policy if exists "Users can view members of their workspace" on public.workspace_members;
create policy "Users can view members of their workspace" on public.workspace_members
  for select to authenticated
  using (user_id = auth.uid() or workspace_id in (select id from public.catalog_scope()));

drop policy if exists "Users can view their workspaces" on public.workspaces;
create policy "Users can view their workspaces" on public.workspaces
  for select to authenticated
  using (id in (select id from public.catalog_scope()));

drop policy if exists "Users can view COA" on public.coa_accounts;
create policy "Users can view COA" on public.coa_accounts
  for select to authenticated
  using (workspace_id in (select id from public.catalog_scope()));

drop policy if exists "Users can view POS shifts" on public.pos_shifts;
create policy "Users can view POS shifts" on public.pos_shifts
  for select to authenticated
  using (workspace_id in (select id from public.catalog_scope()));

create policy "Cashier admin owner can open POS shifts" on public.pos_shifts
  for insert to authenticated
  with check (workspace_id in (select id from public.catalog_scope() where role in ('owner', 'admin', 'cashier')));

create policy "Cashier admin owner can update POS shifts" on public.pos_shifts
  for update to authenticated
  using (workspace_id in (select id from public.catalog_scope() where role in ('owner', 'admin', 'cashier')))
  with check (workspace_id in (select id from public.catalog_scope() where role in ('owner', 'admin', 'cashier')));

-- 2. Hilangkan recursion pada journals, journal_lines, ai_draft_actions
drop policy if exists "Users can view journals" on public.journals;
create policy "Users can view journals" on public.journals
  for select to authenticated
  using (workspace_id in (select id from public.catalog_scope()));

drop policy if exists "Users can view journal lines" on public.journal_lines;
create policy "Users can view journal lines" on public.journal_lines
  for select to authenticated
  using (journal_id in (select id from public.journals));

drop policy if exists "Users can view AI drafts" on public.ai_draft_actions;
create policy "Users can view AI drafts" on public.ai_draft_actions
  for select to authenticated
  using (workspace_id in (select id from public.catalog_scope()));

-- 3. Seed workspace utama 'mumtaz' + profil awal jika belum ada
insert into public.workspaces (slug, name)
values ('mumtaz', 'Mumtaz')
on conflict (slug) do nothing;

insert into public.store_profiles (workspace_id, name, address, paper_mm)
select id, 'Toko Mumtaz', '', 58
from public.workspaces
where slug = 'mumtaz'
on conflict (workspace_id) do nothing;

commit;
