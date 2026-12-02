
import { JournalLine } from '../../types/erp';

/**
 * Validasi apakah jurnal seimbang (Total Debit == Total Kredit).
 * Menggunakan perbandingan presisi untuk menghindari error floating point.
 */
export const validateJournal = (lines: Partial<JournalLine>[]): boolean => {
  if (!Array.isArray(lines) || lines.length < 2) return false;
  let totalDebit = 0;
  let totalCredit = 0;
  for (const line of lines) {
    if (!line) return false;
    const { debit = 0, credit = 0 } = line;
    if (!Number.isSafeInteger(debit) || !Number.isSafeInteger(credit)) return false;
    if (debit < 0 || credit < 0 || (debit === 0) === (credit === 0)) return false;
    totalDebit += debit;
    totalCredit += credit;
    if (!Number.isSafeInteger(totalDebit) || !Number.isSafeInteger(totalCredit)) return false;
  }
  return totalDebit === totalCredit;
};

/**
 * Interface untuk ringkasan transaksi sebelum diposting
 */
export interface JournalEntryDraft {
  journal_no?: string;
  txn_date: string;
  memo: string;
  lines: JournalLine[];
}
