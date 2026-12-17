'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { printJournalSummary } from '@/lib/print/printJournal';
import PostingForm from './PostingForm';
import ExpenseModal, { type ExpenseEntry } from '@/components/expenses/ExpenseModal';
import { AlertCircle, BarChart3, ChevronLeft, ChevronRight, FileSpreadsheet, Search, Wallet } from 'lucide-react';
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

  const [receiptMeta, setReceiptMeta] = useState<Map<string, string | null>>(new Map());
  const [nonOperatingTotal, setNonOperatingTotal] = useState(0);
  const [expenseEntries, setExpenseEntries] = useState<ExpenseEntry[]>([]);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'sale' | 'refund'>('all');
  const [pageIndex, setPageIndex] = useState(0);
  const PAGE_SIZE = 15;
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
      const [profit, accountList, journalList, nonOpList] = await Promise.all([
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
        supabase
          .from('journals')
          .select('id,txn_date,source_type,memo,journal_lines(debit)')
          .eq('workspace_id', next.id)
          .eq('status', 'posted')
          .in('source_type', ['expense', 'non_operating'])
          .gte('txn_date', from)
          .lte('txn_date', to)
          .order('txn_date', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(300),
      ]);
      if (version !== revision.current) return;
      if (accountList.error) throw Error('Akun COA tidak dapat dimuat.');
      const ids = Array.from(new Set(journalList.map(j => j.is_reversal ? j.source_id : j.id).filter((id): id is string => !!id)));
      const found = new Map<string, string | null>();
      for(let offset=0;offset<ids.length;offset+=100){
        const result=await supabase.from('pos_receipts').select('id,receipt').eq('workspace_id',next.id).in('id',ids.slice(offset,offset+100));
        if(version!==revision.current)return;
        if(result.error)throw Error('Status struk tidak dapat dimuat.');
        result.data.forEach((r: { id: string; receipt?: { customer_name?: string | null } | null }) =>
          found.set(r.id, typeof r.receipt?.customer_name === 'string' ? r.receipt.customer_name : null)
        );
      }
      setReceiptMeta(found);
      const parsedExpenses: ExpenseEntry[] = (!nonOpList.error && nonOpList.data ? nonOpList.data : []).map(
        (j: {
          id: string;
          txn_date: string;
          source_type: string;
          memo: string | null;
          journal_lines?: { debit: number | null }[];
        }) => ({
          id: j.id,
          txn_date: j.txn_date,
          source_type: j.source_type === 'non_operating' ? 'non_operating' : 'expense',
          memo: j.memo,
          amount: (j.journal_lines ?? []).reduce((s, l) => s + Number(l.debit ?? 0), 0),
        })
      );
      setExpenseEntries(parsedExpenses);
      setNonOperatingTotal(
        parsedExpenses
          .filter((e) => e.source_type === 'non_operating')
          .reduce((sum, e) => sum + e.amount, 0)
      );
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
        const receiptKey = (j.is_reversal ? j.source_id : j.id) ?? '';
        return {
          ...j,
          customer_name: receiptMeta.get(receiptKey) ?? null,
          omzet: journalTotal(j),
          hpp,
          cash,
        };
      });
      const bytes = await salesWorkbook(params.workspaceSlug, from, to, summary, rows, expenseEntries);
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

  const filteredJournals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return journals.filter((journal) => {
      if (kindFilter === 'sale' && journal.is_reversal) return false;
      if (kindFilter === 'refund' && !journal.is_reversal) return false;
      if (!q) return true;
      const receiptKey = (journal.is_reversal ? journal.source_id : journal.id) ?? '';
      const customer = (receiptMeta.get(receiptKey) ?? '').toLowerCase();
      return (
        customer.includes(q) ||
        journal.journal_no.toLowerCase().includes(q) ||
        (journal.memo ?? '').toLowerCase().includes(q) ||
        journal.txn_date.includes(q)
      );
    });
  }, [journals, kindFilter, receiptMeta, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredJournals.length / PAGE_SIZE));
  const safePage = Math.min(pageIndex, totalPages - 1);
  const visibleJournals = useMemo(
    () => filteredJournals.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE),
    [filteredJournals, safePage]
  );

  useEffect(() => {
    setPageIndex(0);
  }, [searchQuery, kindFilter, from, to]);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header>
        <p className="text-sm font-medium text-sky-800">Laporan / {params.workspaceSlug}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Penjualan dan laba bersih</h1>
        <p className="mt-1 text-sm text-slate-700">
          Retur mengurangi omzet dan HPP. Pembelian menambah persediaan; biayanya baru masuk HPP saat barang terjual.
        </p>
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
          <section className="mumtaz-card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <h2 className="font-bold">Laba bersih operasional</h2>
              <p className="text-3xl font-bold">{rupiah(summary.net)}</p>
              <p className="text-sm text-slate-700">
                Laba kotor {rupiah(summary.gross)} dikurangi beban operasional {rupiah(summary.expenses)}.
              </p>
              {nonOperatingTotal > 0 && (
                <p className="mt-1 text-xs font-medium text-slate-600">
                  Pengeluaran di luar operasional (pribadi/non-toko) periode ini: {rupiah(nonOperatingTotal)} (dicatat terpisah).
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setExpenseOpen(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100"
            >
              <Wallet size={15} aria-hidden="true" />
              <span>Lihat &amp; kelola pengeluaran ({expenseEntries.length})</span>
            </button>
          </section>

          {scope && (
            <ExpenseModal
              open={expenseOpen}
              workspaceId={scope.id}
              canManage={['owner', 'admin'].includes(scope.role)}
              periodLabel={`Periode ${from} s.d. ${to}`}
              entries={expenseEntries}
              onClose={() => setExpenseOpen(false)}
              onChanged={() => void load()}
            />
          )}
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
            <div className="mumtaz-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-100 bg-sky-50/40 p-3.5">
                <div className="relative min-w-[220px] flex-1">
                  <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama pelanggan, no. jurnal, atau keterangan..."
                    className="mumtaz-input pl-9"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter jenis transaksi">
                  {(
                    [
                      ['all', 'Semua'],
                      ['sale', 'Penjualan'],
                      ['refund', 'Retur'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setKindFilter(value)}
                      className={
                        'min-h-10 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ' +
                        (kindFilter === value
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50')
                      }
                    >
                      {label}
                    </button>
                  ))}
                  {(searchQuery || kindFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setKindFilter('all');
                      }}
                      className="min-h-10 rounded-xl px-2.5 text-xs font-semibold text-slate-600 underline hover:text-slate-900"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {filteredJournals.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-600">
                  Tidak ada transaksi yang cocok dengan filter pencarian.
                </p>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-sky-100 bg-sky-50/70 text-xs font-bold uppercase tracking-wide text-slate-700">
                          <th className="p-3">Tanggal</th>
                          <th className="p-3">Pelanggan</th>
                          <th className="p-3">Keterangan</th>
                          <th className="p-3 text-right">Omzet</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sky-100">
                        {visibleJournals.map((journal) => {
                          const receiptKey = (journal.is_reversal ? journal.source_id : journal.id) ?? '';
                          const hasReceipt = receiptMeta.has(receiptKey);
                          const customerName = receiptMeta.get(receiptKey)?.trim() || 'Pelanggan umum';
                          return (
                            <tr key={journal.id} className="hover:bg-pink-50/40">
                              <td className="p-3 align-top text-slate-700 whitespace-nowrap">{journal.txn_date}</td>
                              <td className="p-3 align-top">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-semibold text-slate-900">{customerName}</span>
                                  {journal.is_reversal && (
                                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-800">
                                      Retur
                                    </span>
                                  )}
                                </div>
                                <span className="mt-0.5 block font-mono text-[11px] text-slate-500">
                                  {journal.journal_no}
                                </span>
                                {hasReceipt ? (
                                  <a
                                    className="mt-1 inline-block text-xs font-medium text-sky-800 underline hover:text-sky-950"
                                    href={`/app/${params.workspaceSlug}/kasir/riwayat?receipt=${receiptKey}`}
                                  >
                                    Struk asli: cetak ulang, revisi atau retur
                                  </a>
                                ) : (
                                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                    <span>Tanpa struk asli</span>
                                    <button
                                      type="button"
                                      className="font-medium text-slate-700 underline"
                                      onClick={() => printJournal(journal)}
                                    >
                                      Cetak ringkasan jurnal
                                    </button>
                                  </div>
                                )}
                              </td>
                              <td className="p-3 align-top text-slate-800">
                                {journal.is_reversal ? 'Retur: ' : ''}
                                {journal.memo || '-'}
                              </td>
                              <td className="p-3 align-top text-right font-semibold text-slate-900 whitespace-nowrap">
                                {rupiah(journalTotal(journal))}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sky-100 bg-sky-50/30 px-4 py-3 text-xs text-slate-600">
                    <span>
                      Menampilkan {safePage * PAGE_SIZE + 1}–{Math.min((safePage + 1) * PAGE_SIZE, filteredJournals.length)} dari{' '}
                      {filteredJournals.length.toLocaleString('id-ID')} transaksi
                    </span>
                    {totalPages > 1 && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={safePage === 0}
                          onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ChevronLeft size={14} aria-hidden="true" />
                          <span>Sebelumnya</span>
                        </button>
                        <span className="font-semibold text-slate-800">
                          {safePage + 1} / {totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={safePage >= totalPages - 1}
                          onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <span>Berikutnya</span>
                          <ChevronRight size={14} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

        </>
      )}
      {scope?.slug === params.workspaceSlug && ['admin','owner'].includes(scope.role) && (
        <div key={scope.id} className="grid items-start gap-4 lg:grid-cols-3">
          <PostingForm kind="purchase" workspace={scope.id} onPosted={load} />
          <PostingForm kind="expense" workspace={scope.id} onPosted={load} />
          <PostingForm kind="non_operating" workspace={scope.id} onPosted={load} />
        </div>
      )}
    </div>
  );
}
