export function printJournalSummary(title: string, lines: string[]): boolean {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    return false;
  }

  const style = doc.createElement('style');
  style.textContent = `
    @page { size: auto; margin: 0mm; }
    body {
      margin: 0;
      padding: 2mm;
      max-width: 72mm;
      background: #ffffff;
      color: #000000;
      font-family: ui-monospace, 'Courier New', Courier, monospace;
      font-size: 8.5pt;
      line-height: 1.35;
    }
    h1 {
      margin: 0 0 2mm;
      font-size: 9.5pt;
      text-align: center;
      text-transform: uppercase;
    }
    hr {
      border: 0;
      border-top: 1px dashed #000000;
      margin: 2mm 0;
    }
    p {
      margin: 1mm 0;
      overflow-wrap: anywhere;
    }
  `;
  doc.head.appendChild(style);
  doc.title = title;

  const h1 = doc.createElement('h1');
  h1.textContent = 'Ringkasan jurnal (bukan struk asli)';
  doc.body.appendChild(h1);
  doc.body.appendChild(doc.createElement('hr'));

  for (const text of lines) {
    if (!text) continue;
    const p = doc.createElement('p');
    p.textContent = text;
    doc.body.appendChild(p);
  }

  const cleanup = () => {
    setTimeout(() => iframe.remove(), 500);
  };
  win.addEventListener('afterprint', cleanup, { once: true });
  win.focus();
  win.print();
  return true;
}
