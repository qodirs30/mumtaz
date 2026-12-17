import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase/client';

type PurchaseItem = {
  id: string;
  sku: string;
  name: string;
  barcode: string | null;
  cost_price: number;
};

type PostKind = 'purchase' | 'expense' | 'non_operating';
type Props = { workspace: string; kind: PostKind; onPosted: () => void };

const META: Record<PostKind, { id: string; title: string; note: string; placeholder: string }> = {
  purchase: {
    id: 'pembelian',
    title: 'Pembelian stok',
    note: 'Dibayar dari bank operasional (1-1100), menambah persediaan barang.',
    placeholder: 'Contoh: Restok sarung dari supplier',
  },
  expense: {
    id: 'beban',
    title: 'Beban operasional',
    note: 'Dibayar dari bank operasional (1-1100), mengurangi laba bersih operasional.',
    placeholder: 'Contoh: Listrik toko, sewa, gaji karyawan',
  },
  non_operating: {
    id: 'non-operasional',
    title: 'Pengeluaran di luar operasional',
    note: 'Dicatat terpisah di akun 6-2000 (tidak mencampur beban operasional toko).',
    placeholder: 'Contoh: Beli bensin, beli jajan, belanja online pribadi',
  },
};

export default function PostingForm({ workspace, kind, onPosted }: Props) {
  const purchase = kind === 'purchase';
  const meta = META[kind];
  const request = useRef<string>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [items, setItems] = useState<PurchaseItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [itemQuery, setItemQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [amount, setAmount] = useState('');
  const title = meta.title;

  useEffect(() => {
    if (!purchase || !workspace) return;
    let active = true;
    setLoadingItems(true);
    void (async () => {
      const { data, error } = await supabase
        .from('items')
        .select('id,sku,name,barcode,cost_price')
        .eq('workspace_id', workspace)
        .eq('is_active', true)
        .eq('kind', 'goods')
        .eq('track_stock', true)
        .order('name', { ascending: true })
        .limit(500);
      if (!active) return;
      if (!error && data) setItems(data as PurchaseItem[]);
      setLoadingItems(false);
    })();
    return () => { active = false; };
  }, [purchase, workspace]);

  const filteredItems = useMemo(() => {
    const q = itemQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        (item.barcode ?? '').toLowerCase().includes(q)
    );
  }, [items, itemQuery]);

  function pickItem(id: string) {
    setSelectedId(id);
    const found = items.find((item) => item.id === id);
    if (found && Number(found.cost_price) > 0) {
      setAmount(String(Math.round(Number(found.cost_price))));
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true); setMessage('');
    try {
      let item: string | null = null;
      if (purchase) {
        if (selectedId) {
          item = selectedId;
        } else {
          const sku = itemQuery.trim();
          if (!sku) throw Error('Pilih barang stok terlebih dahulu.');
          const result = await supabase.from('items').select('id').eq('workspace_id', workspace)
            .eq('sku', sku).eq('is_active', true).eq('kind','goods').eq('track_stock',true).maybeSingle();
          if (result.error) throw Error('Katalog tidak dapat dimuat.');
          if (!result.data) throw Error('Barang tidak ditemukan. Pilih dari daftar barang stok aktif.');
          item = result.data.id;
        }
      }
      request.current ??= crypto.randomUUID();
      const { error } = await supabase.rpc('report_post', { p_workspace: workspace, p_request: request.current,
        p_kind: kind, p_memo: fields.get('memo'), p_amount: amount || fields.get('amount'),
        p_item: item, p_qty: purchase ? fields.get('qty') : null });
      if (error && error.code !== '23505') throw Error(error.message);
      setMessage(error ? 'Nomor jurnal ini sudah tercatat. Periksa laporan sebelum membuat transaksi baru.' : `${title} tercatat.`);
      form.reset(); setSelectedId(''); setItemQuery(''); setAmount(''); request.current = undefined; onPosted();
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Periksa koneksi dan coba lagi.'); }
    finally { setBusy(false); }
  }
  return <form className="mumtaz-card space-y-3 p-4" id={meta.id} onSubmit={submit}>
    <h2 className="text-lg font-bold">{title}</h2>
    <p className="text-sm text-slate-600">{meta.note}</p>
    <fieldset disabled={busy} className="grid gap-3">
      {purchase && <>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Cari barang (nama, SKU, atau barcode)</span>
          <input type="search" className="mumtaz-input" value={itemQuery} onChange={(e) => {
            setItemQuery(e.target.value);
            const exact = items.find((it) => it.sku.toLowerCase() === e.target.value.trim().toLowerCase() || (it.barcode ?? '').toLowerCase() === e.target.value.trim().toLowerCase());
            if (exact) pickItem(exact.id);
          }} placeholder="Ketik nama barang atau SKU..." />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Pilih barang stok</span>
          <select required className="mumtaz-input" name="item_id" value={selectedId} onChange={(e) => pickItem(e.target.value)} disabled={loadingItems}>
            <option value="">{loadingItems ? 'Memuat daftar barang...' : filteredItems.length ? `-- Pilih barang (${filteredItems.length}) --` : 'Tidak ada barang stok yang cocok'}</option>
            {filteredItems.map((it) => <option key={it.id} value={it.id}>{it.name} ({it.sku})</option>)}
          </select>
        </label>
        <label className="block space-y-1"><span className="text-sm font-medium">Jumlah unit</span><input required type="number" min="1" step="1" className="mumtaz-input" name="qty" /></label>
      </>}
      <label className="block space-y-1"><span className="text-sm font-medium">{purchase ? 'Harga beli per unit' : 'Jumlah pembayaran'} (Rp)</span><input required min="1" step="1" type="number" className="mumtaz-input" name="amount" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
      <label className="block space-y-1"><span className="text-sm font-medium">Keterangan</span><input required maxLength={250} className="mumtaz-input" name="memo" placeholder={meta.placeholder} /></label>
      <button className="mumtaz-btn-primary" type="submit">{busy ? 'Menyimpan...' : `Catat ${title.toLowerCase()}`}</button>
    </fieldset><p role="status" className="text-sm font-medium text-slate-700">{message}</p>
  </form>;
}
