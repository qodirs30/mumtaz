import {useRef,useState} from 'react';
import {supabase} from '@/lib/supabase/client';
import {money,snapshot,type ReceiptData} from '../receipt/model';

export default function RevisionForm({data,workspace,done}:{data:ReceiptData;workspace:string;done:(id:string)=>void}) {
 const [quantities,setQty]=useState(data.lines.map(l=>String(l.qty))),[discount,setDiscount]=useState(String(data.discount)),[received,setReceived]=useState(String(data.received)),[reason,setReason]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''); const lock=useRef(false), retry=useRef({signature:'',key:''});
 const total=quantities.reduce((s,q,i)=>s+Math.round(Number(q)*data.lines[i].price*100),0)/100-Number(discount);
 return <details><summary className="underline">Revisi struk</summary><form className="space-y-2" onSubmit={async e=>{e.preventDefault();if(lock.current||!reason.trim()||!window.confirm(`Balikkan ${money(data.total)} dan terbitkan struk pengganti ${money(total)}?`))return;
 const edits={quantities:quantities.map(Number),discount:Number(discount),received:data.method==='cash'?Number(received):total};const signature=JSON.stringify([reason.trim(),edits]);
 lock.current=true;setBusy(true);setError('');try{if(retry.current.signature!==signature)retry.current={signature,key:crypto.randomUUID()};
 const result=await supabase.rpc('pos_revise_v2',{p_workspace_id:workspace,p_receipt_id:data.id,p_key:retry.current.key,p_reason:reason.trim(),p_edits:edits});if(result.error)throw result.error;done(snapshot.parse(result.data).id);
 }catch(e){setError('Revisi belum terkonfirmasi: '+(e as Error).message);}finally{lock.current=false;setBusy(false);}}}>
 <fieldset disabled={busy}>{data.lines.map((l,i)=><label className="block" key={i}>Jumlah {l.name}<input className="mumtaz-input" type="number" required min="0.01" step="0.01" value={quantities[i]} onChange={e=>setQty(quantities.map((q,j)=>i===j?e.target.value:q))}/></label>)}
 <label>Diskon (Rp)<input className="mumtaz-input" type="number" min="0" required value={discount} onChange={e=>setDiscount(e.target.value)}/></label>
 {data.method==='cash'&&<label>Tunai diterima<input className="mumtaz-input" type="number" required min={total} step="0.01" value={received} onChange={e=>setReceived(e.target.value)}/></label>}
 <label>Alasan revisi<input required className="mumtaz-input" value={reason} onChange={e=>setReason(e.target.value)}/></label>
 <button disabled={total<=0||!reason.trim()} className="mumtaz-btn-pink">Terbitkan pengganti · {money(total)}</button></fieldset>{error&&<p role="alert">{error}</p>}</form></details>;
}
