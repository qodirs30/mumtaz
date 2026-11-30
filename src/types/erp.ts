
export type Workspace = {
  id: string;
  slug: string;
  name: string;
  created_at: string;
};

export type WorkspaceMember = {
  id: string;
  workspace_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'cashier' | 'staff';
};

export type COAAccount = {
  id: string;
  workspace_id: string;
  code: string;
  name: string;
  category: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  is_system_account: boolean;
  is_cash_bank: boolean;
  is_active: boolean;
};

export type Journal = {
  id: string;
  workspace_id: string;
  journal_no: string;
  txn_date: string;
  source_type: 'pos_sale' | 'purchase' | 'expense' | 'manual';
  source_id?: string;
  memo: string;
  status: 'draft' | 'posted';
};

export type JournalLine = {
  id: string;
  journal_id: string;
  account_id: string;
  debit: number;
  credit: number;
};

export type Item = {
  id: string;
  workspace_id: string;
  sku: string;
  barcode?: string;
  name: string;
  kind: 'goods' | 'service';
  track_stock: boolean;
  cost_price: number;
  sell_price: number;
};

export type StockMovement = {
  id: string;
  item_id: string;
  qty_delta: number;
  unit_cost: number;
  ref_type: string;
  ref_id: string;
  created_at: string;
};

export type POSShift = {
  id: string;
  workspace_id: string;
  shift_code: string;
  cashier_name: string;
  opened_at: string;
  closed_at?: string;
  opening_cash: number;
  expected_cash?: number;
  counted_cash?: number;
  variance_amount?: number;
  status: 'open' | 'closed';
};

export type AIDraftAction = {
  id: string;
  workspace_id: string;
  status: 'pending' | 'approved' | 'rejected' | 'executed';
  action_type: 'POS_TRANSACTION' | 'EXPENSE' | 'JOURNAL_MANUAL' | 'STOCK_ADJUSTMENT';
  payload: any;
  idempotency_key: string;
};

