import { useRef, useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase/client';

type Props = { workspace: string; purchase: boolean; onPosted: () => void };
export default function PostingForm({ workspace, purchase, onPosted }: Props) {
  const request = useRef<string>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const title = purchase ? 'Pembelian stok' : 'Beban operasional';
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true); setMessage('');
    try {
      let item = null;
      if (purchase) {
        const result = await supabase.from('items').select('id').eq('workspace_id', workspace)
          .eq('sku', String(fields.get('sku')).trim()).eq('is_active', true).eq('kind','goods').eq('track_stock',true).maybeSingle();
        if (result.error) throw Error('Katalog tidak dapat dimuat.');
        if (!result.data) throw Error('SKU tidak ditemukan pada barang stok aktif.');
        item = result.data.id;
      }
      request.current ??= crypto.randomUUID();
      const { error } = await supabase.rpc('report_post', { p_workspace: workspace, p_request: request.current,
        p_kind: purchase ? 'purchase' : 'expense', p_memo: fields.get('memo'), p_amount: fields.get('amount'),
        p_item: item, p_qty: purchase ? fields.get('qty') : null });
      if (error && error.code !== '23505') throw Error(error.message);
      setMessage(error ? 'Nomor jurnal ini sudah tercatat. Periksa laporan sebelum membuat transaksi baru.' : `${title} tercatat.`);
      form.reset(); request.current = undefined; onPosted();
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Periksa koneksi dan coba lagi.'); }
    finally { setBusy(false); }
  }
  return <form className="mumtaz-card space-y-3 p-4" id={purchase ? 'pembelian' : 'beban'} onSubmit={submit}>
    <h2 className="text-lg font-bold">{title}</h2>
    <p className="text-sm">Dibayar dari bank operasional (1-1100), bukan laci kasir.</p>
    <fieldset disabled={busy} className="grid gap-3">
      {purchase && <><label>SKU barang<input required className="mumtaz-input" name="sku" /></label>
        <label>Jumlah unit<input required type="number" min="1" step="1" className="mumtaz-input" name="qty" /></label></>}
      <label>{purchase ? 'Harga beli per unit' : 'Jumlah pembayaran'} (Rp)<input required min="1" step="1" type="number" className="mumtaz-input" name="amount" /></label>
      <label>Keterangan<input required maxLength={250} className="mumtaz-input" name="memo" /></label>
      <button className="mumtaz-btn-primary" type="submit">{busy ? 'Menyimpan...' : `Catat ${title.toLowerCase()}`}</button>
    </fieldset><p role="status">{message}</p>
  </form>;
}
