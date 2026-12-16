'use client';
import {useEffect,useRef,useState} from 'react';
import {scopeFor,type Scope} from '@/lib/catalog';
import {supabase} from '@/lib/supabase/client';
import {money} from '../receipt/model';
import Receipt from '../receipt/Receipt';
import RevisionForm from './RevisionForm';
import {salesPage,receiptFor,type Sale} from './history';
import {journalRevenue,type Journal} from './journal';

const action = 'inline-flex min-h-11 items-center rounded px-2 underline underline-offset-4 hover:bg-sky-100 active:bg-sky-200 disabled:no-underline disabled:opacity-50 disabled:cursor-not-allowed';
type Panel = 'print'|'edit'|'cancel';

function printJournal(j:Journal, slug:string) {
  const win = window.open('','_blank');
  if (!win) return false;
  win.opener = null;
  win.document.title = `Ringkasan jurnal ${j.journal_no}`;
  const title = win.document.createElement('h1');
  title.textContent = 'Ringkasan jurnal (bukan struk asli)';
  win.document.body.append(title);
  for (const text of [slug, `${j.journal_no} · ${j.txn_date}`, j.memo,
    ...j.journal_lines.map(l=>`${l.coa_accounts?.name || l.account_id}: debit ${money(l.debit)}, kredit ${money(l.credit)}`),
    'Rincian barang dan uang diterima tidak tersedia.']) {
    if (!text) continue;
    const line = win.document.createElement('p'); line.textContent = text; win.document.body.append(line);
  }
  win.print(); return true;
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
    <a className={action} href={`/app/${slug}/kasir`}>Kembali ke kasir</a>
    <header className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-bold">Riwayat transaksi</h1>
      <button className={action} disabled={busy||(!loaded&&!error)} onClick={()=>reload(i=>i+1)}>Muat ulang</button></header>
    {target && <a className={action} href={`/app/${slug}/kasir/riwayat`}>Semua transaksi</a>}
    {!target && (
      <div className="mumtaz-card grid gap-3 p-3 sm:grid-cols-3 lg:grid-cols-4">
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
            <button type="button" className={action} onClick={resetFilters}>Reset filter</button>
          </div>
        )}
      </div>
    )}
    {error && <p role="alert">{error}</p>}
    {!loaded&&!error && <p role="status">Memuat transaksi…</p>}
    {loaded && <><ul className="divide-y divide-slate-300 rounded-xl border border-slate-300 bg-white text-slate-900">{loaded.rows.map(sale=>{
      const {journal:j,stored} = sale, data = receiptFor(stored);
      const total = data?.total ?? journalRevenue(j.journal_lines);
      const eligible = data && !stored.returned_at && !stored.replaced_by && ['admin','owner'].includes(loaded.scope.role);
      const panel = selected.id===j.id ? selected.panel : null;
      const toggle = (key:Panel,label:string) => <button className={action} disabled={busy} aria-expanded={panel===key} onClick={()=>open(j.id,key)}>{label}</button>;
      return <li key={j.id} className="p-3 sm:p-4 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap justify-between gap-x-6"><div><h2 className="font-semibold">{j.journal_no}</h2>
          <p className="text-sm">{stored ? new Date(stored.at).toLocaleString('id-ID') : j.txn_date}{data && ` · ${data.method==='cash'?'Tunai':'QRIS'}`}</p>
          {data?.customer_name?.trim() && <p>Pelanggan: {data.customer_name}</p>}</div>
          <strong className="tabular-nums">{total===null?'Omzet tidak tersedia':money(total)}</strong></div>
        {stored?.returned_at && <p>Diretur penuh · {new Date(stored.returned_at).toLocaleString('id-ID')}</p>}
        {stored?.return_reason && <p>Alasan: {stored.return_reason}</p>}
        <div className="flex flex-wrap items-center gap-x-2">
          {data ? toggle('print','Cetak ulang') : null}
          {eligible && <>{toggle('edit','Edit transaksi')}{toggle('cancel','Batalkan transaksi')}</>}
          {stored?.replaces && <a className={action} href={`?receipt=${stored.replaces}`}>Lihat struk asal</a>}
          {stored?.replaced_by && <a className={action} href={`?receipt=${stored.replaced_by}`}>Lihat struk pengganti</a>}
        </div>
        {!data && <><p className="text-sm">{stored?'Struk tidak lengkap.':'Tanpa struk asli.'} Hanya data jurnal tersedia. Rincian barang, cetak struk, edit, dan pembatalan tidak tersedia.</p>
          <button className={action} onClick={()=>{if(!printJournal(j,slug))setError('Izinkan jendela cetak lalu coba lagi.');}}>Cetak ringkasan jurnal</button></>}
        {panel==='print' && data && <Receipt data={data}/>}
        {panel==='edit' && eligible && <RevisionForm data={data} workspace={loaded.scope.id} done={id=>window.location.assign(`?receipt=${id}`)}/>}
        {panel==='cancel' && eligible && <form className="space-y-2" onSubmit={e=>{e.preventDefault();void cancel(sale);}}>
          <p>Seluruh penjualan akan dibalik. Struk asli tetap tersimpan.</p>
          <label className="block">Alasan pembatalan<input required disabled={busy} className="mumtaz-input" value={reason} onChange={e=>setReason(e.target.value)}/></label>
          <button className="primary" disabled={busy||!reason.trim()}>Retur penuh · {money(data.total)}</button></form>}
      </li>;
    })}</ul>
      {!loaded.rows.length && <p>{target?'Transaksi tidak ditemukan di workspace ini.':hasFilter?'Tidak ada transaksi yang cocok dengan filter.':'Belum ada transaksi penjualan.'}</p>}
      {!target && <nav aria-label="Halaman transaksi" className="flex flex-wrap items-center gap-3"><button className={action} disabled={busy||page===0} onClick={()=>setPage(i=>i-1)}>Sebelumnya</button>
        <span>Halaman {page+1}</span><button className={action} disabled={busy||!loaded.more} onClick={()=>setPage(i=>i+1)}>Berikutnya</button></nav>}
    </>}
  </div>;
}
export default function Page({params,searchParams}:{params:{workspaceSlug:string};searchParams:{receipt?:string}}) {
  const target=searchParams.receipt||'';
  return <History key={params.workspaceSlug+target} slug={params.workspaceSlug} target={target}/>;
}
