
-- Journals
create table journals (
  id uuid default uuid_generate_v4() primary key,
  workspace_id uuid references workspaces(id) on delete cascade,
  journal_no text not null,
  txn_date date not null default current_date,
  source_type text check (source_type in ('pos_sale', 'purchase', 'expense', 'manual')),
  source_id uuid,
  memo text,
  status text check (status in ('draft', 'posted')) default 'draft',
  is_reversal boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(workspace_id, journal_no)
);

-- Journal Lines
create table journal_lines (
  id uuid default uuid_generate_v4() primary key,
  journal_id uuid references journals(id) on delete cascade,
  account_id uuid references coa_accounts(id) on delete restrict,
  debit numeric(19, 2) default 0,
  credit numeric(19, 2) default 0,
  cost_center_id uuid -- optional untuk departemen/cabang
);

-- AI Draft Actions
create table ai_draft_actions (
  id uuid default uuid_generate_v4() primary key,
  workspace_id uuid references workspaces(id) on delete cascade,
  action_type text not null,
  payload_json jsonb not null,
  status text check (status in ('pending', 'approved', 'rejected', 'executed')) default 'pending',
  idempotency_key text unique not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS
alter table journals enable row level security;
alter table journal_lines enable row level security;
alter table ai_draft_actions enable row level security;

create policy "Users can view journals" on journals
  for select using (workspace_id in (select workspace_id from workspace_members where user_id = auth.uid()));

create policy "Users can view journal lines" on journal_lines
  for select using (journal_id in (select id from journals where workspace_id in (select workspace_id from workspace_members where user_id = auth.uid())));

create policy "Users can view AI drafts" on ai_draft_actions
  for select using (workspace_id in (select workspace_id from workspace_members where user_id = auth.uid()));
