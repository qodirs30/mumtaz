'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Boxes, ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import {
  PAGE_SIZE,
  categoriesFor,
  itemsFor,
  photoUrls,
  scopeFor,
  toggleFlags,
  type Item,
  type Scope,
} from '@/lib/catalog';
import ProductForm from './ProductForm';
import OpnameModal from './OpnameModal';

const rupiah = (value: number) => 'Rp ' + Math.round(value).toLocaleString('id-ID');

function margin(item: Item) {
  const sell = Number(item.sell_price);
  const cost = Number(item.cost_price);
  if (!sell || sell <= 0) return '-';
  return (((sell - cost) / sell) * 100).toFixed(1).replace('.', ',') + '%';
}

export default function InventoriKatalogPage({ params }: { params: { workspaceSlug: string } }) {
  const [scope, setScope] = useState<Scope | null>(null);
  const [rows, setRows] = useState<Item[]>([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<string[]>([]);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, reload] = useState(0);
  const [editing, setEditing] = useState<{ open: boolean; item: Item | null }>({ open: false, item: null });
  const [opnameItem, setOpnameItem] = useState<Item | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const next = scope ?? (await scopeFor(params.workspaceSlug));
        if (!scope) setScope(next);
        const [result, cats] = await Promise.all([
          itemsFor(next.id, page, { q: query, category: selectedCat }),
          categoriesFor(next.id),
        ]);
        if (!active) return;
        setRows(result.rows);
        setTotal(result.total);
        setCategories(cats);
        const signed = await photoUrls(result.rows.map((row) => row.photo_path ?? ''));
        if (active) setPhotos(signed);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Gagal memuat katalog.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [params.workspaceSlug, page, query, selectedCat, revision, scope]);

  const canEdit = scope ? ['owner', 'admin'].includes(scope.role) : false;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const firstRow = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const lastRow = Math.min(total, page * PAGE_SIZE + rows.length);

  const refresh = useCallback(() => reload((n) => n + 1), []);

  async function flip(item: Item, active: boolean, pos: boolean) {
    if (!scope) return;
    setNotice('');
    setError('');
    try {
      await toggleFlags(scope.id, item, active, pos);
      setRows((old) => old.map((row) => (row.id === item.id ? { ...row, is_active: active, show_in_pos: pos } : row)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Status barang tidak dapat diubah.');
    }
  }

  const summary = useMemo(() => {
    if (loading) return '';
    if (total === 0) return 'Belum ada barang';
    return 'Menampilkan ' + firstRow + '-' + lastRow + ' dari ' + total + ' barang';
  }, [loading, total, firstRow, lastRow]);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-sky-800">Inventori / {params.workspaceSlug}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Katalog Barang dan Jasa</h1>
        </div>
        {canEdit && (
          <button type="button" onClick={() => setEditing({ open: true, item: null })} className="mumtaz-btn-pink">
            <Plus size={17} aria-hidden="true" />
            <span>Buat barang/jasa</span>
          </button>
        )}
      </header>

      <div className="mumtaz-card flex flex-col gap-3 p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, SKU, atau barcode"
            aria-label="Cari barang"
            className="mumtaz-input pl-10"
          />
        </div>
        <select
          aria-label="Filter kategori"
          value={selectedCat}
          onChange={(e) => {
            setSelectedCat(e.target.value);
            setPage(0);
          }}
          className="mumtaz-input sm:w-56"
        >
          <option value="">Semua kategori</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {notice && (
        <p role="status" className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm font-medium text-sky-900">
          {notice}
        </p>
      )}

      {error && (
        <div role="alert" className="mumtaz-card flex flex-wrap items-center justify-between gap-3 border-pink-300 bg-pink-50 p-4 text-sm text-pink-900">
          <span className="flex items-center gap-2">
            <AlertCircle size={17} className="text-pink-700" aria-hidden="true" />
            {error}
          </span>
          <button type="button" onClick={refresh} className="font-bold underline">
            Coba lagi
          </button>
        </div>
      )}

      {loading ? (
        <p role="status" className="mumtaz-card p-8 text-center text-sm font-medium text-slate-700">
          Memuat katalog...
        </p>
      ) : rows.length === 0 ? (
        <div className="mumtaz-card space-y-2 p-10 text-center">
          <Boxes size={30} className="mx-auto text-sky-700" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900">
            {total === 0 && !query && !selectedCat ? 'Katalog masih kosong' : 'Tidak ada data yang ditemukan'}
          </h2>
          <p className="text-sm text-slate-700">
            {total === 0 && !query && !selectedCat
              ? 'Klik Buat barang/jasa untuk menambah barang pertama.'
              : 'Ubah kata kunci atau filter kategori.'}
          </p>
        </div>
      ) : (
        <div className="mumtaz-card overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-sky-100 bg-sky-50/70 text-xs font-bold uppercase tracking-wide text-slate-700">
                <th className="w-12 p-3">No.</th>
                <th className="w-16 p-3">Foto</th>
                <th className="p-3">Nama</th>
                <th className="p-3">Kategori</th>
                <th className="p-3">Jenis</th>
                <th className="p-3 text-right">Stok</th>
                <th className="p-3 text-right">Harga</th>
                <th className="p-3 text-right">HPP</th>
                <th className="p-3 text-right">Margin</th>
                <th className="p-3 text-center">Aktif</th>
                <th className="p-3 text-center">Di POS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100">
              {rows.map((item, index) => (
                <tr key={item.id} className="transition-colors hover:bg-pink-50/40">
                  <td className="p-3 text-slate-600">{page * PAGE_SIZE + index + 1}</td>
                  <td className="p-3">
                    {item.photo_path && photos[item.photo_path] ? (
                      <img
                        src={photos[item.photo_path]}
                        alt={'Foto ' + item.name}
                        width={40}
                        height={40}
                        className="h-10 w-10 rounded-lg border border-sky-200 object-cover"
                      />
                    ) : (
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-sky-300 text-xs text-slate-500">
                        -
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => canEdit && setEditing({ open: true, item })}
                      className="text-left font-semibold text-slate-900 hover:text-pink-800 hover:underline"
                    >
                      {item.name}
                    </button>
                    <span className="block font-mono text-xs text-slate-600">{item.sku}</span>
                  </td>
                  <td className="p-3">
                    {item.category ? (
                      <span className="inline-block rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-900">
                        {item.category}
                      </span>
                    ) : (
                      <span className="text-slate-500">-</span>
                    )}
                  </td>
                  <td className="p-3 text-slate-700">{item.kind === 'service' ? 'Jasa' : 'Barang'}</td>
                  <td className="p-3 text-right font-semibold text-slate-900">
                    {item.track_stock === false ? (
                      '-'
                    ) : canEdit && item.kind === 'goods' && item.is_active ? (
                      <button
                        type="button"
                        onClick={() => setOpnameItem(item)}
                        title="Sesuaikan stok fisik (Stock Opname)"
                        className="rounded-md px-2 py-1 text-right font-semibold text-slate-900 underline decoration-sky-400 underline-offset-4 hover:bg-sky-50 hover:text-sky-900"
                      >
                        {Number(item.stock ?? 0).toLocaleString('id-ID')}
                      </button>
                    ) : (
                      Number(item.stock ?? 0).toLocaleString('id-ID')
                    )}
                  </td>
                  <td className="p-3 text-right font-bold text-pink-800">{rupiah(item.sell_price)}</td>
                  <td className="p-3 text-right text-slate-700">{rupiah(item.cost_price)}</td>
                  <td className="p-3 text-right text-slate-700">{margin(item)}</td>
                  <td className="p-3 text-center">
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => flip(item, !item.is_active, item.show_in_pos)}
                      aria-pressed={item.is_active}
                      className={
                        'rounded-lg border px-2.5 py-1 text-xs font-bold ' +
                        (item.is_active
                          ? 'border-sky-300 bg-sky-50 text-sky-900'
                          : 'border-slate-300 bg-white text-slate-600')
                      }
                    >
                      {item.is_active ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                  <td className="p-3 text-center">
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => flip(item, item.is_active, !item.show_in_pos)}
                      aria-pressed={item.show_in_pos}
                      className={
                        'rounded-lg border px-2.5 py-1 text-xs font-bold ' +
                        (item.show_in_pos
                          ? 'border-pink-300 bg-pink-50 text-pink-900'
                          : 'border-slate-300 bg-white text-slate-600')
                      }
                    >
                      {item.show_in_pos ? 'Tampil' : 'Sembunyi'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-700">{summary}</p>
        {pages > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((old) => Math.max(0, old - 1))}
              disabled={page === 0}
              className="flex min-h-10 items-center gap-1 rounded-lg border border-sky-200 bg-white px-3 text-sm font-semibold text-slate-700 disabled:opacity-50"
            >
              <ChevronLeft size={15} aria-hidden="true" />
              Sebelumnya
            </button>
            <span className="text-sm font-semibold text-slate-800">
              {page + 1} / {pages}
            </span>
            <button
              type="button"
              onClick={() => setPage((old) => Math.min(pages - 1, old + 1))}
              disabled={page >= pages - 1}
              className="flex min-h-10 items-center gap-1 rounded-lg border border-sky-200 bg-white px-3 text-sm font-semibold text-slate-700 disabled:opacity-50"
            >
              Berikutnya
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {editing.open && scope && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 sm:items-center">
          <div className="mumtaz-card my-auto w-full max-w-2xl p-6 shadow-xl">
            <ProductForm
              id={scope.id}
              item={editing.item}
              categories={categories}
              close={() => setEditing({ open: false, item: null })}
              saved={() => {
                setEditing({ open: false, item: null });
                setNotice('Barang tersimpan.');
                refresh();
              }}
            />
          </div>
        </div>
      )}
      {opnameItem && scope && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 sm:items-center">
          <div className="mumtaz-card my-auto w-full max-w-md p-6 shadow-xl">
            <OpnameModal
              workspaceId={scope.id}
              item={opnameItem}
              close={() => setOpnameItem(null)}
              saved={() => {
                setOpnameItem(null);
                setNotice('Penyesuaian stok tersimpan.');
                refresh();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
