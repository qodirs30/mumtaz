import { useState, FormEvent } from 'react';
import { Item, saveItem } from '@/lib/catalog';
import Barcode from './Barcode';

export default function ProductForm({
  id,
  item,
  categories,
  close,
  saved,
}: {
  id: string;
  item: Item | null;
  categories: string[];
  close: () => void;
  saved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [kind, setKind] = useState(item?.kind === 'service' ? 'service' : 'goods');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      await saveItem(id, item, data);
      saved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan barang.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset disabled={busy} className="space-y-4">
        <div className="flex items-center justify-between border-b border-sky-100 pb-3">
          <legend className="text-lg font-bold text-slate-900">
            {item ? 'Ubah barang' : 'Barang atau jasa baru'}
          </legend>
          <button
            type="button"
            onClick={close}
            aria-label="Tutup formulir barang"
            className="rounded-lg px-2.5 py-1 text-sm font-semibold text-slate-600 hover:bg-pink-50 hover:text-pink-800"
          >
            Tutup
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-800">
            Nama barang *
            <input
              name="name"
              defaultValue={item?.name}
              required
              autoFocus
              placeholder="Contoh: Susu UHT 1 liter"
              className="mumtaz-input mt-1.5"
            />
          </label>

          <label className="block text-sm font-semibold text-slate-800">
            SKU atau kode *
            <input
              name="sku"
              defaultValue={item?.sku}
              required
              placeholder="Contoh: MMT-001"
              className="mumtaz-input mt-1.5 font-mono"
            />
          </label>

          <label className="block text-sm font-semibold text-slate-800">
            Harga jual (Rp) *
            <input
              name="sell"
              type="number"
              min="0"
              step="1"
              required
              defaultValue={item?.sell_price}
              className="mumtaz-input mt-1.5"
            />
          </label>

          <label className="block text-sm font-semibold text-slate-800">
            Harga beli atau modal (Rp) *
            <input
              name="cost"
              type="number"
              min="0"
              step="1"
              required
              defaultValue={item?.cost_price}
              className="mumtaz-input mt-1.5"
            />
          </label>

          <label className="block text-sm font-semibold text-slate-800">
            Jenis
            <select
              name="kind"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              className="mumtaz-input mt-1.5"
            >
              <option value="goods">Barang</option>
              <option value="service">Jasa</option>
            </select>
          </label>

          {!item && (
            <label className="block text-sm font-semibold text-slate-800">
              Stok awal
              <input
                name="stock"
                type="number"
                min="0"
                step="1"
                required
                defaultValue="0"
                className="mumtaz-input mt-1.5"
              />
            </label>
          )}

          <label className="block text-sm font-semibold text-slate-800">
            Kategori
            <input
              name="category"
              list="catalog-categories"
              defaultValue={item?.category ?? ''}
              placeholder="Pilih atau ketik kategori baru"
              className="mumtaz-input mt-1.5"
            />
            <datalist id="catalog-categories">
              {categories.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </label>

          <div className="sm:col-span-2">
            <Barcode initial={item?.barcode ?? ''} />
          </div>

          <label className="block text-sm font-semibold text-slate-800">
            Nomor seri (opsional)
            <input
              name="serial"
              defaultValue={item?.serial_number ?? ''}
              placeholder="SN atau batch"
              className="mumtaz-input mt-1.5"
            />
          </label>

          <label className="block text-sm font-semibold text-slate-800">
            Foto produk (otomatis jadi WebP)
            <input
              name="file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="mt-1.5 block w-full text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-100 file:px-3 file:py-2 file:font-semibold file:text-sky-900 hover:file:bg-sky-200"
            />
          </label>

          <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 sm:col-span-2">
            <input
              name="track_stock"
              type="checkbox"
              defaultChecked={item ? item.track_stock !== false : kind === 'goods'}
              className="h-4 w-4 rounded border-slate-400 text-pink-700 focus:ring-pink-500"
            />
            Lacak stok barang ini
          </label>

          <label className="block text-sm font-semibold text-slate-800 sm:col-span-2">
            Catatan (opsional)
            <textarea
              name="notes"
              rows={2}
              defaultValue={item?.notes ?? ''}
              placeholder="Keterangan tambahan barang"
              className="mumtaz-input mt-1.5"
            />
          </label>
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-pink-200 bg-pink-50 px-3.5 py-2.5 text-sm font-medium text-pink-900">
            {error}
          </p>
        )}

        <footer className="flex justify-end gap-2.5 border-t border-sky-100 pt-3">
          <button
            type="button"
            onClick={close}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button type="submit" className="mumtaz-btn-pink">
            {busy ? 'Menyimpan...' : 'Simpan barang'}
          </button>
        </footer>
      </fieldset>
    </form>
  );
}
