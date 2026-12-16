'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, CloudUpload, RefreshCw, WifiOff } from 'lucide-react';
import { getOfflineQueue, QUEUE_EVENT, syncOfflineSales } from '@/lib/offline/sync';

export default function OfflineManager() {
  const [offline, setOffline] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState('');

  const refreshQueue = useCallback(() => {
    setPendingCount(getOfflineQueue().length);
  }, []);

  const runSync = useCallback(async () => {
    if (syncing || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
    if (!getOfflineQueue().length) return;
    setSyncing(true);
    try {
      const res = await syncOfflineSales();
      setPendingCount(res.remaining);
      if (res.synced > 0) {
        setNotice(`${res.synced} transaksi offline berhasil diupload ke server.`);
        setTimeout(() => setNotice(''), 6000);
      }
    } finally {
      setSyncing(false);
    }
  }, [syncing]);

  useEffect(() => {
    setOffline(typeof navigator !== 'undefined' && !navigator.onLine);
    refreshQueue();

    const onOffline = () => setOffline(true);
    const onOnline = () => {
      setOffline(false);
      void runSync();
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    window.addEventListener(QUEUE_EVENT, refreshQueue);

    if (
      'serviceWorker' in navigator &&
      (window.location.protocol === 'https:' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1')
    ) {
      void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }

    if (typeof navigator !== 'undefined' && navigator.onLine && getOfflineQueue().length > 0) {
      void runSync();
    }

    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      window.removeEventListener(QUEUE_EVENT, refreshQueue);
    };
  }, [refreshQueue, runSync]);

  if (!offline && pendingCount === 0 && !notice) return null;

  return (
    <div
      role="status"
      className={
        'no-print sticky top-0 z-50 flex flex-wrap items-center justify-center gap-2 border-b px-4 py-2 text-xs font-semibold ' +
        (offline
          ? 'border-amber-300 bg-amber-50 text-amber-950'
          : pendingCount > 0
            ? 'border-sky-300 bg-sky-50 text-sky-950'
            : 'border-emerald-300 bg-emerald-50 text-emerald-950')
      }
    >
      {offline ? (
        <>
          <WifiOff size={14} className="shrink-0" aria-hidden="true" />
          <span>
            Mode Offline — kasir tetap bisa dipakai{pendingCount > 0 ? ` (${pendingCount} transaksi menunggu upload)` : ''}; otomatis sinkron saat internet menyala.
          </span>
        </>
      ) : pendingCount > 0 ? (
        <>
          <CloudUpload size={14} className="shrink-0" aria-hidden="true" />
          <span>{pendingCount} transaksi offline menunggu diupload ke server.</span>
          <button
            type="button"
            disabled={syncing}
            onClick={() => void runSync()}
            className="inline-flex items-center gap-1 rounded-lg border border-sky-400 bg-white px-2.5 py-1 text-xs font-bold text-sky-900 hover:bg-sky-100 disabled:opacity-50"
          >
            <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} aria-hidden="true" />
            <span>{syncing ? 'Mengupload...' : 'Sinkronkan sekarang'}</span>
          </button>
        </>
      ) : (
        <>
          <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </>
      )}
    </div>
  );
}
