begin;
alter table public.journals drop constraint if exists journals_source_type_check;
alter table public.journals add constraint journals_source_type_check
  check (source_type in ('pos_sale', 'purchase', 'expense', 'non_operating', 'manual'));
notify pgrst, 'reload schema';
commit;
