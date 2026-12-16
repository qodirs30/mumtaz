'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft, Ban, ChevronLeft, ChevronRight, Pencil, Printer, RefreshCw, RotateCcw} from 'lucide-react';
import {scopeFor,type Scope} from '@/lib/catalog';
import {supabase} from '@/lib/supabase/client';
import {money} from '../receipt/model';
import Receipt from '../receipt/Receipt';
import RevisionForm from './RevisionForm';
import {salesPage,receiptFor,type Sale} from './history';
import {journalRevenue,type Journal} from './journal';
import {printJournalSummary} from '@/lib/print/printJournal';

const btnBase = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-sky-50 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-50';
const btnDanger = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-1.5 text-xs font-semibold text-rose-800 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50';
type Panel = 'print'|'edit'|'cancel';

function printJournal(j:Journal, slug:string) {
  return printJournalSummary(`Ringkasan jurnal ${j.journal_no}`, [
    slug,
    `${j.journal_no} · ${j.txn_date}`,
    j.memo || '',
    ...j.journal_lines.map(l=>`${l.coa_accounts?.name || l.account_id}: debit ${money(l.debit)}, kredit ${money(l.credit)}`),
    'Rincian barang dan uang diterima tidak tersedia.',
  ]);
}

function History({slug,target}:{slug:string;target:string}) {
  const [page,setPage] = useState(0), [refresh,reload] = useState(0);
  const [searchInput,setSearchInput] = useState('');
  const [query,setQuery] = useState('');
  const [fromDate,setFromDate] = useState('');
  const [toDate,setToDate] = useState('');
  const [loaded,setLoaded] = useState<{scope:Scope;rows:Sale[];more:boolean}|null>(null);
  const [error,setError] = useState(''), [reason,setReason] = useState('');
  const [selected,select] = useState({id:target,panel:'print' as Panel});
  const [busy,setBusy] = useState(false), lock = useRef(false);
  useEffect(()=>{
    const timer = setTimeout(()=>{
      setQuery(searchInput.trim());
      setPage(0);
    }, 300);
    return ()=>clearTimeout(timer);
  },[searchInput]);
  useEffect(()=>{
    let active = true;
    setLoaded(null); setError(''); setReason('');
    async function load() {
      try {
        const scope = await scopeFor(slug);
        const data = await salesPage(scope.id,page,target,{q:query,from:fromDate,to:toDate});
        if (active) setLoaded({scope,...data});
      } catch(e) {if (active) setError((e as Error).message);}
    }
    void load(); return ()=>{active=false;};
  },[slug,page,target,query,fromDate,toDate,refresh]);
  const hasFilter = Boolean(query || fromDate || toDate);
  function resetFilters() {
    setSearchInput(''); setQuery(''); setFromDate(''); setToDate(''); setPage(0);
  }

  function open(id:string,panel:Panel) {
    select({id:selected.id===id && selected.panel===panel?'':id,panel}); setReason('');
  }
  async function cancel(sale:Sale) {
    const data = receiptFor(sale.stored);
    if (!data || !loaded || !['owner','admin'].includes(loaded.scope.role) || sale.stored.returned_at || sale.stored.replaced_by || !reason.trim() || lock.current) return;
    if (!window.confirm(`Batalkan ${sale.journal.journal_no} dengan retur penuh ${money(data.total)}?`)) return;
    lock.current=true; setBusy(true);
    try {
      const result = await supabase.rpc('pos_return_v2',{p_workspace_id:loaded.scope.id,p_receipt_id:data.id,p_reason:reason.trim()});
      if (result.error) throw result.error;
      setLoaded(null); reload(i=>i+1);
    } catch {setLoaded(null); setError('Pembatalan belum terkonfirmasi. Muat ulang sebelum mencoba lagi.');}
    finally {lock.current=false; setBusy(false);}
  }
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <a className={btnBase} href={`/app/${slug}/kasir`}>
        <ArrowLeft size={15} aria-hidden="true" />
        <span>Kembali ke kasir</span>
      </a>
      <button type="button" className={btnBase} disabled={busy||(!loaded&&!error)} onClick={()=>reload(i=>i+1)}>
        <RefreshCw size={14} aria-hidden="true" />
        <span>Muat ulang</span>
      </button>
    </div>
    <header className="space-y-1">
      <h1 className="text-2xl font-bold text-slate-900">Riwayat transaksi</h1>
      <p className="text-sm text-slate-600">Cetak ulang struk, revisi, atau batalkan transaksi yang sudah tercatat.</p>
    </header>
    {target && <a className={btnBase} href={`/app/${slug}/kasir/riwayat`}>Semua transaksi</a>}
    {!target && (
      <div className="mumtaz-card grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
        <label className="block space-y-1 sm:col-span-3 lg:col-span-2">
          <span className="text-xs font-semibold text-slate-700">Cari pelanggan atau no. jurnal</span>
          <input
            type="search"
            className="mumtaz-input"
            value={searchInput}
            onChange={e=>setSearchInput(e.target.value)}
            placeholder="Nama pelanggan atau nomor transaksi..."
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">Dari tanggal</span>
          <input
            type="date"
            className="mumtaz-input"
            value={fromDate}
            onChange={e=>{setFromDate(e.target.value);setPage(0);}}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">Sampai tanggal</span>
          <input
            type="date"
            className="mumtaz-input"
            value={toDate}
            onChange={e=>{setToDate(e.target.value);setPage(0);}}
          />
        </label>
        {hasFilter && (
          <div className="sm:col-span-3 lg:col-span-4">
            <button type="button" className={btnBase} onClick={resetFilters}>
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reset filter</span>
            </button>
          </div>
        )}
      </div>
    )}
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900">{error}</p>}
    {!loaded&&!error && <p role="status" className="mumtaz-card p-6 text-center text-sm text-slate-600">Memuat transaksi…</p>}
    {loaded && <><ul className="space-y-3">{loaded.rows.map(sale=>{
      const {journal:j,stored} = sale, data = receiptFor(stored);
      const total = data?.total ?? journalRevenue(j.journal_lines);
      const eligible = data && !stored.returned_at && !stored.replaced_by && ['admin','owner'].includes(loaded.scope.role);
      const panel = selected.id===j.id ? selected.panel : null;
      return <li key={j.id} className="mumtaz-card space-y-3 p-4 text-slate-900 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-bold text-slate-900">{j.journal_no}</h2>
              {data && (
                <span className="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-900">
                  {data.method==='cash'?'Tunai':'QRIS'}
                </span>
              )}
              {stored?.returned_at && (
                <span className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
                  Diretur penuh
                </span>
              )}
              {!data && (
                <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  Ringkasan jurnal
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600">{stored ? new Date(stored.at).toLocaleString('id-ID') : j.txn_date}</p>
            {data?.customer_name?.trim() && <p className="text-sm font-medium text-slate-800">Pelanggan: {data.customer_name}</p>}
          </div>
          <strong className="text-lg font-extrabold tabular-nums text-slate-950">{total===null?'Omzet tidak tersedia':money(total)}</strong>
        </div>
        {stored?.returned_at && (
          <p className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-800">
            Diretur {new Date(stored.returned_at).toLocaleString('id-ID')}{stored.return_reason ? ` · Alasan: ${stored.return_reason}` : ''}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          {data && (
            <button type="button" className={btnBase} disabled={busy} aria-expanded={panel==='print'} onClick={()=>open(j.id,'print')}>
              <Printer size={14} aria-hidden="true" />
              <span>Cetak ulang</span>
            </button>
          )}
          {eligible && (
            <>
              <button type="button" className={btnBase} disabled={busy} aria-expanded={panel==='edit'} onClick={()=>open(j.id,'edit')}>
                <Pencil size={14} aria-hidden="true" />
                <span>Edit transaksi</span>
              </button>
              <button type="button" className={btnDanger} disabled={busy} aria-expanded={panel==='cancel'} onClick={()=>open(j.id,'cancel')}>
                <Ban size={14} aria-hidden="true" />
                <span>Batalkan transaksi</span>
              </button>
            </>
          )}
          {stored?.replaces && <a className={btnBase} href={`?receipt=${stored.replaces}`}>Lihat struk asal</a>}
          {stored?.replaced_by && <a className={btnBase} href={`?receipt=${stored.replaced_by}`}>Lihat struk pengganti</a>}
          {!data && (
            <button type="button" className={btnBase} onClick={()=>{if(!printJournal(j,slug))setError('Gagal menyiapkan jendela cetak.');}}>
              <Printer size={14} aria-hidden="true" />
              <span>Cetak ringkasan jurnal</span>
            </button>
          )}
        </div>
        {!data && <p className="text-xs text-slate-600">{stored?'Struk tidak lengkap.':'Tanpa struk asli.'} Hanya data jurnal tersedia; rincian barang, edit, dan pembatalan tidak tersedia.</p>}
        {panel==='print' && data && <div className="border-t border-slate-100 pt-3"><Receipt data={data}/></div>}
        {panel==='edit' && eligible && <div className="border-t border-slate-100 pt-3"><RevisionForm data={data} workspace={loaded.scope.id} done={id=>window.location.assign(`?receipt=${id}`)}/></div>}
        {panel==='cancel' && eligible && <form className="space-y-2 border-t border-slate-100 pt-3" onSubmit={e=>{e.preventDefault();void cancel(sale);}}>
          <p className="text-sm text-slate-700">Seluruh penjualan akan dibalik. Struk asli tetap tersimpan.</p>
          <label className="block space-y-1 text-sm font-medium">Alasan pembatalan<input required disabled={busy} className="mumtaz-input" value={reason} onChange={e=>setReason(e.target.value)}/></label>
          <button className="primary" disabled={busy||!reason.trim()}>Retur penuh · {money(data.total)}</button></form>}
      </li>;
    })}</ul>
      {!loaded.rows.length && <p className="mumtaz-card p-6 text-center text-sm text-slate-600">{target?'Transaksi tidak ditemukan di workspace ini.':hasFilter?'Tidak ada transaksi yang cocok dengan filter.':'Belum ada transaksi penjualan.'}</p>}
      {!target && (
        <nav aria-label="Halaman transaksi" className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button type="button" className={btnBase} disabled={busy||page===0} onClick={()=>setPage(i=>i-1)}>
            <ChevronLeft size={15} aria-hidden="true" />
            <span>Sebelumnya</span>
          </button>
          <span className="text-sm font-semibold text-slate-700">Halaman {page+1}</span>
          <button type="button" className={btnBase} disabled={busy||!loaded.more} onClick={()=>setPage(i=>i+1)}>
            <span>Berikutnya</span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </nav>
      )}
    </>}
  </div>;
}
export default function Page({params,searchParams}:{params:{workspaceSlug:string};searchParams:{receipt?:string}}) {
  const target=searchParams.receipt||'';
  return <History key={params.workspaceSlug+target} slug={params.workspaceSlug} target={target}/>;
}
