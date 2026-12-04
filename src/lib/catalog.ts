import {supabase} from './supabase/client';
import {compressProductPhoto} from './images/compressProductPhoto';
export type Scope={id:string;slug:string;role:string};
export type Item={id:string;sku:string;name:string;barcode:string|null;category:string|null;photo_path:string|null;serial_number:string|null;notes:string|null;stock:number;cost_price:number;sell_price:number;kind:string};
const bucket=supabase.storage.from('catalog-photos');
export async function scopeFor(slug:string):Promise<Scope>{
 const {data,error}=await supabase.rpc('catalog_scope',{p_slug:slug}).maybeSingle<Scope>();
 if(error||!data)throw Error('Masuk dengan akun yang memiliki akses ke workspace ini.');return data;
}
export async function itemsFor(id:string,page:number){
 const {data,error}=await supabase.from('catalog_rows').select('*').eq('workspace_id',id).order('name').order('id').range(page*40,page*40+40);
 if(error)throw Error('Katalog tidak dapat dimuat.');return data as Item[];
}
export async function categoriesFor(id:string){
 const {data,error}=await supabase.from('catalog_categories').select('name').eq('workspace_id',id).order('name');
 if(error)throw Error('Kategori tidak dapat dimuat.');return data.map(c=>String(c.name));
}
export async function photoUrl(path:string){const {data}=await bucket.createSignedUrl(path,3600);return data?.signedUrl;}
export async function saveItem(id:string,item:Item|null,form:FormData){
 const fields:Record<string,string>={};for(const key of ['sku','name','sell','cost','barcode','category','serial','notes',...(item?[]:['stock'])]) fields[key]=String(form.get(key)??'').trim();
 const file=form.get('file');let uploaded:string|undefined;
 if(file instanceof File&&file.size){const photo=await compressProductPhoto(file);const path=`${id}/${crypto.randomUUID()}.webp`;const {error}=await bucket.upload(path,photo);if(error)throw Error('Unggah foto gagal.');uploaded=path;}
 const {error}=await supabase.rpc('catalog_save',{p_workspace:id,p_id:item?.id??null,p_data:{...fields,photo:uploaded??item?.photo_path??null}});
 if(error){ // A lost response may hide a committed transaction. Only remove on a definite SQL rejection.
  if(uploaded&&/^[0-9A-Z]{5}$/.test(error.code))await bucket.remove([uploaded]);
  throw Error(error.code==='23505'?'SKU sudah digunakan.':error.message||'Gagal menyimpan barang.');
 }
 if(uploaded&&item?.photo_path)await bucket.remove([item.photo_path]);
}
