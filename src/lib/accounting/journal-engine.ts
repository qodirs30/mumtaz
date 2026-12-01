
import { JournalLine } from '../../types/erp';

/**
 * Validasi apakah jurnal seimbang (Total Debit == Total Kredit).
 * Menggunakan perbandingan presisi untuk menghindari error floating point.
 */
export const validateJournal = (lines: Partial<JournalLine>[]): boolean => {
  if (lines.length === 0) return false;
  
  const totalDebit = lines.reduce((sum, line) => sum + (line.debit || 0), 0);
  const totalCredit = lines.reduce((sum, line) => sum + (line.credit || 0), 0);
  
  // Menggunakan selisih sangat kecil untuk toleransi presisi numeric
  return Math.abs(totalDebit - totalCredit) < 0.000001;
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
