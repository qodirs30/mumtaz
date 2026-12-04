import { supabase } from './supabase/client';
import { compressProductPhoto } from './images/compressProductPhoto';

export type Scope = { id: string; slug: string; role: string };
export type Item = {
  id: string;
  sku: string;
  name: string;
  barcode: string | null;
  category: string | null;
  photo_path: string | null;
  serial_number: string | null;
  notes: string | null;
  stock: number;
  cost_price: number;
  sell_price: number;
  kind: string;
  track_stock: boolean;
  is_active: boolean;
  show_in_pos: boolean;
};
export type Page = { rows: Item[]; total: number };

const bucket = supabase.storage.from('catalog-photos');
export const PAGE_SIZE = 40;

export async function scopeFor(slug: string): Promise<Scope> {
  const { data, error } = await supabase.rpc('catalog_scope', { p_slug: slug }).maybeSingle<Scope>();
  if (error || !data) throw Error('Masuk dengan akun yang memiliki akses ke workspace ini.');
  return data;
}

export async function itemsFor(
  id: string,
  page: number,
  filter?: { q?: string; category?: string }
): Promise<Page> {
  const from = page * PAGE_SIZE;
  let query = supabase
    .from('catalog_rows')
    .select('*', { count: 'exact' })
    .eq('workspace_id', id);
  const q = (filter?.q ?? '').replace(/[(),.*%]/g, ' ').trim();
  if (q) query = query.or(`name.ilike.%${q}%,sku.ilike.%${q}%,barcode.ilike.%${q}%`);
  if (filter?.category) query = query.eq('category', filter.category);
  const { data, error, count } = await query
    .order('name')
    .order('id')
    .range(from, from + PAGE_SIZE - 1);
  if (error) throw Error('Katalog tidak dapat dimuat.');
  const rows = ((data ?? []) as Item[]).map((row) => ({
    ...row,
    kind: row.kind ?? 'goods',
    track_stock: row.track_stock !== false,
    is_active: row.is_active !== false,
    show_in_pos: row.show_in_pos !== false,
  }));
  return { rows, total: count ?? rows.length };
}

export async function categoriesFor(id: string) {
  const { data, error } = await supabase
    .from('catalog_categories')
    .select('name')
    .eq('workspace_id', id)
    .order('name');
  if (error) throw Error('Kategori tidak dapat dimuat.');
  return (data ?? []).map((c) => String(c.name));
}

export async function photoUrls(paths: string[]) {
  const unique = Array.from(new Set(paths.filter(Boolean)));
  if (unique.length === 0) return {} as Record<string, string>;
  const { data } = await bucket.createSignedUrls(unique, 3600);
  const map: Record<string, string> = {};
  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) map[entry.path] = entry.signedUrl;
  }
  return map;
}

export async function saveItem(id: string, item: Item | null, form: FormData) {
  const keys = ['sku', 'name', 'sell', 'cost', 'barcode', 'category', 'serial', 'notes', 'kind', ...(item ? [] : ['stock'])];
  const fields: Record<string, string> = {};
  for (const key of keys) fields[key] = String(form.get(key) ?? '').trim();
  fields.track_stock = form.get('track_stock') === 'on' ? 'true' : 'false';
  if (item) fields.show_in_pos = String(item.show_in_pos !== false);

  const file = form.get('file');
  let uploaded: string | undefined;
  if (file instanceof File && file.size) {
    const photo = await compressProductPhoto(file);
    const path = `${id}/${crypto.randomUUID()}.webp`;
    const { error } = await bucket.upload(path, photo);
    if (error) throw Error('Unggah foto gagal.');
    uploaded = path;
  }

  const { error } = await supabase.rpc('catalog_save', {
    p_workspace: id,
    p_id: item?.id ?? null,
    p_data: { ...fields, photo: uploaded ?? item?.photo_path ?? null },
  });
  if (error) {
    if (uploaded && /^[0-9A-Z]{5}$/.test(error.code)) await bucket.remove([uploaded]);
    throw Error(error.code === '23505' ? 'SKU sudah digunakan.' : error.message || 'Gagal menyimpan barang.');
  }
  if (uploaded && item?.photo_path) await bucket.remove([item.photo_path]);
}

export async function toggleFlags(id: string, item: Item, active: boolean, pos: boolean) {
  const { error } = await supabase.rpc('catalog_set_flags', {
    p_workspace: id,
    p_id: item.id,
    p_active: active,
    p_pos: pos,
  });
  if (error) throw Error(error.message || 'Status barang tidak dapat diubah.');
}
