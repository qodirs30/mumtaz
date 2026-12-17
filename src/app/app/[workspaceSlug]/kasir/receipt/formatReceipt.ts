import { money, type ReceiptData } from './model';

function ascii(text: string): string {
  return text
    .replace(/\u00d7/g, 'x')
    .replace(/[\u00b7\u2022]/g, '-')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u00a0/g, ' ')
    .replace(/[^\x20-\x7e\n]/g, '');
}

export function formatReceiptNo(id: string): string {
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return '#' + id.slice(0, 8).toUpperCase();
  }
  return ascii(id);
}

export function formatReceiptDate(at: string): string {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return ascii(at);
  return ascii(
    date.toLocaleString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  );
}

function wrapText(text: string, width: number): string[] {
  const out: string[] = [];
  for (const rawLine of ascii(text).split(/\r?\n/)) {
    const words = rawLine.trim().split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    let cur = '';
    for (const word of words) {
      if (!cur) {
        cur = word;
      } else if (cur.length + 1 + word.length <= width) {
        cur += ' ' + word;
      } else {
        out.push(cur);
        cur = word;
      }
    }
    if (cur) out.push(cur);
  }
  return out;
}

function centerLine(line: string, width: number): string {
  const clean = ascii(line).trim();
  if (clean.length >= width) return clean;
  const pad = Math.floor((width - clean.length) / 2);
  return ' '.repeat(pad) + clean;
}

function rowLine(left: string, right: string, width: number): string {
  const l = ascii(left).trim();
  const r = ascii(right).trim();
  const gap = width - l.length - r.length;
  if (gap >= 1) return l + ' '.repeat(gap) + r;
  return l + '\n' + ' '.repeat(Math.max(0, width - r.length)) + r;
}

export type ReceiptBlock = {
  kind: 'bold-center' | 'center' | 'bold-row' | 'text' | 'divider' | 'feed';
  text: string;
};

export function buildReceiptBlocks(r: ReceiptData, sample = false): ReceiptBlock[] {
  const cols = r.store.paper_mm === 80 ? 40 : 28;
  const hr = '-'.repeat(cols);
  const blocks: ReceiptBlock[] = [];

  for (const line of wrapText(r.store.name, cols)) {
    blocks.push({ kind: 'bold-center', text: centerLine(line, cols) });
  }
  if (r.store.address?.trim()) {
    for (const line of wrapText(r.store.address, cols)) {
      blocks.push({ kind: 'center', text: centerLine(line, cols) });
    }
  }
  blocks.push({ kind: 'divider', text: hr });

  if (sample) {
    for (const line of wrapText('UJI CETAK - Bukan bukti transaksi', cols)) {
      blocks.push({ kind: 'bold-center', text: centerLine(line, cols) });
    }
  }

  blocks.push({ kind: 'text', text: `No  : ${formatReceiptNo(r.id)}` });
  blocks.push({ kind: 'text', text: `Tgl : ${formatReceiptDate(r.at)}` });
  if (r.customer_name?.trim()) {
    for (const line of wrapText(`Plg : ${r.customer_name.trim()}`, cols)) {
      blocks.push({ kind: 'text', text: line });
    }
  }
  blocks.push({ kind: 'divider', text: hr });

  for (const item of r.lines) {
    for (const line of wrapText(item.name, cols)) {
      blocks.push({ kind: 'bold-row', text: line });
    }
    blocks.push({
      kind: 'text',
      text: rowLine(`${item.qty} x ${money(item.price)}`, money(item.qty * item.price), cols),
    });
  }
  blocks.push({ kind: 'divider', text: hr });

  blocks.push({ kind: 'text', text: rowLine('Subtotal', money(r.subtotal), cols) });
  if (r.discount > 0) {
    blocks.push({ kind: 'text', text: rowLine('Diskon', '-' + money(Math.abs(r.discount)), cols) });
  }
  blocks.push({ kind: 'bold-row', text: rowLine('TOTAL', money(r.total), cols) });
  blocks.push({ kind: 'divider', text: hr });

  blocks.push({
    kind: 'text',
    text: rowLine(r.method === 'cash' ? 'Tunai' : 'QRIS', money(r.received), cols),
  });
  if (r.method === 'cash') {
    blocks.push({ kind: 'text', text: rowLine('Kembali', money(r.received - r.total), cols) });
  }
  blocks.push({ kind: 'divider', text: hr });

  if (r.store.social_media?.trim()) {
    for (const line of wrapText(r.store.social_media, cols)) {
      blocks.push({ kind: 'center', text: centerLine(line, cols) });
    }
  }
  for (const line of wrapText('Terima kasih sudah berbelanja!', cols)) {
    blocks.push({ kind: 'center', text: centerLine(line, cols) });
  }

  // Trailing feed lines so physical thermal printer advances past the tear bar
  blocks.push({ kind: 'feed', text: '\n\n\n' });

  return blocks;
}

export function formatReceiptPlainText(r: ReceiptData, sample = false): string {
  return buildReceiptBlocks(r, sample)
    .map((b) => b.text)
    .join('\n');
}
