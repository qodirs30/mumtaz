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
        const Reader = (window as Window & { BarcodeDetector?: Detector }).BarcodeDetector;
        if (!Reader) {
          setMessage('Browser ini belum mendukung pindai kamera. Ketik barcode manual.');
          setActive(false);
          return;
        }
        if (!navigator.mediaDevices?.getUserMedia) {
          setMessage('Kamera tidak tersedia. Ketik barcode manual.');
          setActive(false);
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (closed) {
          stop();
          return;
        }
        const element = video.current;
        if (!element) return;
        element.srcObject = stream;
        await element.play();
        setMessage('Arahkan kamera ke barcode.');
        const reader = new Reader();
        const frame = async () => {
          if (closed) return;
          try {
            const hits = await reader.detect(element);
            if (closed) return;
            if (hits[0]?.rawValue) {
              setValue(hits[0].rawValue);
              setMessage('Barcode terbaca: ' + hits[0].rawValue);
              setActive(false);
              return;
            }
            timer = setTimeout(frame, 250);
          } catch {
            timer = setTimeout(frame, 600);
          }
        };
        await frame();
      } catch (error) {
        if (closed) return;
        const name = error instanceof Error ? error.name : '';
        setMessage(
          name === 'NotAllowedError'
            ? 'Izin kamera ditolak. Izinkan kamera di pengaturan browser, atau ketik barcode manual.'
            : 'Kamera tidak bisa dibuka. Ketik barcode manual.'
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
