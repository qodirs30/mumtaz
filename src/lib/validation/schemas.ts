
import { z } from 'zod';

// Schema untuk Item Transaksi POS
const POSItemSchema = z.object({
  item_id: z.string().uuid(),
  qty: z.number().positive(),
  unit_price: z.number().nonnegative(),
  discount: z.number().default(0),
  tax_rate: z.number().default(0),
});

// Schema untuk Payload POS
export const POSPayloadSchema = z.object({
  customer_id: z.string().uuid().optional(),
  items: z.array(POSItemSchema).min(1),
  payment_method: z.enum(['cash', 'transfer', 'qrish', 'credit']),
  total_amount: z.number().nonnegative(),
  paid_amount: z.number().nonnegative(),
  change_amount: z.number().default(0),
  // Field pendukung untuk atomic RPC
  cash_account_id: z.string().uuid(),
  revenue_account_id: z.string().uuid(),
  inventory_account_id: z.string().uuid(),
  cogs_account_id: z.string().uuid(),
});

// Schema untuk Payload Biaya (Expense)
export const ExpensePayloadSchema = z.object({
  account_id: z.string().uuid(), // Akun Kas/Bank yang keluar
  expense_account_id: z.string().uuid(), // Akun Kategori Biaya
  amount: z.number().positive(),
  memo: z.string(),
  date: z.string().datetime(),
});

// Main AI Draft Action Schema
export const DraftActionSchema = z.object({
  action_type: z.enum(['POS_TRANSACTION', 'EXPENSE', 'JOURNAL_MANUAL', 'STOCK_ADJUSTMENT']),
  payload: z.any(), // Akan divalidasi lebih spesifik berdasarkan action_type di service layer
  idempotency_key: z.string(),
});
