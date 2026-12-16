# Loopback browser test for Katalog camera (ZXing fallback), Stock Opname modal,
# Laporan Pembelian Stok picker, and Riwayat filter UI.
from playwright.sync_api import sync_playwright
from datetime import datetime, timezone
from urllib.parse import urlsplit
import json
import re

base = 'http://127.0.0.1:45348'
api = 'http://127.0.0.1:45339'
user = {'id': 'fixture', 'email': 'owner@example.invalid'}
session = {'user': user, 'access_token': 'fixture', 'refresh_token': 'fixture', 'expires_at': 4102444800, 'token_type': 'bearer'}
day = datetime.now(timezone.utc).date().isoformat()
scope = {'id': 'fixture', 'role': 'owner', 'slug': 'fixture'}
items = [
    {
        'id': 'item-1',
        'workspace_id': 'fixture',
        'sku': 'MMT-001',
        'barcode': '55123457',
        'name': 'Susu UHT 1L',
        'category': 'Minuman',
        'kind': 'goods',
        'track_stock': True,
        'stock': 10,
        'sell_price': 20000,
        'cost_price': 15000,
        'is_active': True,
        'show_in_pos': True,
        'photo_path': None,
    }
]

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', headless=True)
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, service_workers='block')
    opname_calls = []
    purchase_calls = []
    errors = []

    def route(r):
        u = r.request.url
        if u.startswith(base + '/'):
            return r.continue_()
        if not u.startswith(api + '/'):
            return r.abort()
        k = urlsplit(u).path.split('/')[-1]
        obj = 'object' in r.request.headers.get('accept', '')
        if k == 'stock_opname_v1':
            opname_calls.append(r.request.post_data_json)
            return r.fulfill(json={'journal_id': 'j-opn', 'previous_stock': 10, 'counted_stock': 8, 'delta': -2, 'value': 30000})
        if k == 'report_post':
            purchase_calls.append(r.request.post_data_json)
            return r.fulfill(json='j-pur')
        v = {
            'user': user,
            'catalog_scope': scope if obj else [scope],
            'catalog_rows': items,
            'items': items,
            'report_profit': [{'omzet': 0, 'hpp': 0, 'gross': 0, 'expenses': 0, 'net': 0, 'cash': 0, 'sales': 0, 'refunds': 0}],
            'journals': [{'id': 'sale-1', 'journal_no': 'POS-101', 'txn_date': day, 'memo': 'POS cash', 'journal_lines': []}],
            'pos_receipts': [{'id': 'sale-1', 'at': day, 'receipt': {'id': 'sale-1', 'at': day, 'lines': [{'name': 'Susu UHT 1L', 'sku': 'MMT-001', 'qty': 1, 'price': 20000}], 'total': 20000, 'subtotal': 20000, 'discount': 0, 'method': 'cash', 'received': 20000, 'customer_name': 'Budi Santoso', 'store': {'name': 'Fixture', 'address': '', 'paper_mm': 58, 'logo_path': None}}, 'returned_at': None, 'replaces': None, 'replaced_by': None, 'return_reason': None}],
        }.get(k, [])
        headers = {'Content-Range': '0-0/1'} if k == 'catalog_rows' else {}
        return r.fulfill(json=v, headers=headers)

    ctx.route('**/*', route)
    ctx.add_init_script('localStorage.setItem("sb-127-auth-token",' + json.dumps(json.dumps(session)) + ')')
    p = ctx.new_page()
    p.on('pageerror', lambda e: errors.append(str(e)))

    # 1. Katalog camera (ZXing fallback without BarcodeDetector) + Stock Opname
    p.goto(base + '/app/fixture/inventori/katalog', timeout=90000)
    p.get_by_text('Susu UHT 1L').wait_for(timeout=20000)
    p.evaluate('''() => {
      delete window.BarcodeDetector;
      const c = document.createElement('canvas'); c.width = 360; c.height = 180;
      const g = c.getContext('2d');
      window.draw = code => {
        const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
        const bits = '101' + [...code.slice(0,4)].map(d => L[d]).join('') + '01010' + [...code.slice(4)].map(d => [...L[d]].map(b => 1 - b).join('')).join('') + '101';
        g.fillStyle = 'white'; g.fillRect(0, 0, 360, 180); g.fillStyle = 'black';
        [...bits].forEach((b, i) => { if (b === '1') g.fillRect(40 + 4 * i, 20, 4, 140); });
      };
      navigator.mediaDevices.getUserMedia = async () => {
        if (window.denied) throw new DOMException('fixture', 'NotAllowedError');
        const s = c.captureStream(0);
        window.track = s.getVideoTracks()[0];
        window.frame = code => { draw(code); track.requestFrame(); };
        frame('55123457');
        return s;
      };
    }''')

    p.get_by_role('button', name=re.compile('Buat barang')).click()
    p.get_by_role('button', name='Kamera').click()
    p.get_by_text('Barcode terbaca: 55123457').wait_for(timeout=15000)
    assert p.locator('#barcode-input').input_value() == '55123457'
    assert p.evaluate("track.readyState === 'ended'")

    p.evaluate('window.denied = true')
    p.get_by_role('button', name='Kamera').click()
    p.get_by_text(re.compile('Izin kamera ditolak')).wait_for(timeout=10000)
    p.get_by_role('button', name=re.compile('Batal|Tutup')).first.click()

    # Stock Opname modal
    p.get_by_title('Sesuaikan stok fisik (Stock Opname)').click()
    p.get_by_text('Penyesuaian stok (Stock Opname)').wait_for(timeout=10000)
    p.get_by_label('Stok fisik hasil hitung').fill('8')
    p.get_by_label('Alasan penyesuaian').fill('2 unit rusak')
    p.get_by_role('button', name='Simpan penyesuaian').click()
    p.get_by_text('Penyesuaian stok tersimpan.').wait_for(timeout=10000)
    assert len(opname_calls) == 1 and opname_calls[0]['p_counted'] == 8 and opname_calls[0]['p_item'] == 'item-1'

    # 2. Laporan Pembelian Stok dropdown picker
    p.goto(base + '/app/fixture/laporan', timeout=90000)
    p.get_by_label('Pilih barang stok').wait_for(timeout=20000)
    p.get_by_label('Pilih barang stok').select_option('item-1')
    assert p.locator('#pembelian input[name="amount"]').input_value() == '15000'
    p.locator('#pembelian input[name="qty"]').fill('5')
    p.locator('#pembelian input[name="memo"]').fill('Kulakan uji')
    p.locator('#pembelian button[type="submit"]').click()
    p.get_by_text('Pembelian stok tercatat.').wait_for(timeout=10000)
    assert len(purchase_calls) == 1 and purchase_calls[0]['p_item'] == 'item-1'

    # 3. Riwayat filter UI
    p.goto(base + '/app/fixture/kasir/riwayat', timeout=90000)
    p.get_by_label('Cari pelanggan atau no. jurnal').wait_for(timeout=20000)
    p.get_by_text('Pelanggan: Budi Santoso').wait_for(timeout=10000)
    p.get_by_label('Cari pelanggan atau no. jurnal').fill('Budi')
    p.get_by_role('button', name='Reset filter').wait_for(timeout=10000)
    p.get_by_role('button', name='Reset filter').click()
    assert not errors, errors
    print('PASS catalog-camera + stock-opname + laporan-picker + riwayat-filter')
    ctx.close()
    b.close()
