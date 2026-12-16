'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {supabase} from '@/lib/supabase/client';
import {money,type ReceiptData} from './model';
import css from './receipt.module.css';

function formatReceiptNo(id: string) {
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return '#' + id.slice(0, 8).toUpperCase();
  }
  return id;
}

function formatDateTime(at: string) {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return at;
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDiscount(n: number) {
  return '-' + money(Math.abs(n));
}

export function Ticket({ data: r, logo, sample = false }: { data: ReceiptData; logo?: string; sample?: boolean }) {
  const paper = r.store.paper_mm === 80 ? '80' : '58';
  const row = (label: string, value: string) => (
    <div className={css.row}>
      <span>{label}</span>
      <span className={css.amount}>{value}</span>
    </div>
  );
  return (
    <article className={css.paper} data-paper={paper}>
      {logo && <img src={logo} className={css.logo} alt="Logo toko" />}
      <strong className={css.storeName}>{r.store.name}</strong>
      {r.store.address?.trim() && <div className={css.address}>{r.store.address.trim()}</div>}
      <hr />
      {sample && <b className={css.sample}>UJI CETAK · Bukan bukti transaksi</b>}
      <div className={css.meta}>
        <div>No: {formatReceiptNo(r.id)}</div>
        <div>{formatDateTime(r.at)}</div>
        {r.customer_name?.trim() && <div>Pelanggan: {r.customer_name.trim()}</div>}
      </div>
      <hr />
      {r.lines.map((line, i) => (
        <div className={css.item} key={i}>
          <div className={css.itemName}>{line.name}</div>
          {row(`${line.qty} × ${money(line.price)}`, money(line.qty * line.price))}
        </div>
      ))}
      <hr />
      {row('Subtotal', money(r.subtotal))}
      {r.discount > 0 && row('Diskon', formatDiscount(r.discount))}
      <div className={css.totalRow}>
        <span>Total</span>
        <span className={css.amount}>{money(r.total)}</span>
      </div>
      <hr />
      {row(r.method === 'cash' ? 'Tunai' : 'QRIS', money(r.received))}
      {r.method === 'cash' && row('Kembali', money(r.received - r.total))}
      <hr />
      {r.store.social_media?.trim() && <div className={css.social}>{r.store.social_media.trim()}</div>}
      <div className={css.footer}>Terima kasih sudah berbelanja.</div>
    </article>
  );
}

export default function Receipt({ data, previewLogo, sample = false }: { data: ReceiptData; previewLogo?: string; sample?: boolean }) {
  const [asset, setAsset] = useState({ path: '', url: '' });
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);
  const [printing, setPrinting] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const path = data.store.logo_path;

  useEffect(() => {
    setMounted(true);
    return () => {
      document.documentElement.classList.remove('mumtaz-printing');
    };
  }, []);

  useEffect(() => {
    let active = true;
    setError('');
    if (path && previewLogo === undefined) {
      void supabase.storage
        .from('store-profile')
        .createSignedUrl(path, 3600)
        .then(({ data: signed, error: signErr }) => {
          if (!active) return;
          if (signErr) setError('Logo tidak dapat dimuat.');
          else setAsset({ path, url: signed.signedUrl });
        });
    }
    return () => {
      active = false;
    };
  }, [path, previewLogo]);

  const logo = previewLogo ?? (asset.path === path ? asset.url : '');
  const ticket = <Ticket data={data} logo={logo} sample={sample} />;

  async function handlePrint() {
    if (!root.current || printing) return;
    setError('');
    setPrinting(true);
    const node = root.current;
    const cleanup = () => {
      node.dataset.mumtazPrintActive = 'false';
      document.documentElement.classList.remove('mumtaz-printing');
      setPrinting(false);
    };
    try {
      const imgs = Array.from(node.querySelectorAll('img'));
      if (imgs.length) {
        await Promise.all(
          imgs.map((img) =>
            img.complete
              ? img.decode().catch(() => undefined)
              : new Promise<void>((resolve) => {
                  img.addEventListener('load', () => resolve(), { once: true });
                  img.addEventListener('error', () => resolve(), { once: true });
                })
          )
        );
      }
      node.dataset.mumtazPrintActive = 'true';
      document.documentElement.classList.add('mumtaz-printing');
      window.addEventListener('afterprint', cleanup, { once: true });
      window.print();
    } catch {
      cleanup();
      setError('Gambar belum siap dicetak.');
    }
  }

  return (
    <div className="space-y-3">
      {ticket}
      <div className="flex flex-wrap items-center gap-2 no-print">
        <button
          type="button"
          className="mumtaz-btn-primary"
          disabled={!mounted || printing || (!!path && !logo)}
          onClick={() => void handlePrint()}
        >
          {printing ? 'Menyiapkan cetak...' : sample ? 'Uji cetak' : 'Cetak struk'}
        </button>
      </div>
      {error && <p role="alert" className="text-xs font-medium text-rose-700">{error}</p>}
      {mounted &&
        createPortal(
          <div ref={root} className={css.print} data-mumtaz-print-active="false">
            {ticket}
          </div>,
          document.body
        )}
    </div>
  );
}
