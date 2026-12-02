'use client';
import { useEffect, useRef, useState, FormEvent } from 'react';
import { supabase } from '@/lib/supabase/client';

const fields = { name:'Nama pemasok', contact:'Kontak', email:'Email', phone:'Telepon', npwp:'NPWP', address:'Alamat', bank_account:'Rekening pemasok', notes:'Catatan internal' };
type Row = { id:string; name:string; contact:string|null };
const inputClass = 'block w-full rounded border border-neutral-600 bg-neutral-900 p-2';

export default function Page({params}:{params:{workspaceSlug:string}}) {
  const [user,setUser] = useState<string|null>();
  useEffect(() => {
    const {data} = supabase.auth.onAuthStateChange((_,session) => setUser(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  },[]);
  if (!user) return <main className="p-6"><h1>Pemasok</h1><p role="status">{user === undefined ? 'Memeriksa sesi…' : 'Masuk untuk melihat pemasok.'}</p></main>;
  return <Directory key={`${params.workspaceSlug}:${user}`} slug={params.workspaceSlug}/>;
}

function Directory({slug}:{slug:string}) {
  const [workspace,setWorkspace] = useState('');
  const [rows,setRows] = useState<Row[]>([]);
  const [loading,setLoading] = useState(true), [error,setError] = useState('');
  const [revision,reload] = useState(0), [search,setSearch] = useState(''), [ascending,sort] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null), saving = useRef(false);
  const [busy,setBusy] = useState(false), [saveError,setSaveError] = useState(''), [notice,setNotice] = useState('');
  useEffect(() => {
    let active=true;
    async function load() {
      setLoading(true); setError(''); setWorkspace('');
      const scope = await supabase.rpc('supplier_workspace',{workspace_slug:slug});
      if(scope.error) throw Error('Gagal memuat workspace.');
      if(!scope.data) throw Error('Workspace tidak tersedia untuk akun ini.');
      const result:Row[]=[];
      for(let offset=0;active;offset+=200) {
        const {data,error} = await supabase.from('suppliers').select('id,name,contact').eq('workspace_id',scope.data).order('name').order('id').range(offset,offset+199);
        if(error) throw Error('Gagal memuat daftar pemasok.');
        result.push(...data); if(data.length<200) break;
      }
      if(active){setRows(result);setWorkspace(scope.data);}
    }
    load().catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[slug,revision]);
  async function save(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); if(saving.current || !workspace)return;
    const form=e.currentTarget, data=new FormData(form);
    const values=Object.fromEntries(Object.keys(fields).map(k=>[k,String(data.get(k)??'').trim() || null]));
    if(!values.name){setSaveError('Nama pemasok wajib diisi.');form.querySelector('input')?.focus();return;}
    const more=((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)?.value==='more';
    saving.current=true;setBusy(true);setSaveError('');setNotice('');
    try {
      const res=await supabase.from('suppliers').insert({...values,workspace_id:workspace}).select('id,name,contact').single();
      if(res.error || !res.data) throw Error();
      const row=res.data;setRows(old=>[...old,row]);setSearch('');setNotice('Pemasok disimpan.');form.reset();
      if(more)form.querySelector('input')?.focus();else dialog.current?.close();
    } catch {setSaveError('Gagal mengonfirmasi penyimpanan. Periksa daftar sebelum mencoba lagi.');}
    finally {saving.current=false;setBusy(false);}
  }
  const visible=rows.filter(r=>[r.name,r.contact].some(v=>v?.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))).sort((a,b)=>(ascending?1:-1)*a.name.localeCompare(b.name,'id'));
  return <main className="space-y-5 p-6"><header className="flex flex-wrap items-center gap-4"><h1 className="mr-auto text-2xl font-bold">Pemasok</h1><button disabled title="Impor belum tersedia">Impor</button><button className="rounded bg-emerald-600 p-2" disabled={!workspace} onClick={()=>{setNotice('');setSaveError('');dialog.current?.showModal();}}>Buat pemasok</button></header>
    <div className="flex items-center gap-3"><input className={inputClass} aria-label="Cari pemasok" placeholder="Cari" value={search} onChange={e=>setSearch(e.target.value)}/><span>Filter: 0</span></div>
    {loading?<p role="status">Memuat pemasok…</p>:error?<p role="alert">{error} <button onClick={()=>reload(n=>n+1)}>Coba lagi</button></p>:<><table className="w-full text-left"><thead><tr><th>No.</th><th aria-sort={ascending?'ascending':'descending'}><button onClick={()=>sort(!ascending)}>Nama {ascending?'⌄':'⌃'}</button></th><th>Kontak</th><th>Tagihan</th><th>Hutang</th></tr></thead><tbody>{visible.map((r,i)=><tr key={r.id}><td>{i+1}</td><td>{r.name}</td><td>{r.contact || '—'}</td><td>—</td><td>—</td></tr>)}</tbody></table>{!visible.length && <p className="text-center font-bold"><span aria-hidden="true" className="text-emerald-400">⊗ </span>Tidak ada data yang ditemukan</p>}</>}
    <p role="status">{notice}</p><dialog ref={dialog} aria-labelledby="supplier-title" onCancel={e=>{if(saving.current)e.preventDefault();}} onClose={e=>e.currentTarget.querySelector('form')?.reset()} className="w-full max-w-xl rounded bg-neutral-950 p-6 text-white backdrop:bg-black/70"><h2 id="supplier-title" className="mb-4 text-xl font-bold">Buat pemasok</h2><form onSubmit={save}><div className="grid gap-3 sm:grid-cols-2">{Object.entries(fields).map(([k,label],i)=><label key={k} className={i>=4?'sm:col-span-2':''}>{label}{i===0?'*':''}{i>=5?<textarea className={inputClass} name={k}/>:<input className={inputClass} name={k} type={k==='email'?'email':k==='phone'?'tel':'text'} required={i===0} autoFocus={i===0}/>} {k==='bank_account'&&<small>Rekening resmi pemasok. Waspadai permintaan transfer ke rekening yang berbeda.</small>}</label>)}</div>{saveError&&<p role="alert">{saveError}</p>}<fieldset disabled={busy} className="mt-5 flex flex-wrap gap-4"><button className="rounded bg-emerald-600 px-3" type="submit">Buat</button><button type="submit" value="more">Buat &amp; buat lainnya</button><button type="button" onClick={()=>dialog.current?.close()}>Batal</button></fieldset></form></dialog>
  </main>;
}
