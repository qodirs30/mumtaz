'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { printJournalSummary } from '@/lib/print/printJournal';
import PostingForm from './PostingForm';
import { AlertCircle, BarChart3, FileSpreadsheet } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { scopeFor, type Scope } from '@/lib/catalog';

type Account = { id: string; name: string; category: string | null; is_cash_bank: boolean | null };
type Line = { account_id: string; debit: number | null; credit: number | null };
type Journal = {
  id: string;
  is_reversal: boolean;
  source_id: string | null;
  journal_no: string;
  txn_date: string;
  memo: string | null;
  journal_lines: Line[];
};

const rupiah = (value: number) => 'Rp ' + Math.round(value).toLocaleString('id-ID');
const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;

export default function LaporanPage({ params }: { params: { workspaceSlug: string } }) {
  const now = useMemo(() => new Date(), []);
  const [summary,setSummary] = useState<{ omzet:number; hpp:number; gross:number; expenses:number; net:number; cash:number; sales:number; refunds:number } | null>(null);
  const [scope, setScope] = useState<Scope | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [journals, setJournals] = useState<Journal[]>([]);
  const [from, setFrom] = useState(iso(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(iso(now));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [receipts,setReceipts] = useState(new Set<string>());
  const [loadedKey,setLoadedKey] = useState('');
  const [exporting,setExporting] = useState(false);
  const filterKey = JSON.stringify([params.workspaceSlug,from,to]);
  const revision = useRef(0);
  const load = useCallback(async () => {
    const version = ++revision.current;
    setLoading(true);
    setError('');
    try {
      const next = await scopeFor(params.workspaceSlug);
      if (version !== revision.current) return;
      setScope(next);
      if (!from || !to || from > to) throw Error('Periksa rentang tanggal.');
      const [profit, accountList, journalList] = await Promise.all([
        supabase.rpc('report_profit', {p_workspace:next.id,p_from:from,p_to:to}).single<NonNullable<typeof summary>>(),
        supabase.from('coa_accounts').select('id,name,category,is_cash_bank').eq('workspace_id', next.id),
        (async () => {
          const data:Journal[]=[];
          while(version === revision.current) {
            const page=await supabase
          .from('journals')
          .select('id,source_id,is_reversal,journal_no,txn_date,memo,journal_lines(account_id,debit,credit)')
          .eq('workspace_id', next.id)
          .eq('status', 'posted')
          .eq('source_type', 'pos_sale')
          .gte('txn_date', from)
          .lte('txn_date', to)
          .order('txn_date', { ascending: false })
          .order('created_at', {ascending:false}).order('id').range(data.length,data.length+249);
            if(page.error) throw Error('Jurnal penjualan tidak dapat dimuat.');
            if(!page.data.length) break;
            data.push(...page.data);
          }
          return data;
        })(),
      ]);
      if (version !== revision.current) return;
      if (accountList.error) throw Error('Akun COA tidak dapat dimuat.');
      const ids = Array.from(new Set(journalList.map(j => j.is_reversal ? j.source_id : j.id).filter((id): id is string => !!id)));
      const found=new Set<string>();
      for(let offset=0;offset<ids.length;offset+=100){
        const result=await supabase.from('pos_receipts').select('id').eq('workspace_id',next.id).in('id',ids.slice(offset,offset+100));
        if(version!==revision.current)return;
        if(result.error)throw Error('Status struk tidak dapat dimuat.');
        result.data.forEach(r=>found.add(r.id));
      }
      setReceipts(found);
      setLoadedKey(JSON.stringify([params.workspaceSlug,from,to]));
      if (profit.error || !profit.data) throw Error('Ringkasan laba tidak dapat dimuat.');
      setSummary(profit.data);
      setAccounts((accountList.data ?? []) as Account[]);
      setJournals(journalList);
    } catch (e) {
      if (version !== revision.current) return;
      setError(e instanceof Error ? e.message : 'Laporan tidak dapat dimuat.');
    } finally {
      if (version === revision.current) setLoading(false);
    }
  }, [params.workspaceSlug, from, to]);

  useEffect(() => {
    void load();
    return () => { revision.current++; };
  }, [load]);

  const byId = useMemo(() => {
    const map = new Map<string, Account>();
    for (const account of accounts) map.set(account.id, account);
    return map;
  }, [accounts]);

  function journalTotal(journal: Journal) {
    return (journal.journal_lines ?? []).reduce((sum, line) => {
      const account = byId.get(line.account_id);
      return account?.category === 'revenue' ? sum + Number(line.credit ?? 0) - Number(line.debit ?? 0) : sum;
    }, 0);
  }

  async function download() {
    if (!summary || loadedKey !== filterKey || exporting) return;
    const version = revision.current;
    setExporting(true);
    try {
      const {salesWorkbook} = await import('@/lib/salesWorkbook');
      const rows = journals.map(j => {
        let hpp = 0, cash = 0;
        for (const line of j.journal_lines) {
          const account = byId.get(line.account_id);
          if (!account) throw Error('Akun jurnal tidak ditemukan.');
          const net = Number(line.debit) - Number(line.credit);
          if (account.category === 'expense') hpp += net;
          if (account.is_cash_bank && j.memo?.startsWith('POS cash /')) cash += net;
        }
        return {...j, omzet:journalTotal(j), hpp, cash};
      });
      const bytes = await salesWorkbook(params.workspaceSlug,from,to,summary,rows);
      if (version !== revision.current) return;
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
      const a = document.createElement('a'); a.href = url; a.download = `Penjualan-${params.workspaceSlug}-${from}-${to}.xlsx`; a.click();
      setTimeout(() => URL.revokeObjectURL(url),60000);
    } catch(e) { if (version === revision.current) setError(e instanceof Error ? e.message : 'Ekspor gagal.'); }
    finally { setExporting(false); }
  }

  function printJournal(j:Journal) {
    const ok = printJournalSummary(`Ringkasan jurnal ${j.journal_no}`, [
      params.workspaceSlug,
      'Struk asli tidak tersimpan. Rincian barang, harga satuan, dan uang diterima tidak tersedia.',
      `${j.txn_date} · ${j.journal_no} · ${j.is_reversal?'Retur':'Penjualan'}`,
      j.memo || '',
      ...j.journal_lines.map(l => `${byId.get(l.account_id)?.name ?? l.account_id}: debit ${rupiah(Number(l.debit))}, kredit ${rupiah(Number(l.credit))}`),
      `Omzet neto: ${rupiah(journalTotal(j))}`,
    ]);
    if (!ok) setError('Gagal menyiapkan jendela cetak.');
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header>
        <p className="text-sm font-medium text-sky-800">Laporan / {params.workspaceSlug}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Penjualan dan laba bersih</h1>
        <p className="mt-1 text-sm text-slate-700">
          Retur mengurangi omzet dan HPP. Pembelian menambah persediaan; biayanya baru masuk HPP saat barang terjual.
        </p>
        {scope?.slug === params.workspaceSlug && ['admin','owner'].includes(scope.role) && <nav className="mt-2 flex flex-wrap gap-4">
          <a className="py-3 underline" href="#pembelian">Catat pembelian stok</a><a className="py-3 underline" href="#beban">Catat beban operasional</a>
        </nav>}
      </header>

      <div className="mumtaz-card flex flex-wrap items-end gap-3 p-4">
        <label className="block text-sm font-semibold text-slate-800">
          Dari tanggal
          <input type="date" className="mumtaz-input mt-1" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="block text-sm font-semibold text-slate-800">
          Sampai tanggal
          <input type="date" className="mumtaz-input mt-1" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <button type="button" className="mumtaz-btn-primary" onClick={() => void load()}>
          Muat ulang
        </button>
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-900 shadow-sm transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={loading||!!error||!summary||loadedKey!==filterKey||exporting}
          onClick={()=>void download()}
        >
          <FileSpreadsheet size={16} aria-hidden="true" />
          <span>{exporting?'Menyiapkan Excel…':'Unduh Excel (.xlsx)'}</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="mumtaz-card flex flex-wrap items-center justify-between gap-3 border-pink-300 bg-pink-50 p-4 text-sm text-pink-900">
          <span className="flex items-center gap-2">
            <AlertCircle size={17} className="text-pink-700" aria-hidden="true" />
            {error}
          </span>
          <button type="button" onClick={() => void load()} className="font-bold underline">
            Coba lagi
          </button>
        </div>
      )}

      {loading ? (
        <p role="status" className="mumtaz-card p-8 text-center text-sm font-medium text-slate-700">
          Menghitung laporan dari jurnal...
        </p>
      ) : error || !summary ? null : (
        <>
          <section className="mumtaz-card p-4"><h2 className="font-bold">Laba bersih operasional</h2><p className="text-3xl font-bold">{rupiah(summary.net)}</p>
            <p>Laba kotor {rupiah(summary.gross)} dikurangi beban operasional {rupiah(summary.expenses)}.</p></section>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="mumtaz-card p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Omzet</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{rupiah(summary.omzet)}</p>
            </div>
            <div className="mumtaz-card p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">HPP</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{rupiah(summary.hpp)}</p>
            </div>
            <div className="mumtaz-card p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Laba kotor</p>
              <p className="mt-1 text-xl font-bold text-pink-800">{rupiah(summary.gross)}</p>

            </div>
            <div className="mumtaz-card p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Transaksi</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{summary.sales.toLocaleString('id-ID')}</p>
              <p className="text-xs text-slate-600">{summary.refunds} retur. Kas tunai neto {rupiah(summary.cash)}</p>
            </div>
          </div>

          {journals.length === 0 ? (
            <div className="mumtaz-card space-y-2 p-10 text-center">
              <BarChart3 size={30} className="mx-auto text-sky-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">Belum ada transaksi pada rentang ini</h2>
              <p className="text-sm text-slate-700">
                Omzet nol karena memang belum ada pembayaran tercatat, bukan karena gagal memuat. Coba ubah rentang
                tanggal atau lakukan transaksi di kasir.
              </p>
            </div>
          ) : (
            <div className="mumtaz-card overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-sky-100 bg-sky-50/70 text-xs font-bold uppercase tracking-wide text-slate-700">
                    <th className="p-3">Tanggal</th>
                    <th className="p-3">Nomor jurnal</th>
                    <th className="p-3">Keterangan</th>
                    <th className="p-3 text-right">Omzet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100">
                  {journals.map((journal) => (
                    <tr key={journal.id} className="hover:bg-pink-50/40">
                      <td className="p-3 text-slate-700">{journal.txn_date}</td>
                      <td className="p-3 font-mono text-xs text-slate-600">{journal.journal_no}{receipts.has((journal.is_reversal?journal.source_id:journal.id)??'') ? <a className="block py-3 underline" href={`/app/${params.workspaceSlug}/kasir/riwayat?receipt=${journal.is_reversal?journal.source_id:journal.id}`}>Struk asli: cetak ulang, revisi atau retur</a> : <><span className="block">Tanpa struk asli</span><button className="min-h-11 underline" onClick={()=>printJournal(journal)}>Cetak ringkasan jurnal</button></>}</td>
                      <td className="p-3 text-slate-800">{journal.is_reversal ? 'Retur: ' : ''}{journal.memo || '-'}</td>
                      <td className="p-3 text-right font-semibold text-slate-900">{rupiah(journalTotal(journal))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </>
      )}
      {scope?.slug === params.workspaceSlug && ['admin','owner'].includes(scope.role) && <div key={scope.id} className="grid items-start gap-4 md:grid-cols-2">
        <PostingForm purchase workspace={scope.id} onPosted={load} /><PostingForm purchase={false} workspace={scope.id} onPosted={load} />
      </div>}
    </div>
  );
}
