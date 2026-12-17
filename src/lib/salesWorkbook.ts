import Excel from 'exceljs';

type Summary = Record<'omzet' | 'hpp' | 'gross' | 'expenses' | 'net' | 'cash' | 'sales' | 'refunds', number>;
type Detail = {
  id: string;
  journal_no: string;
  txn_date: string;
  memo: string | null;
  is_reversal: boolean;
  customer_name?: string | null;
  omzet: number;
  hpp: number;
  cash: number;
};
type ExpenseRow = {
  id: string;
  txn_date: string;
  source_type: 'expense' | 'non_operating';
  memo: string | null;
  amount: number;
};

const RP_FMT = '"Rp "#,##0;-"Rp "#,##0;"Rp 0"';
const COUNT_FMT = '#,##0';
const PCT_FMT = '0.0%';
const DATE_FMT = 'dd/mm/yyyy';

const THIN_BORDER: Partial<Excel.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

const HEADER_FILL: Excel.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
const ZEBRA_FILL: Excel.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
const TOTAL_FILL: Excel.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
const REFUND_FILL: Excel.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF1F2' } };

function styleBanner(sheet: Excel.Worksheet, title: string, subtitle: string, colSpan: number) {
  sheet.mergeCells(1, 1, 1, colSpan);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = title;
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = HEADER_FILL;
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(1).height = 30;

  sheet.mergeCells(2, 1, 2, colSpan);
  const subCell = sheet.getCell(2, 1);
  subCell.value = subtitle;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(2).height = 22;

  sheet.addRow([]);
  sheet.getRow(3).height = 8;
}

function detectMethod(memo: string | null): string {
  const m = (memo ?? '').toLowerCase();
  if (m.includes('qris')) return 'QRIS';
  if (m.includes('cash') || m.includes('tunai')) return 'Tunai';
  return '-';
}

