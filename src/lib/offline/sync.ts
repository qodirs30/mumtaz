import { supabase } from '@/lib/supabase/client';
import type { ReceiptData } from '@/app/app/[workspaceSlug]/kasir/receipt/model';

const QUEUE_KEY = 'mumtaz.offline.sales.v1';
export const QUEUE_EVENT = 'mumtaz-offline-queue';

export type OfflineSaleEntry = {
  key: string;
  workspaceId: string;
  sale: Record<string, unknown>;
  receipt: ReceiptData;
  createdAt: string;
  error?: string;
};

export function isNetworkError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /failed to fetch|networkerror|network request failed|load failed|fetch failed|offline/i.test(msg);
}

export function getOfflineQueue(): OfflineSaleEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineSaleEntry[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(entries: OfflineSaleEntry[]) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(entries));
  } catch {}
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(QUEUE_EVENT));
  }
}

export function enqueueOfflineSale(entry: OfflineSaleEntry) {
  const current = getOfflineQueue().filter((item) => item.key !== entry.key);
  saveQueue([...current, entry]);
}

export function removeOfflineSale(key: string) {
  saveQueue(getOfflineQueue().filter((item) => item.key !== key));
}

export async function syncOfflineSales(): Promise<{ synced: number; failed: number; remaining: number }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { synced: 0, failed: 0, remaining: getOfflineQueue().length };
  }
  const queue = getOfflineQueue();
  if (!queue.length) return { synced: 0, failed: 0, remaining: 0 };

  let synced = 0;
  let failed = 0;
  const nextQueue: OfflineSaleEntry[] = [];

  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    try {
      const result = await supabase.rpc('pos_pay_v2', {
        p_workspace_id: item.workspaceId,
        p_key: item.key,
        p_sale: item.sale,
      });
      if (result.error) {
        if (['P0001', '23514', '22023', '42501'].includes(result.error.code ?? '')) {
          failed++;
          nextQueue.push({ ...item, error: result.error.message });
        } else {
          nextQueue.push(...queue.slice(i));
          break;
        }
      } else {
        synced++;
      }
    } catch (err) {
      if (isNetworkError(err)) {
        nextQueue.push(...queue.slice(i));
        break;
      }
      failed++;
      nextQueue.push({
        ...item,
        error: err instanceof Error ? err.message : 'Gagal sinkronisasi.',
      });
    }
  }

  saveQueue(nextQueue);
  return { synced, failed, remaining: nextQueue.length };
}
