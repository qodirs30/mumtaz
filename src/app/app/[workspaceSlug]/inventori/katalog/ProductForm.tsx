import {useState, FormEvent} from 'react';
import {Item,saveItem} from '@/lib/catalog';
import Barcode from './Barcode';
export default function ProductForm({id,item,categories,close,saved}:{id:string;item:Item|null;categories:string[];close:()=>void;saved:()=>void}){
 const [busy,setBusy]=useState(false),[error,report]=useState('');
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(busy)return;const data=new FormData(e.currentTarget);setBusy(true);report('');try{await saveItem(id,item,data);saved();}catch(e){report(e instanceof Error?e.message:'Gagal menyimpan barang.');setBusy(false);}}
 return <form onSubmit={submit}><fieldset disabled={busy}><legend>{item?'Ubah barang':'Barang baru'}</legend><div className="grid gap-4 sm:grid-cols-2">
 <label>Nama barang<input name="name" defaultValue={item?.name} required autoFocus/></label><label>SKU<input name="sku" defaultValue={item?.sku} required/></label>
 <label>Harga jual (Rp)<input name="sell" type="number" min="0" step="0.01" required defaultValue={item?.sell_price}/></label><label>Harga beli (Rp)<input name="cost" type="number" min="0" step="0.01" required defaultValue={item?.cost_price}/></label>
 {!item&&<label>Stok awal<input name="stock" type="number" min="0" step="0.01" required defaultValue="0"/></label>}
 <label>Kategori<input name="category" list="catalog-categories" defaultValue={item?.category??''} placeholder="Pilih atau ketik kategori"/></label><datalist id="catalog-categories">{categories.map(c=><option key={c} value={c}/>)}</datalist>
 <Barcode initial={item?.barcode??''}/><label>Nomor seri (opsional)<input name="serial" defaultValue={item?.serial_number??''}/></label>
 <label>Foto produk<input name="file" type="file" accept="image/jpeg,image/png,image/webp"/></label><label>Catatan (opsional)<textarea name="notes" defaultValue={item?.notes??''}/></label></div>
 {error&&<p role="alert">{error}</p>}<footer><button type="button" onClick={close}>Batal</button><button className="primary" type="submit">{busy?'Menyimpan…':'Simpan barang'}</button></footer></fieldset></form>;
}
