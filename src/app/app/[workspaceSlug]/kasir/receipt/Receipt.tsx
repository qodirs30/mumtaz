'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {supabase} from '@/lib/supabase/client';
import type { ReceiptData } from './model';
import { buildReceiptBlocks, formatReceiptPlainText } from './formatReceipt';
import css from './receipt.module.css';

export function Ticket({ data: r, logo, sample = false }: { data: ReceiptData; logo?: string; sample?: boolean }) {
  const paper = r.store.paper_mm === 80 ? '80' : '58';
  const blocks = buildReceiptBlocks(r, sample);
  return (
    <article className={css.paper} data-paper={paper}>
      {logo && <img src={logo} className={css.logo} alt="Logo toko" />}
      <pre className={css.pre}>
        {blocks.map((block, i) => {
          if (block.kind === 'feed') {
            return (
              <span key={i} className={css.feed} aria-hidden="true">
                {block.text}
              </span>
            );
          }
          const isBold = block.kind === 'bold-center' || block.kind === 'bold-row';
          return (
            <span key={i} className={isBold ? css.boldLine : css.line}>
              {block.text}
              {'\n'}
            </span>
          );
        })}
      </pre>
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
        <button
          type="button"
          className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          onClick={() => {
            void navigator.clipboard?.writeText(formatReceiptPlainText(data, sample)).then(
              () => setError('Teks struk disalin (siap tempel ke aplikasi printer Bluetooth).'),
              () => setError('Gagal menyalin teks struk.')
            );
          }}
        >
          Salin teks struk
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
