'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Receipt from '../kasir/receipt/Receipt';
import { supabase } from '@/lib/supabase/client';
import css from './profile.module.css';

export type Profile = { name: string; address: string; paper_mm: number; logo_path: string | null; qris_path: string | null; social_media?: string | null };
type Props = { id: string; role: string; profile: Profile; exists: boolean; logo: Blob | null; qris: Blob | null };
function useImage(blob: Blob | null) {
  const [url, setUrl] = useState('');
  useEffect(() => { const next = blob ? URL.createObjectURL(blob) : ''; setUrl(next); return () => { if (next) URL.revokeObjectURL(next); }; }, [blob]);
  return url;
}
export default function ProfileEditor(props: Props) {
  const [draft, edit] = useState(props.profile), [exists, setExists] = useState(props.exists);
  const [files, setFiles] = useState<{logo?: File; qris?: File}>({});
  const [status, report] = useState(''), [busy, setBusy] = useState(false);
  const [savedImages, setSavedImages] = useState({logo: props.logo, qris: props.qris});
  const logo = useImage(files.logo || savedImages.logo), qris = useImage(files.qris || savedImages.qris);
  const editable = ['owner','admin'].includes(props.role);
  function change(values: Partial<Profile>) { report(''); edit({ ...draft, ...values }); }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!editable || busy) return;
    const form = event.currentTarget;
    setBusy(true); report('');
    try {
      const values: Partial<Profile> = {
        name: draft.name.trim(),
        address: draft.address.trim(),
        paper_mm: draft.paper_mm,
        social_media: (draft.social_media ?? '').trim() || null,
      };
      if (!values.name) throw Error('Isi nama toko terlebih dahulu.');
      for (const kind of ['logo','qris'] as const) {
        const file = files[kind]; if (!file) continue;
        if (kind === 'qris' && props.role !== 'owner') throw Error('Hanya owner dapat mengganti QRIS.');
        const ext = file.type === 'image/png' ? 'png' : 'jpg';
        const path = `${props.id}/${kind}/${crypto.randomUUID()}.${ext}`;
        const image = new Image(); image.src = kind === 'logo' ? logo : qris; await image.decode();
        const result = await supabase.storage.from('store-profile').upload(path,file,{ upsert:false });
        if (result.error) throw result.error;
        values[`${kind}_path`] = path;
      }
      const table = supabase.from('store_profiles');
      const query = exists ? table.update(values).eq('workspace_id',props.id) : table.insert({...values,workspace_id:props.id});
      const result = await query.select('workspace_id').single();
      if (result.error || result.data.workspace_id !== props.id) throw result.error || Error('Perubahan tidak terkonfirmasi.');
      edit({...draft,...values}); setExists(true); setSavedImages({logo: files.logo || savedImages.logo, qris: files.qris || savedImages.qris}); setFiles({});
      form.querySelectorAll<HTMLInputElement>('input[type=file]').forEach(input => { input.value=''; }); report('Profil tersimpan.');
    } catch (e) { report('Penyimpanan tidak terkonfirmasi: '+((e as Error).message || 'Periksa koneksi.')); } finally { setBusy(false); }
  }
  function picker(kind: 'logo'|'qris', label: string) {
    return <label>{label}<input type="file" accept="image/jpeg,image/png" disabled={!editable || (kind==='qris' && props.role!=='owner')} onChange={e => {
      const file=e.target.files?.[0]; const valid=!file || (['image/jpeg','image/png'].includes(file.type) && file.size>0 && file.size<=5242880);
      if (!valid) e.target.value=''; setFiles({...files,[kind]:valid ? file : undefined}); report(valid ? '' : 'Pilih PNG atau JPEG, maksimal 5 MiB.');
    }}/></label>;
  }
  return <div className={css.layout}><form onSubmit={save}><fieldset disabled={!editable || busy}><legend>Identitas pada struk</legend><label>Nama toko<input required maxLength={120} value={draft.name} onChange={e=>change({name:e.target.value})}/></label><label>Alamat<textarea maxLength={500} value={draft.address} onChange={e=>change({address:e.target.value})}/></label><label>Sosmed toko (tampil di bawah struk)<textarea rows={2} maxLength={200} placeholder="Contoh: IG @mumtaz.id · WA 0812-3456-7890" value={draft.social_media ?? ''} onChange={e=>change({social_media:e.target.value})}/></label>{picker('logo','Logo toko')}{picker('qris','QRIS statis')}<small>PNG atau JPEG, maksimal 5 MiB. Hanya owner dapat mengganti QRIS. Gambar disimpan tanpa kompresi ulang.</small><label>Lebar kertas<select value={draft.paper_mm} onChange={e=>change({paper_mm:Number(e.target.value)})}><option value={58}>58 mm</option><option value={80}>80 mm</option></select></label>{editable && <button className={css.save}>{busy?'Menyimpan…':'Simpan profil'}</button>}</fieldset>{!editable && <p>Anda dapat melihat profil dan menguji cetak.</p>}<p role="status">{status}</p></form><section className={css.preview}><h2>Pratinjau struk</h2><Receipt sample previewLogo={logo} data={{id:'CONTOH',at:'2026-01-01T05:00:00Z',store:{...draft,paper_mm:draft.paper_mm===80?80:58},lines:[{name:'Barang contoh',sku:'A01',qty:2,price:100000}],subtotal:200000,discount:20000,total:180000,method:'cash',received:200000}}/><small>Pilih kertas {draft.paper_mm} mm dan skala 100% di dialog cetak.</small></section>{qris && <section><h2>QRIS statis</h2><img src={qris} alt="QRIS toko" className="w-48"/></section>}</div>;
}
