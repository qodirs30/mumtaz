'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Receipt, TrendingDown, CalendarDays, Flame, Package, AlertTriangle, Wallet, ChevronRight } from 'lucide-react';
import DashboardAIConsult from './DashboardAIConsult';
import ExpenseModal, { type ExpenseEntry } from '@/components/expenses/ExpenseModal';
import { supabase } from '@/lib/supabase/client';
import { scopeFor, type Scope } from '@/lib/catalog';
import {
  buildDashboardStats,
  type AnalyticsAccount,
  type AnalyticsCatalogItem,
  type AnalyticsJournal,
  type AnalyticsMovement,
} from '@/lib/analytics/dashboard';

type RangeKey = '7' | '30' | '90' | '365';

const RANGES: Array<{ key: RangeKey; label: string }> = [
  { key: '7', label: '7 hari' },
  { key: '30', label: '30 hari' },
  { key: '90', label: '90 hari' },
  { key: '365', label: '1 tahun' },
];

const rupiah = (value: number) => 'Rp ' + Math.round(value).toLocaleString('id-ID');

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - Math.max(0, days - 1));
  return d.toISOString().slice(0, 10);
}

export default function DashboardAnalytics({ workspaceSlug }: { workspaceSlug: string }) {
  const base = '/app/' + encodeURIComponent(workspaceSlug);
  const [range, setRange] = useState<RangeKey>('30');
  const [scope, setScope] = useState<Scope | null>(null);
  const [accounts, setAccounts] = useState<AnalyticsAccount[]>([]);
  const [journals, setJournals] = useState<AnalyticsJournal[]>([]);
  const [movements, setMovements] = useState<AnalyticsMovement[]>([]);
  const [catalog, setCatalog] = useState<AnalyticsCatalogItem[]>([]);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const from = useMemo(() => isoDaysAgo(Number(range)), [range]);
  const to = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const next = scope ?? (await scopeFor(workspaceSlug));
      if (!scope) setScope(next);

      const [accountRes, journalRes, catalogRes, expenseRes] = await Promise.all([
        supabase.from('coa_accounts').select('id,category,is_cash_bank').eq('workspace_id', next.id),
        supabase
          .from('journals')
          .select('id,txn_date,is_reversal,journal_lines(account_id,debit,credit)')
          .eq('workspace_id', next.id)
          .eq('status', 'posted')
          .eq('source_type', 'pos_sale')
          .gte('txn_date', from)
          .lte('txn_date', to)
          .order('txn_date', { ascending: true })
          .limit(1000),
        supabase
          .from('catalog_rows')
          .select('id,name,sku,sell_price,stock,is_active')
          .eq('workspace_id', next.id)
          .limit(500),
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

      if (accountRes.error) throw Error('Akun pembukuan tidak dapat dimuat.');
      if (journalRes.error) throw Error('Data penjualan tidak dapat dimuat.');

      const loadedExpenses: ExpenseEntry[] = (!expenseRes.error && expenseRes.data ? expenseRes.data : []).map(
        (row: {
          id: string;
          txn_date: string;
          source_type: string;
          memo: string | null;
          journal_lines?: { debit: number | null }[];
        }) => ({
          id: row.id,
          txn_date: row.txn_date,
          source_type: row.source_type === 'non_operating' ? 'non_operating' : 'expense',
          memo: row.memo,
          amount: (row.journal_lines ?? []).reduce((sum, l) => sum + Number(l.debit ?? 0), 0),
        })
      );

      const loadedJournals = (journalRes.data ?? []) as unknown as AnalyticsJournal[];
      const journalIds = loadedJournals.map((j) => j.id);

      let loadedMovements: AnalyticsMovement[] = [];
      if (journalIds.length > 0) {
        const mvRes = await supabase
          .from('stock_movements')
          .select('item_id,qty_delta,ref_id')
          .in('ref_type', ['pos_sale', 'pos_return'])
          .in('ref_id', journalIds.slice(0, 500));
        if (!mvRes.error && mvRes.data) {
          loadedMovements = mvRes.data as AnalyticsMovement[];
        }
      }

      setAccounts((accountRes.data ?? []) as AnalyticsAccount[]);
      setJournals(loadedJournals);
      setMovements(loadedMovements);
      setCatalog((catalogRes.data ?? []) as AnalyticsCatalogItem[]);
      setExpenses(loadedExpenses);
      try {
        localStorage.setItem(
          `mumtaz.dash.${workspaceSlug}.${range}`,
          JSON.stringify({
            accounts: accountRes.data ?? [],
            journals: loadedJournals,
            movements: loadedMovements,
            catalog: catalogRes.data ?? [],
            expenses: loadedExpenses,
          })
        );
      } catch {}
    } catch (e) {
      let restored = false;
      try {
        const cached = localStorage.getItem(`mumtaz.dash.${workspaceSlug}.${range}`);
        if (cached) {
          const parsed = JSON.parse(cached) as {
            accounts: AnalyticsAccount[];
            journals: AnalyticsJournal[];
            movements: AnalyticsMovement[];
            catalog: AnalyticsCatalogItem[];
            expenses?: ExpenseEntry[];
          };
          setAccounts(parsed.accounts ?? []);
          setJournals(parsed.journals ?? []);
          setMovements(parsed.movements ?? []);
          setCatalog(parsed.catalog ?? []);
          setExpenses(parsed.expenses ?? []);
          restored = true;
        }
      } catch {}
      if (!restored) {
        setError(e instanceof Error ? e.message : 'Analisa dashboard gagal dimuat.');
      }
    } finally {
      setLoading(false);
    }
  }, [workspaceSlug, scope, from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(
    () =>
      buildDashboardStats({
        from,
        to,
        accounts,
        journals,
        movements,
        catalog,
      }),
    [from, to, accounts, journals, movements, catalog]
  );

  const chartDays = useMemo(() => {
    if (stats.daily.length <= 31) return stats.daily;
    return stats.daily.slice(-31);
  }, [stats.daily]);

  const maxDailyOmzet = useMemo(
    () => Math.max(1, ...chartDays.map((d) => d.omzet)),
    [chartDays]
  );

  const maxWeekdayOmzet = useMemo(
    () => Math.max(1, ...stats.weekdays.map((w) => w.omzet)),
    [stats.weekdays]
  );

  const maxMonthlyOmzet = useMemo(
    () => Math.max(1, ...stats.monthly.map((m) => m.omzet)),
    [stats.monthly]
  );

  const maxTopQty = useMemo(
    () => Math.max(1, ...stats.topProducts.map((p) => p.qtySold)),
    [stats.topProducts]
  );

  return (
    <div className="mx-auto min-w-0 max-w-6xl space-y-4 [overflow-wrap:anywhere] sm:space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-sky-800">Analisa penjualan / {workspaceSlug}</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="grid grid-cols-4 rounded-xl border border-sky-200 bg-white p-1" role="group" aria-label="Rentang analisa">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                aria-pressed={range === r.key}
                onClick={() => setRange(r.key)}
                className={
                  range === r.key
                    ? 'min-h-11 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white'
                    : 'min-h-11 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-sky-50'
                }
              >
                {r.label}
              </button>
            ))}
          </div>

          <Link href={`${base}/kasir`} className="mumtaz-btn-pink min-h-11">
            <Receipt size={17} aria-hidden="true" />
            <span>Buka kasir</span>
          </Link>
        </div>
      </header>

      {error && (
        <div role="alert" className="mumtaz-card flex flex-wrap items-center justify-between gap-3 border-pink-300 bg-pink-50 p-4 text-sm text-pink-900">
          <span className="flex items-center gap-2 font-semibold">
            <AlertCircle size={18} aria-hidden="true" />
            {error}
          </span>
          <button type="button" onClick={() => void load()} className="font-bold underline">
            Coba lagi
          </button>
        </div>
      )}

      {loading ? (
        <div role="status" className="mumtaz-card p-8 text-center text-sm font-medium text-slate-700">
          Menghitung analisa penjualan {range} hari terakhir...
        </div>
      ) : (
        <>
          <section aria-label="Ringkasan performa" className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4 lg:grid-cols-5">
            <div className="mumtaz-card min-w-0 p-4 sm:p-5">
              <p className="text-xs font-semibold text-slate-600">Omzet penjualan</p>
              <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-slate-900">{rupiah(stats.omzet)}</p>
              <p className="mt-1 text-xs text-slate-600">{range} hari terakhir</p>
            </div>
            <div className="mumtaz-card min-w-0 p-4 sm:p-5">
              <p className="text-xs font-semibold text-slate-600">Laba kotor</p>
              <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-sky-800">{rupiah(stats.grossProfit)}</p>
              <p className="mt-1 text-xs text-slate-600">Margin rata-rata: {stats.marginLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => setExpenseOpen(true)}
              className="mumtaz-card group min-w-0 p-4 text-left transition-all hover:border-amber-300 hover:shadow-md sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <Wallet size={14} className="text-amber-700" aria-hidden="true" />
                  <span>Pengeluaran</span>
                </p>
                <ChevronRight size={15} className="text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700" aria-hidden="true" />
              </div>
              <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-amber-800">
                {rupiah(expenses.reduce((sum, e) => sum + e.amount, 0))}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600">
                {expenses.length} catatan · Klik lihat &amp; edit
              </p>
            </button>
            <div className="mumtaz-card min-w-0 p-4 sm:p-5">
              <p className="text-xs font-semibold text-slate-600">Transaksi tercatat</p>
              <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-slate-900">{stats.txnCount} nota</p>
              <p className="mt-1 text-xs text-slate-600">Rata-rata {rupiah(stats.avgTicket)} / nota</p>
            </div>
            <div className="mumtaz-card bg-gradient-to-br from-sky-50 to-pink-50 p-4 sm:p-5 min-[380px]:col-span-2 lg:col-span-1">
              <p className="text-xs font-semibold text-slate-600">Tanggal paling laris</p>
              <p className="mt-1.5 text-xl font-extrabold text-pink-700">
                {stats.bestDay ? stats.bestDay.label : 'Belum ada'}
              </p>
              <p className="mt-1 text-xs text-slate-700">
                {stats.bestDay ? `${rupiah(stats.bestDay.omzet)} (${stats.bestDay.count} nota)` : 'Mulai transaksi di Kasir'}
              </p>
            </div>
          </section>

          {scope && (
            <ExpenseModal
              open={expenseOpen}
              workspaceId={scope.id}
              canManage={['owner', 'admin'].includes(scope.role)}
              periodLabel={`Periode ${from} s.d. ${to} (${range} hari terakhir)`}
              entries={expenses}
              onClose={() => setExpenseOpen(false)}
              onChanged={() => void load()}
            />
          )}

          <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <section className="mumtaz-card min-w-0 p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Tren omzet harian</h2>
                  <p className="text-xs text-slate-600">
                    {stats.daily.length > 31
                      ? 'Menampilkan 31 hari terakhir agar grafik mudah dibaca.'
                      : `Periode ${from} s.d. ${to}`}
                  </p>
                </div>
                {stats.bestDay && (
                  <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-900">
                    Puncak: {stats.bestDay.label} ({rupiah(stats.bestDay.omzet)})
                  </span>
                )}
              </div>

              {stats.txnCount === 0 ? (
                <div className="rounded-xl border border-dashed border-sky-200 bg-sky-50/40 p-8 text-center text-sm text-slate-600">
                  Belum ada transaksi kasir di periode ini. Grafik harian akan muncul otomatis setelah ada penjualan.
                </div>
              ) : (
                <div className="pb-2">
                  <div className="grid h-36 grid-flow-col auto-cols-fr items-end gap-px sm:h-48 sm:gap-1 border-b border-slate-200 pt-4">
                    {chartDays.map((day, index) => {
                      const heightPct = day.omzet > 0 ? Math.max(8, Math.round((day.omzet / maxDailyOmzet) * 100)) : 2;
                      const isPeak = stats.bestDay?.date === day.date && day.omzet > 0;
                      return (
                        <div key={day.date} className="group flex flex-1 flex-col items-center justify-end gap-1 h-full">
                          <div className="relative flex w-full flex-1 items-end justify-center">
                            <div
                              title={`${day.label}: ${rupiah(day.omzet)} (${day.count} nota)`}
                              style={{ height: `${heightPct}%` }}
                              className={
                                isPeak
                                  ? 'w-full max-w-[22px] rounded-t-md bg-pink-600 transition-all'
                                  : day.omzet > 0
                                    ? 'w-full max-w-[22px] rounded-t-md bg-sky-500 group-hover:bg-sky-600 transition-all'
                                    : 'w-full max-w-[22px] rounded-t-sm bg-slate-200'
                              }
                            />
                          </div>
                          <span className="h-4 text-[10px] font-medium text-slate-500 whitespace-nowrap">
                            {chartDays.length <= 14 || index % 5 === 2
                              ? day.date.slice(8, 10)
                              : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            <section className="mumtaz-card min-w-0 p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <CalendarDays size={18} className="text-sky-700" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900">Hari &amp; bulan ramai vs sepi</h2>
              </div>

              <div className="grid gap-2.5 text-sm">
                <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3">
                  <p className="text-xs font-semibold text-slate-600">Hari paling ramai / sepi</p>
                  <p className="mt-1 font-bold text-slate-900">
                    Ramai: {stats.busiestWeekday ? `${stats.busiestWeekday.label} (${rupiah(stats.busiestWeekday.omzet)})` : '-'}
                  </p>
                  <p className="text-xs text-slate-600">
                    Sepi: {stats.quietestWeekday ? `${stats.quietestWeekday.label} (${rupiah(stats.quietestWeekday.omzet)})` : '-'}
                  </p>
                </div>

                <div className="rounded-xl border border-pink-100 bg-pink-50/50 p-3">
                  <p className="text-xs font-semibold text-slate-600">Tanggal paling laris / sepi</p>
                  <p className="mt-1 font-bold text-slate-900">
                    Laris: {stats.bestDay ? `${stats.bestDay.label} (${rupiah(stats.bestDay.omzet)})` : '-'}
                  </p>
                  <p className="text-xs text-slate-600">
                    Sepi: {stats.slowestDay ? `${stats.slowestDay.label} (${rupiah(stats.slowestDay.omzet)})` : '-'}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="text-xs font-semibold text-slate-600">Bulan paling laris / sepi</p>
                  <p className="mt-1 font-bold text-slate-900">
                    Laris: {stats.bestMonth ? `${stats.bestMonth.label} (${rupiah(stats.bestMonth.omzet)})` : '-'}
                  </p>
                  <p className="text-xs text-slate-600">
                    Sepi: {stats.slowestMonth ? `${stats.slowestMonth.label} (${rupiah(stats.slowestMonth.omzet)})` : '-'}
                  </p>
                </div>
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
            <section className="mumtaz-card min-w-0 p-4 sm:p-6 space-y-3">
              <h2 className="text-base font-bold text-slate-900">Omzet per hari (Senin – Minggu)</h2>
              <div className="space-y-2.5">
                {stats.weekdays.map((wd) => {
                  const pct = wd.omzet > 0 ? Math.max(4, Math.round((wd.omzet / maxWeekdayOmzet) * 100)) : 0;
                  return (
                    <div key={wd.key} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>{wd.label}</span>
                        <span>{wd.count > 0 ? `${rupiah(wd.omzet)} · ${wd.count} nota` : 'Rp 0'}</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-sky-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="mumtaz-card min-w-0 p-4 sm:p-6 space-y-3">
              <h2 className="text-base font-bold text-slate-900">Rekap per bulan</h2>
              {stats.monthly.length === 0 ? (
                <p className="rounded-xl border border-dashed border-sky-200 bg-sky-50/40 p-6 text-center text-sm text-slate-600">
                  Belum ada data penjualan bulanan di periode ini.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {stats.monthly.map((m) => {
                    const pct = m.omzet > 0 ? Math.max(4, Math.round((m.omzet / maxMonthlyOmzet) * 100)) : 0;
                    return (
                      <div key={m.key} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>{m.label}</span>
                          <span>{rupiah(m.omzet)} · {m.count} nota</span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-pink-600" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
            <section className="mumtaz-card min-w-0 p-4 sm:p-6 space-y-3">
              <div className="flex items-center gap-2">
                <Flame size={18} className="text-pink-600" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900">Produk paling laris</h2>
              </div>
              {stats.topProducts.length === 0 ? (
                <p className="rounded-xl border border-dashed border-sky-200 bg-sky-50/40 p-6 text-center text-sm text-slate-600">
                  Belum ada barang terjual di periode ini.
                </p>
              ) : (
                <div className="space-y-3">
                  {stats.topProducts.map((item, idx) => {
                    const pct = Math.max(8, Math.round((item.qtySold / maxTopQty) * 100));
                    return (
                      <div key={item.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="font-semibold text-slate-900 truncate">
                            {idx + 1}. {item.name}
                          </span>
                          <span className="shrink-0 text-xs font-bold text-pink-700">
                            {item.qtySold} unit neto
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-pink-50">
                          <div className="h-full rounded-full bg-pink-500" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="mumtaz-card min-w-0 p-4 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TrendingDown size={18} className="text-sky-700" aria-hidden="true" />
                  <h2 className="text-base font-bold text-slate-900">Produk kurang laris</h2>
                </div>
                <Link href={base} className="text-xs font-semibold text-sky-800 hover:underline">
                  Diskusikan promo dengan qodirs
                </Link>
              </div>
              {stats.slowProducts.length === 0 ? (
                <p className="rounded-xl border border-dashed border-sky-200 bg-sky-50/40 p-6 text-center text-sm text-slate-600">
                  Katalog masih kosong. Tambah barang di menu Katalog.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {stats.slowProducts.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{item.name}</p>
                        <p className="text-xs text-slate-500">
                          <Package size={12} className="mr-1 inline" aria-hidden="true" />
                          SKU {item.sku} · Sisa stok {item.stock ?? '-'}
                        </p>
                      </div>
                      <span
                        className={
                          item.qtySold === 0
                            ? 'shrink-0 rounded-full bg-pink-50 px-2.5 py-0.5 text-xs font-bold text-pink-800'
                            : 'shrink-0 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-800'
                        }
                      >
                        {item.qtySold} unit neto
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {(() => {
            const lowStock = catalog
              .filter((item) => item.is_active !== false && item.stock !== null && Number(item.stock) <= 5)
              .sort((a, b) => Number(a.stock ?? 0) - Number(b.stock ?? 0))
              .slice(0, 8);
            const rangeLabel = RANGES.find((r) => r.key === range)?.label ?? `${range} hari`;
            return (
              <>
                {lowStock.length > 0 && (
                  <section className="mumtaz-card min-w-0 space-y-3 p-4 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AlertTriangle size={18} className="text-amber-700" aria-hidden="true" />
                        <h2 className="text-base font-bold text-slate-900">Perlu restock segera (stok ≤ 5)</h2>
                      </div>
                      <Link href={`${base}/inventori/katalog`} className="text-xs font-semibold text-sky-800 hover:underline">
                        Buka katalog
                      </Link>
                    </div>
                    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      {lowStock.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/50 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">{item.name}</p>
                            <p className="font-mono text-[11px] text-slate-500">{item.sku}</p>
                          </div>
                          <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 font-bold tabular-nums text-amber-900">
                            Sisa {Number(item.stock ?? 0)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <DashboardAIConsult
                  workspaceSlug={workspaceSlug}
                  stats={stats}
                  rangeLabel={rangeLabel}
                  lowStockNames={lowStock.map((i) => `${i.name} (sisa ${i.stock})`)}
                />
              </>
            );
          })()}
        </>
      )}
    </div>
  );
}
