'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, BarChart3 } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { scopeFor, type Scope } from '@/lib/catalog';

type Account = { id: string; name: string; category: string | null; is_cash_bank: boolean | null };
type Line = { account_id: string; debit: number | null; credit: number | null };
type Journal = {
  id: string;
  journal_no: string;
  txn_date: string;
  memo: string | null;
  journal_lines: Line[];
};

const rupiah = (value: number) => 'Rp ' + Math.round(value).toLocaleString('id-ID');
const iso = (date: Date) => date.toISOString().slice(0, 10);

export default function LaporanPage({ params }: { params: { workspaceSlug: string } }) {
  const now = useMemo(() => new Date(), []);
  const [scope, setScope] = useState<Scope | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [journals, setJournals] = useState<Journal[]>([]);
  const [from, setFrom] = useState(iso(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(iso(now));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const next = scope ?? (await scopeFor(params.workspaceSlug));
      if (!scope) setScope(next);
      const [accountList, journalList] = await Promise.all([
        supabase.from('coa_accounts').select('id,name,category,is_cash_bank').eq('workspace_id', next.id),
        supabase
          .from('journals')
          .select('id,journal_no,txn_date,memo,journal_lines(account_id,debit,credit)')
          .eq('workspace_id', next.id)
          .eq('status', 'posted')
          .eq('source_type', 'pos_sale')
          .gte('txn_date', from)
          .lte('txn_date', to)
          .order('txn_date', { ascending: false })
          .limit(500),
      ]);
      if (accountList.error) throw Error('Akun COA tidak dapat dimuat.');
      if (journalList.error) throw Error('Jurnal penjualan tidak dapat dimuat.');
      setAccounts((accountList.data ?? []) as Account[]);
      setJournals((journalList.data ?? []) as unknown as Journal[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Laporan tidak dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }, [params.workspaceSlug, scope, from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const byId = useMemo(() => {
    const map = new Map<string, Account>();
    for (const account of accounts) map.set(account.id, account);
    return map;
  }, [accounts]);

  const summary = useMemo(() => {
    let omzet = 0;
    let hpp = 0;
    let cash = 0;
    for (const journal of journals) {
      for (const line of journal.journal_lines ?? []) {
        const account = byId.get(line.account_id);
        if (!account) continue;
        if (account.category === 'revenue') omzet += Number(line.credit ?? 0) - Number(line.debit ?? 0);
        if (account.category === 'expense') hpp += Number(line.debit ?? 0) - Number(line.credit ?? 0);
        if (account.category === 'asset' && account.is_cash_bank && (journal.memo ?? '').startsWith('POS cash')) {
          cash += Number(line.debit ?? 0);
        }
      }
    }
    const gross = omzet - hpp;
    return {
      omzet,
      hpp,
      gross,
      cash,
      count: journals.length,
      margin: omzet > 0 ? ((gross / omzet) * 100).toFixed(1).replace('.', ',') + '%' : '-',
    };
  }, [journals, byId]);

  function journalTotal(journal: Journal) {
    return (journal.journal_lines ?? []).reduce((sum, line) => {
      const account = byId.get(line.account_id);
      return account?.category === 'revenue' ? sum + Number(line.credit ?? 0) - Number(line.debit ?? 0) : sum;
    }, 0);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header>
        <p className="text-sm font-medium text-sky-800">Laporan / {params.workspaceSlug}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Laporan penjualan</h1>
        <p className="mt-1 text-sm text-slate-700">
          Dihitung dari jurnal kasir yang berstatus posted. Transaksi tunai, transfer, dan QRIS ikut terhitung.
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
      ) : (
        <>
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
              <p className="text-xs text-slate-600">Margin {summary.margin}</p>
            </div>
            <div className="mumtaz-card p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Transaksi</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{summary.count.toLocaleString('id-ID')}</p>
              <p className="text-xs text-slate-600">Masuk kas tunai {rupiah(summary.cash)}</p>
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
                  {journals.slice(0, 50).map((journal) => (
                    <tr key={journal.id} className="hover:bg-pink-50/40">
                      <td className="p-3 text-slate-700">{journal.txn_date}</td>
                      <td className="p-3 font-mono text-xs text-slate-600">{journal.journal_no}</td>
                      <td className="p-3 text-slate-800">{journal.memo || '-'}</td>
                      <td className="p-3 text-right font-semibold text-slate-900">{rupiah(journalTotal(journal))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {journals.length > 50 && (
            <p className="text-xs text-slate-600">
              Menampilkan 50 transaksi terbaru dari {journals.length} transaksi pada rentang ini.
            </p>
          )}
        </>
      )}
    </div>
  );
}
