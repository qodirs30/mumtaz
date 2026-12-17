begin;
create or replace function public.expense_update_v1(
  p_workspace uuid,
  p_journal uuid,
  p_kind text,
  p_memo text,
  p_amount numeric
) returns void language plpgsql security definer set search_path='' as $$
declare
  debit_account uuid;
  bank uuid;
begin
  perform 1 from public.workspace_members
  where workspace_id = p_workspace and user_id = auth.uid() and role in ('owner', 'admin') for share;
  if not found then
    raise insufficient_privilege using message = 'Hanya pemilik atau admin yang dapat mengubah pengeluaran.';
  end if;

  if p_journal is null
    or p_kind is null
    or p_kind not in ('expense', 'non_operating')
    or coalesce(length(trim(p_memo)), 0) not between 1 and 250
    or p_amount is null
    or not (p_amount > 0 and p_amount < 1e17 and trunc(p_amount) = p_amount)
  then
    raise invalid_parameter_value using message = 'Periksa kategori, keterangan, dan nominal rupiah.';
  end if;

  perform 1 from public.journals
  where id = p_journal and workspace_id = p_workspace and source_type in ('expense', 'non_operating')
  for update;
  if not found then
    raise invalid_parameter_value using message = 'Catatan pengeluaran tidak ditemukan atau tidak dapat diubah.';
  end if;

  select id into bank
  from public.coa_accounts
  where workspace_id = p_workspace and code = '1-1100' and category = 'asset' and is_cash_bank and is_active
  for share;

  select id into debit_account
  from public.coa_accounts
  where workspace_id = p_workspace and not is_cash_bank and is_active
    and (
      (p_kind = 'expense' and code = '6-1000' and category = 'expense')
      or (p_kind = 'non_operating' and code = '6-2000' and category = 'expense')
    )
  for share;

  if debit_account is null or bank is null then
    raise check_violation using message = 'Akun pengeluaran atau bank operasional tidak aktif.';
  end if;

  update public.journals
  set source_type = p_kind, memo = trim(p_memo)
  where id = p_journal and workspace_id = p_workspace;

  delete from public.journal_lines where journal_id = p_journal;
  insert into public.journal_lines(journal_id, account_id, debit, credit)
  values (p_journal, debit_account, p_amount, 0), (p_journal, bank, 0, p_amount);
end $$;

create or replace function public.expense_delete_v1(
  p_workspace uuid,
  p_journal uuid
) returns void language plpgsql security definer set search_path='' as $$
begin
  perform 1 from public.workspace_members
  where workspace_id = p_workspace and user_id = auth.uid() and role in ('owner', 'admin') for share;
  if not found then
    raise insufficient_privilege using message = 'Hanya pemilik atau admin yang dapat menghapus pengeluaran.';
  end if;

  perform 1 from public.journals
  where id = p_journal and workspace_id = p_workspace and source_type in ('expense', 'non_operating')
  for update;
  if not found then
    raise invalid_parameter_value using message = 'Catatan pengeluaran tidak ditemukan atau tidak dapat dihapus.';
  end if;

  delete from public.journal_lines where journal_id = p_journal;
  delete from public.journals where id = p_journal and workspace_id = p_workspace;
end $$;

revoke all on function public.expense_update_v1(uuid, uuid, text, text, numeric) from public, anon;
grant execute on function public.expense_update_v1(uuid, uuid, text, text, numeric) to authenticated;

revoke all on function public.expense_delete_v1(uuid, uuid) from public, anon;
grant execute on function public.expense_delete_v1(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