export async function salesWorkbook(
  workspace: string,
  from: string,
  to: string,
  s: Summary,
  rows: Detail[],
  expenses: ExpenseRow[] = []
) {
  const total = (key: 'omzet' | 'hpp' | 'cash') => rows.reduce((n, r) => n + r[key], 0);
  const refunds = rows.filter((r) => r.is_reversal).length;
  if (
    new Set(rows.map((r) => r.id)).size !== rows.length ||
    rows.length - refunds !== Number(s.sales) ||
    refunds !== Number(s.refunds) ||
    total('omzet') !== Number(s.omzet) ||
    total('hpp') !== Number(s.hpp) ||
    total('cash') !== Number(s.cash) ||
    s.omzet - s.hpp !== Number(s.gross) ||
    s.gross - s.expenses !== Number(s.net)
  ) {
    throw Error('Detail dan ringkasan tidak cocok. Muat ulang laporan.');
  }

  const book = new Excel.Workbook();
  book.creator = 'Mumtaz POS';
  book.created = new Date();

  const date = (v: string) => new Date(v + 'T00:00:00Z');
  const nonOpTotal = expenses
    .filter((e) => e.source_type === 'non_operating')
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const marginPct = Number(s.omzet) > 0 ? Number(s.gross) / Number(s.omzet) : 0;
  const periodSubtitle = `Workspace: ${workspace.toUpperCase()}  |  Periode: ${from} s.d. ${to}`;

  const summary = book.addWorksheet('Ringkasan', { views: [{ showGridLines: true }] });
  styleBanner(summary, `LAPORAN PENJUALAN & LABA BERSIH — ${workspace.toUpperCase()}`, periodSubtitle, 3);

  const sumHeader = summary.addRow(['Indikator Keuangan', 'Nilai', 'Catatan']);
  sumHeader.height = 24;
  sumHeader.eachCell((cell, col) => {
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = HEADER_FILL;
    cell.border = THIN_BORDER;
    cell.alignment = { vertical: 'middle', horizontal: col === 2 ? 'right' : 'left' };
  });

  const summaryItems: Array<[string, number, string, string, boolean?]> = [
    ['Omzet neto', Number(s.omzet), RP_FMT, 'Total penjualan dikurangi retur'],
    ['Harga Pokok Penjualan (HPP)', Number(s.hpp), RP_FMT, 'Modal barang yang terjual'],
    ['Laba kotor', Number(s.gross), RP_FMT, 'Omzet neto dikurangi HPP', true],
    ['Margin laba kotor', marginPct, PCT_FMT, 'Persentase laba kotor terhadap omzet'],
    ['Beban operasional', Number(s.expenses), RP_FMT, 'Listrik, sewa, gaji, dll. (akun 6-1000)'],
    ['Laba bersih operasional', Number(s.net), RP_FMT, 'Laba kotor dikurangi beban operasional', true],
    ['Pengeluaran di luar operasional', nonOpTotal, RP_FMT, 'Pribadi / non-toko (akun 6-2000, terpisah)'],
    ['Kas tunai neto', Number(s.cash), RP_FMT, 'Uang tunai masuk neto dari kasir'],
    ['Jumlah penjualan', Number(s.sales), COUNT_FMT, 'Total nota penjualan berhasil'],
    ['Jumlah retur', Number(s.refunds), COUNT_FMT, 'Total transaksi retur / pembatalan'],
  ];

  summaryItems.forEach(([label, val, fmt, note, highlight], idx) => {
    const row = summary.addRow([label, val, note]);
    row.height = highlight ? 24 : 21;
    row.eachCell((cell, col) => {
      cell.border = THIN_BORDER;
      cell.alignment = { vertical: 'middle', horizontal: col === 2 ? 'right' : 'left' };
      const isNegNet = label === 'Laba bersih operasional' && val < 0;
      cell.font = {
        name: 'Calibri',
        size: highlight ? 11 : 10.5,
        bold: !!highlight || col === 2,
        color: { argb: isNegNet ? 'FF9F1239' : highlight ? 'FF78350F' : 'FF0F172A' },
      };
      if (highlight) {
        cell.fill = isNegNet ? REFUND_FILL : TOTAL_FILL;
      } else if (idx % 2 === 1) {
        cell.fill = ZEBRA_FILL;
      }
      if (col === 2) cell.numFmt = fmt;
    });
  });

  summary.getColumn(1).width = 32;
  summary.getColumn(2).width = 22;
  summary.getColumn(3).width = 42;

  const detail = book.addWorksheet('Detail', {
    views: [{ state: 'frozen', ySplit: 4, showGridLines: true }],
  });
  styleBanner(detail, `DETAIL TRANSAKSI PENJUALAN — ${workspace.toUpperCase()}`, periodSubtitle, 9);

  const detHeader = detail.addRow([
    'Tanggal',
    'Pelanggan',
    'Nomor Jurnal',
    'Jenis',
    'Metode',
    'Keterangan',
    'Omzet Neto',
    'HPP',
    'Kas Tunai Neto',
  ]);
  detHeader.height = 24;
  detHeader.eachCell((cell, col) => {
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = HEADER_FILL;
    cell.border = THIN_BORDER;
    cell.alignment = { vertical: 'middle', horizontal: col >= 7 ? 'right' : 'left' };
  });

  rows.forEach((r, idx) => {
    const row = detail.addRow([
      date(r.txn_date),
      r.customer_name?.trim() || 'Pelanggan umum',
      r.journal_no,
      r.is_reversal ? 'Retur' : 'Penjualan',
      detectMethod(r.memo),
      r.memo ?? '-',
      r.omzet,
      r.hpp,
      r.cash,
    ]);
    row.height = 20;
    row.eachCell((cell, col) => {
      cell.border = THIN_BORDER;
      cell.font = {
        name: 'Calibri',
        size: 10,
        color: { argb: r.is_reversal ? 'FF9F1239' : 'FF0F172A' },
      };
      if (r.is_reversal) cell.fill = REFUND_FILL;
      else if (idx % 2 === 1) cell.fill = ZEBRA_FILL;
      cell.alignment = { vertical: 'middle', horizontal: col >= 7 ? 'right' : 'left' };
      if (col === 1) cell.numFmt = DATE_FMT;
      if (col >= 7) cell.numFmt = RP_FMT;
    });
  });

  const lastDetRow = detail.rowCount;
  const detTotal = detail.addRow([
    '',
    'TOTAL',
    `${rows.length} baris`,
    '',
    '',
    '',
    rows.length > 0 ? { formula: `SUM(G5:G${lastDetRow})`, result: Number(s.omzet) } : 0,
    rows.length > 0 ? { formula: `SUM(H5:H${lastDetRow})`, result: Number(s.hpp) } : 0,
    rows.length > 0 ? { formula: `SUM(I5:I${lastDetRow})`, result: Number(s.cash) } : 0,
  ]);
  detTotal.height = 24;
  detTotal.eachCell((cell, col) => {
    cell.border = THIN_BORDER;
    cell.fill = TOTAL_FILL;
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF78350F' } };
    cell.alignment = { vertical: 'middle', horizontal: col >= 7 ? 'right' : 'left' };
    if (col >= 7) cell.numFmt = RP_FMT;
  });

  detail.autoFilter = { from: 'A4', to: `I${lastDetRow}` };
  [13, 22, 24, 12, 10, 38, 18, 18, 18].forEach((w, i) => {
    detail.getColumn(i + 1).width = w;
  });

  const expSheet = book.addWorksheet('Pengeluaran', {
    views: [{ state: 'frozen', ySplit: 4, showGridLines: true }],
  });
  styleBanner(expSheet, `CATATAN PENGELUARAN — ${workspace.toUpperCase()}`, periodSubtitle, 4);

  const expHeader = expSheet.addRow(['Tanggal', 'Kategori', 'Keterangan', 'Nominal (Rp)']);
  expHeader.height = 24;
  expHeader.eachCell((cell, col) => {
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = HEADER_FILL;
    cell.border = THIN_BORDER;
    cell.alignment = { vertical: 'middle', horizontal: col === 4 ? 'right' : 'left' };
  });

  expenses.forEach((e, idx) => {
    const isNonOp = e.source_type === 'non_operating';
    const row = expSheet.addRow([
      date(e.txn_date),
      isNonOp ? 'Di luar operasional / pribadi' : 'Beban operasional',
      e.memo ?? '-',
      Number(e.amount || 0),
    ]);
    row.height = 20;
    row.eachCell((cell, col) => {
      cell.border = THIN_BORDER;
      cell.font = { name: 'Calibri', size: 10, color: { argb: isNonOp && col === 2 ? 'FF92400E' : 'FF0F172A' } };
      if (idx % 2 === 1) cell.fill = ZEBRA_FILL;
      cell.alignment = { vertical: 'middle', horizontal: col === 4 ? 'right' : 'left' };
      if (col === 1) cell.numFmt = DATE_FMT;
      if (col === 4) cell.numFmt = RP_FMT;
    });
  });

  const lastExpRow = expSheet.rowCount;
  const totalExp = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const expTotalRow = expSheet.addRow([
    '',
    'TOTAL PENGELUARAN',
    `${expenses.length} catatan`,
    expenses.length > 0 ? { formula: `SUM(D5:D${lastExpRow})`, result: totalExp } : 0,
  ]);
  expTotalRow.height = 24;
  expTotalRow.eachCell((cell, col) => {
    cell.border = THIN_BORDER;
    cell.fill = TOTAL_FILL;
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF78350F' } };
    cell.alignment = { vertical: 'middle', horizontal: col === 4 ? 'right' : 'left' };
    if (col === 4) cell.numFmt = RP_FMT;
  });

  expSheet.autoFilter = { from: 'A4', to: `D${Math.max(4, lastExpRow)}` };
  [13, 28, 44, 20].forEach((w, i) => {
    expSheet.getColumn(i + 1).width = w;
  });

  return book.xlsx.writeBuffer();
}
