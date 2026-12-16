'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, X } from 'lucide-react';

type Detector = new () => { detect(video: HTMLVideoElement): Promise<{ rawValue: string }[]> };

export default function Barcode({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState('');
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setValue(initial);
  }, [initial]);

  useEffect(() => {
    if (!active) return;
    let closed = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout>;

    function stop() {
      stream?.getTracks().forEach((track) => track.stop());
      stream = undefined;
    }

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setMessage('Akses kamera tidak tersedia. Gunakan HTTPS atau ketik barcode manual.');
          setActive(false);
          return;
        }
        setMessage('Mengaktifkan kamera...');
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (closed) {
          stop();
          return;
        }
        const element = video.current;
        if (!element) {
          stop();
          return;
        }
        element.srcObject = stream;
        await element.play();
        if (closed) {
          stop();
          return;
        }
        const Reader = (window as Window & { BarcodeDetector?: Detector }).BarcodeDetector;
        const native = Reader ? new Reader() : null;
        const fallback = native ? null : new (await import('@zxing/library')).BrowserBarcodeReader();
        if (closed) {
          stop();
          return;
        }
        setMessage('Arahkan kamera ke barcode.');
        const frame = async () => {
          if (closed) return;
          try {
            const code = native
              ? (await native.detect(element))[0]?.rawValue
              : fallback?.decode(element).getText();
            if (closed) return;
            if (code) {
              setValue(code);
              setMessage('Barcode terbaca: ' + code);
              stop();
              setActive(false);
              return;
            }
            timer = setTimeout(frame, 250);
          } catch {
            if (closed) return;
            timer = setTimeout(frame, 600);
          }
        };
        await frame();
      } catch (error) {
        stop();
        if (closed) return;
        const name = error instanceof DOMException || error instanceof Error ? error.name : '';
        setMessage(
          name === 'NotAllowedError'
            ? 'Izin kamera ditolak. Izinkan kamera di pengaturan browser, atau ketik barcode manual.'
            : name === 'NotFoundError'
              ? 'Kamera tidak ditemukan. Ketik barcode manual.'
              : name === 'NotReadableError'
                ? 'Kamera tidak dapat diakses. Periksa apakah sedang digunakan aplikasi lain.'
                : 'Pemindai gagal dimulai. Ketik barcode manual.'
        );
        setActive(false);
      }
    }

    void start();
    return () => {
      closed = true;
      clearTimeout(timer);
      stop();
    };
  }, [active]);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-slate-800" htmlFor="barcode-input">
        Barcode (opsional)
      </label>
      <div className="flex gap-2">
        <input
          id="barcode-input"
          name="barcode"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Ketik atau pindai barcode"
          inputMode="numeric"
          autoComplete="off"
          className="mumtaz-input flex-1 font-mono"
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              setValue('');
              setMessage('');
            }}
            aria-label="Hapus barcode"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          aria-pressed={active}
          onClick={() => {
            setMessage('');
            setActive((old) => !old);
          }}
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 text-xs font-bold text-sky-900 hover:bg-sky-100"
        >
          {active ? <CameraOff size={16} aria-hidden="true" /> : <Camera size={16} aria-hidden="true" />}
          <span>{active ? 'Tutup' : 'Kamera'}</span>
        </button>
      </div>

      {active && (
        <video
          ref={video}
          muted
          playsInline
          className="w-full max-w-sm rounded-xl border border-sky-200 bg-slate-900"
        />
      )}

      {message && (
        <p role="status" className="text-xs font-medium text-slate-700">
          {message}
        </p>
      )}
    </div>
  );
}
