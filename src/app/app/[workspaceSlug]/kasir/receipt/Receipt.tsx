'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {supabase} from '@/lib/supabase/client';
import {money,type ReceiptData} from './model';
import css from './receipt.module.css';

export function Ticket({data:r,logo,sample=false}:{data:ReceiptData;logo?:string;sample?:boolean}) {
  const row=(label:string,n:number)=><div className={css.row}><span>{label}</span><span>{money(n)}</span></div>;
  return <article className={css.paper} style={{width:`${r.store.paper_mm}mm`}}>
    {logo && <img src={logo} className={css.logo} alt="Logo toko"/>}<strong>{r.store.name}</strong><div>{r.store.address}</div>
    <hr/>{sample && <b>UJI CETAK · Bukan bukti transaksi</b>}<div>{r.id}</div><div>{new Date(r.at).toLocaleString('id-ID')}</div>
    {r.customer_name && <div>Pelanggan: {r.customer_name}</div>}<hr/>
    {r.lines.map((line,i)=><div className={css.item} key={i}><b>{line.name}</b> {line.sku}{row(`${line.qty} × ${money(line.price)}`,line.qty*line.price)}</div>)}<hr/>
    {row('Subtotal',r.subtotal)}{r.discount>0 && row('Diskon',-r.discount)}<strong>{row('Total',r.total)}</strong>
    {row(r.method==='cash'?'Tunai':'QRIS',r.received)}{r.method==='cash' && row('Kembali',r.received-r.total)}<hr/>Terima kasih sudah berbelanja.
  </article>;
}
export default function Receipt({data,previewLogo,sample=false}:{data:ReceiptData;previewLogo?:string;sample?:boolean}) {
  const [asset,setAsset]=useState({path:'',url:''}), [error,setError]=useState(''),[mounted,setMounted]=useState(false);
  const root=useRef<HTMLDivElement>(null),path=data.store.logo_path;
  useEffect(()=>{setMounted(true);},[]);
  useEffect(()=>{let active=true;setError('');if(path && previewLogo===undefined) void supabase.storage.from('store-profile').createSignedUrl(path,3600).then(({data,error})=>{if(active){if(error)setError('Logo tidak dapat dimuat.');else setAsset({path,url:data.signedUrl});}});return ()=>{active=false;};},[path,previewLogo]);
  const logo=previewLogo??(asset.path===path?asset.url:'');
  const ticket=<Ticket data={data} logo={logo} sample={sample}/>;
  return <>{ticket}<button type="button" className="mumtaz-btn-primary" disabled={!mounted || (!!path&&!logo)} onClick={async()=>{try{await Promise.all(Array.from(root.current!.querySelectorAll('img'),im=>im.decode()));window.print();}catch{setError('Gambar belum siap dicetak.');}}}>{sample?'Uji cetak':'Cetak struk'}</button>{error && <p role="alert">{error}</p>}{mounted && createPortal(<div ref={root} className={css.print}>{ticket}</div>,document.body)}</>;
}
