import Excel from 'exceljs';

type Summary = Record<'omzet'|'hpp'|'gross'|'expenses'|'net'|'cash'|'sales'|'refunds',number>;
type Detail = {id:string;journal_no:string;txn_date:string;memo:string|null;is_reversal:boolean;omzet:number;hpp:number;cash:number};
export async function salesWorkbook(workspace:string, from:string, to:string, s:Summary, rows:Detail[]) {
  const total = (key:'omzet'|'hpp'|'cash') => rows.reduce((n,r)=>n+r[key],0);
  const refunds = rows.filter(r=>r.is_reversal).length;
  if (new Set(rows.map(r=>r.id)).size!==rows.length || rows.length-refunds!==Number(s.sales) || refunds!==Number(s.refunds) ||
    total('omzet')!==Number(s.omzet) || total('hpp')!==Number(s.hpp) || total('cash')!==Number(s.cash) ||
    s.omzet-s.hpp!==Number(s.gross) || s.gross-s.expenses!==Number(s.net)) throw Error('Detail dan ringkasan tidak cocok. Muat ulang laporan.');
  const book = new Excel.Workbook();
  const summary=book.addWorksheet('Ringkasan'), detail=book.addWorksheet('Detail');
  const date=(v:string)=>new Date(v+'T00:00:00Z');
  summary.addRows([['Workspace',workspace],['Dari tanggal',date(from)],['Sampai tanggal',date(to)],['Ukuran','Nilai'],['Omzet neto',Number(s.omzet)],['HPP',Number(s.hpp)],['Laba kotor',Number(s.gross)],['Beban operasional',Number(s.expenses)],['Laba bersih',Number(s.net)],['Kas tunai neto',Number(s.cash)],['Penjualan',Number(s.sales)],['Retur',Number(s.refunds)]]);
  summary.getColumn(1).width=24; summary.getColumn(2).width=26;
  summary.getCell('B2').numFmt=summary.getCell('B3').numFmt='yyyy-mm-dd';
  detail.addRow(['Tanggal','Nomor jurnal','ID jurnal','Jenis','Keterangan','Omzet neto','HPP','Kas tunai neto']);
  for(const r of rows) detail.addRow([date(r.txn_date),r.journal_no,r.id,r.is_reversal?'Retur':'Penjualan',r.memo,r.omzet,r.hpp,r.cash]);
  [15,22,40,16,40,18,18,18].forEach((w,i)=>detail.getColumn(i+1).width=w);
  detail.getColumn(1).numFmt='yyyy-mm-dd'; detail.views=[{state:'frozen',ySplit:1}];
  detail.getRow(1).font=summary.getRow(4).font={bold:true};
  return book.xlsx.writeBuffer();
}
