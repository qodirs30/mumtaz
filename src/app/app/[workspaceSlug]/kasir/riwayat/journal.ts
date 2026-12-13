export type Posting = {
  account_id: string; debit: number; credit: number;
  coa_accounts: {name:string; category:string} | null;
};
export type Journal = {id:string; journal_no:string; txn_date:string; memo:string|null; journal_lines:Posting[]};

export function journalRevenue(lines: Posting[]) {
  let cents = 0, found = false;
  for (const line of lines) {
    if (!line.coa_accounts?.category) return null;
    if (line.coa_accounts.category !== 'revenue') continue;
    if (!Number.isFinite(line.debit) || !Number.isFinite(line.credit)) return null;
    cents += Math.round(line.credit * 100) - Math.round(line.debit * 100);
    found = true;
  }
  return found && Number.isSafeInteger(cents) ? cents / 100 : null;
}
