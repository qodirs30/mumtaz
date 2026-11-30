
-- Items table (Catalog)
create table items (
  id uuid default uuid_generate_v4() primary key,
  workspace_id uuid references workspaces(id) on delete cascade,
  sku text not null,
  barcode text,
  name text not null,
  kind text check (kind in ('goods', 'service')) default 'goods',
  track_stock boolean default true,
  cost_price numeric(19, 2) default 0,
  avg_cost numeric(19, 2) default 0,
  sell_price numeric(19, 2) default 0,
  tax_rate numeric(5, 2) default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(workspace_id, sku)
);

-- Stock Movements
create table stock_movements (
  id uuid default uuid_generate_v4() primary key,
  item_id uuid references items(id) on delete cascade,
  qty_delta numeric(19, 2) not null,
  unit_cost numeric(19, 2) not null,
  ref_type text, -- e.g., 'pos_sale', 'purchase', 'opname'
  ref_id uuid,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS
alter table items enable row level security;
alter table stock_movements enable row level security;

create policy "Users can view items in their workspace" on items
  for select using (workspace_id in (select workspace_id from workspace_members where user_id = auth.uid()));

create policy "Users can view stock movements" on stock_movements
  for select using (item_id in (select id from items where workspace_id in (select workspace_id from workspace_members where user_id = auth.uid())));
