
-- Enable RLS
create extension if not exists "uuid-ossp";

-- 1. Workspaces
create table workspaces (
  id uuid default uuid_generate_v4() primary key,
  slug text unique not null,
  name text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Workspace Members (Relasi User ke Workspace)
create table workspace_members (
  id uuid default uuid_generate_v4() primary key,
  workspace_id uuid references workspaces(id) on delete cascade,
  user_id uuid not null, -- Sesuai auth.users di Supabase
  role text check (role in ('owner', 'admin', 'cashier', 'staff')) default 'staff',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(workspace_id, user_id)
);

-- 3. COA Accounts
create table coa_accounts (
  id uuid default uuid_generate_v4() primary key,
  workspace_id uuid references workspaces(id) on delete cascade,
  code text not null,
  name text not null,
  category text check (category in ('asset', 'liability', 'equity', 'revenue', 'expense')),
  is_system_account boolean default false,
  is_cash_bank boolean default false,
  is_active boolean default true,
  unique(workspace_id, code)
);

-- 4. POS Shifts
create table pos_shifts (
  id uuid default uuid_generate_v4() primary key,
  workspace_id uuid references workspaces(id) on delete cascade,
  shift_code text not null,
  cashier_name text not null,
  opened_at timestamp with time zone default timezone('utc'::text, now()) not null,
  closed_at timestamp with time zone,
  opening_cash numeric(19, 2) default 0,
  expected_cash numeric(19, 2),
  counted_cash numeric(19, 2),
  variance_amount numeric(19, 2),
  status text check (status in ('open', 'closed')) default 'open'
);

-- RLS Policies
alter table workspaces enable row level security;
alter table workspace_members enable row level security;
alter table coa_accounts enable row level security;
alter table pos_shifts enable row level security;

-- Policies
create policy "Users can view members of their workspace" on workspace_members
  for select using (workspace_id in (select workspace_id from workspace_members where user_id = auth.uid()));

create policy "Users can view their workspaces" on workspaces
  for select using (id in (select workspace_id from workspace_members where user_id = auth.uid()));

create policy "Users can view COA" on coa_accounts
  for select using (workspace_id in (select workspace_id from workspace_members where user_id = auth.uid()));

create policy "Users can view POS shifts" on pos_shifts
  for select using (workspace_id in (select workspace_id from workspace_members where user_id = auth.uid()));
