'use client';

import { useEffect, useRef, useState, FormEvent } from 'react';
import { ImagePlus, Plus } from 'lucide-react';
import { Item, saveItem } from '@/lib/catalog';
import Barcode from './Barcode';

const rupiah = (value: number) => 'Rp ' + Math.round(value).toLocaleString('id-ID');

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
  const [track, setTrack] = useState(item ? item.track_stock !== false : true);
  const [preview, setPreview] = useState('');
  const [photoNote, setPhotoNote] = useState('');
  const objectUrl = useRef('');

  useEffect(() => {
    return () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, []);

  function pickPhoto(file: File | undefined) {
    if (objectUrl.current) {
      URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = '';
    }
    if (!file) {
      setPreview('');
      setPhotoNote('');
      return;
    }
    objectUrl.current = URL.createObjectURL(file);
    setPreview(objectUrl.current);
    setPhotoNote(
      'Asli ' +
        Math.max(1, Math.round(file.size / 1024)) +
        ' KB. Disimpan otomatis sebagai WebP, sisi terpanjang 1000 px, maksimal 150 KB.'
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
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
    <form onSubmit={submit} className="space-y-5">
      <fieldset disabled={busy} className="space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-sky-100 pb-3">
          <div>
            <legend className="text-lg font-bold text-slate-900">
              {item ? 'Ubah barang' : 'Barang atau jasa baru'}
            </legend>
            <p className="mt-0.5 text-xs text-slate-600">Kolom bertanda bintang wajib diisi.</p>
          </div>
          <button
            type="button"
            onClick={close}
            className="rounded-lg px-2.5 py-1 text-sm font-semibold text-slate-600 hover:bg-pink-50 hover:text-pink-800"
          >
            Tutup
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-800 sm:col-span-2">
            Nama barang *
            <input
              name="name"
              defaultValue={item?.name}
              required
              autoFocus
              maxLength={120}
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
              maxLength={40}
              placeholder="Contoh: MMT-001"
              className="mumtaz-input mt-1.5 font-mono uppercase"
            />
          </label>

          <label className="block text-sm font-semibold text-slate-800">
            Kategori
            <input
              name="category"
              list="catalog-categories"
              defaultValue={item?.category ?? ''}
              maxLength={60}
              placeholder="Pilih, atau ketik kategori baru"
              className="mumtaz-input mt-1.5"
            />
            <datalist id="catalog-categories">
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
            <span className="mt-1 flex items-center gap-1 text-xs font-normal text-slate-600">
              <Plus size={12} aria-hidden="true" />
              Ketik nama baru untuk menambah kategori sendiri.
            </span>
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
              placeholder="25000"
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
              placeholder="18000"
              className="mumtaz-input mt-1.5"
            />
          </label>

          {item ? (
            <div className="block text-sm font-semibold text-slate-800">
              Stok saat ini
              <p className="mt-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-sm font-normal text-slate-800">
                {item.track_stock === false
                  ? 'Barang ini tidak dilacak stoknya.'
                  : Number(item.stock ?? 0).toLocaleString('id-ID') + ' unit'}
              </p>
              <span className="mt-1 block text-xs font-normal text-slate-600">
                Stok berubah lewat transaksi kasir dan penyesuaian, bukan dari form ini.
              </span>
            </div>
          ) : (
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

          <div className="sm:col-span-2">
            <Barcode initial={item?.barcode ?? ''} />
          </div>

          <label className="block text-sm font-semibold text-slate-800">
            Serial number (opsional)
            <input
              name="serial"
              defaultValue={item?.serial_number ?? ''}
              maxLength={80}
              placeholder="Nomor seri atau batch"
              className="mumtaz-input mt-1.5 font-mono"
            />
          </label>

          <div className="block text-sm font-semibold text-slate-800">
            Foto produk
            <div className="mt-1.5 flex items-center gap-3">
              {preview ? (
                <img
                  src={preview}
                  alt="Pratinjau foto produk"
                  width={64}
                  height={64}
                  className="h-16 w-16 rounded-xl border border-sky-200 object-cover"
                />
              ) : (
                <span className="flex h-16 w-16 items-center justify-center rounded-xl border border-dashed border-sky-300 text-sky-700">
                  <ImagePlus size={20} aria-hidden="true" />
                </span>
              )}
              <input
                name="file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => pickPhoto(event.target.files?.[0])}
                className="block w-full min-w-0 flex-1 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-100 file:px-3 file:py-2 file:font-semibold file:text-sky-900 hover:file:bg-sky-200"
              />
            </div>
            <span className="mt-1 block text-xs font-normal text-slate-600">
              {photoNote || 'JPG, PNG, atau WebP. Foto dikompres otomatis agar hemat penyimpanan.'}
            </span>
          </div>

          <label className="block text-sm font-semibold text-slate-800">
            Jenis
            <select
              name="kind"
              value={kind}
              onChange={(event) => setKind(event.target.value)}
              className="mumtaz-input mt-1.5"
            >
              <option value="goods">Barang</option>
              <option value="service">Jasa</option>
            </select>
          </label>

          <label className="block text-sm font-semibold text-slate-800">
            Catatan (opsional)
            <textarea
              name="notes"
              rows={2}
              maxLength={300}
              defaultValue={item?.notes ?? ''}
              placeholder="Keterangan tambahan barang"
              className="mumtaz-input mt-1.5"
            />
          </label>

          <label className="flex items-start gap-2 text-sm font-semibold text-slate-800 sm:col-span-2">
            <input
              name="track_stock"
              type="checkbox"
              checked={track}
              onChange={(event) => setTrack(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-400 text-pink-700 focus:ring-pink-500"
            />
            <span>
              Lacak stok barang ini
              <span className="mt-0.5 block text-xs font-normal text-slate-600">
                Matikan untuk jasa atau barang yang stoknya tidak dihitung.
              </span>
            </span>
          </label>
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-pink-200 bg-pink-50 px-3.5 py-2.5 text-sm font-medium text-pink-900">
            {error}
          </p>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-sky-100 pt-3">
          <p className="text-xs text-slate-600">
            {item ? 'Stok saat ini ' + (item.track_stock === false ? 'tidak dilacak' : Number(item.stock ?? 0) + ' unit') + ', harga ' + rupiah(item.sell_price) : 'Barang baru akan langsung tampil di kasir.'}
          </p>
          <div className="flex gap-2.5">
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
          </div>
        </footer>
      </fieldset>
    </form>
  );
}
