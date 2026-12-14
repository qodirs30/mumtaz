# Start Next on loopback port 45348 with NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:45339
# and NEXT_PUBLIC_SUPABASE_ANON_KEY=fixture. Requires Python Playwright and Chrome.
from playwright.sync_api import sync_playwright
from datetime import datetime, timezone
from pathlib import Path
import json
base='http://127.0.0.1:45348'
api='http://127.0.0.1:45339'
user={'id':'fixture','email':'owner@example.invalid'}
session={'user':user,'access_token':'fixture','refresh_token':'fixture','expires_at':4102444800,'token_type':'bearer'}
day=datetime.now(timezone.utc).date().isoformat()
scope={'id':'fixture','role':'owner','slug':'fixture'}
import re
from urllib.parse import urlsplit
import base64
products=[dict(id=str(i),sku='SKU'+str(i),name='Product '+str(i),sell_price=12000,stock=9) for i in range(500)]
accounts=[dict(id=k,code=k,category=c,is_cash_bank=i==0) for i,(k,c) in enumerate([('1-1000','asset'),('4-1000','revenue'),('1-2000','asset'),('5-1000','expense')])]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 import sys
 camera = '--camera' in sys.argv
 for w,method,named in ([(390,'camera',True)] if camera else [(1280,'qrish',True),(390,'cash',False),(390,'qrish',True)]):
  if camera: products[-1]['barcode']='55123457'
  receipts=[]; sales=[]; errors=[]
  def route(r):
   u=r.request.url
   if u.startswith(base+'/'):return r.continue_()
   if not u.startswith(api+'/'):return r.abort()
   k=urlsplit(u).path.split('/')[-1]; obj='object' in r.request.headers.get('accept',''); profile=dict(name='Fixture',paper_mm=58,qris_path='fixture.png'); shift=dict(id='shift',opened_at=day,opening_cash=0,cashier_name='Fixture',shift_code='ONE',status='open')
   v={'user':user,'catalog_scope':scope if obj else [scope],'catalog_rows':products,'coa_accounts':accounts,'pos_receipt_customer_name_supported':named,'pos_shifts':[shift],'store_profiles':[profile],'pos_receipts':receipts,'journals':[dict(id='sale',journal_no='Fixture sale',txn_date=day,journal_lines=[]) ,dict(id='legacy',journal_no='Legacy',txn_date=day,journal_lines=[])]}.get(k,[])
   if obj and k in ('pos_shifts','store_profiles'):v=v[0]
   if k=='fixture.png':
    if '/object/sign/' in u and r.request.method=='POST':v={'signedURL':'/object/sign/store-profile/fixture.png?token=fixture'}
    else:return r.fulfill(content_type='image/svg+xml',body='<svg xmlns="http://www.w3.org/2000/svg" width="224" height="224"><rect width="224" height="224"/></svg>')
   if k=='pos_pay_v2':
    sale=r.request.post_data_json['p_sale'];sales.append(sale);v=dict(id='sale',at=day,lines=[dict(name='Product 499',sku='SKU499',qty=1,price=12000)],total=12000,subtotal=12000,discount=0,method=sale['p_payment_method'],received=sale['received'],customer_name=sale.get('customer_name'),store=dict(name='Fixture',address=None,paper_mm=58,logo_path=None));receipts.append(dict(id='sale',at=day,receipt=v,returned_at=None))
   r.fulfill(json=v)
  ctx=b.new_context(viewport={'width':w,'height':844},is_mobile=w<600,has_touch=w<600,service_workers='block');ctx.route('**/*',route);ctx.add_init_script('localStorage.setItem("sb-127-auth-token",'+json.dumps(json.dumps(session))+')');p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.goto(base+'/app/fixture/kasir',timeout=90000);btn=lambda s:p.get_by_role('button',name=s);last=btn(re.compile('^Product 499 '));last.wait_for(timeout=20000);assert p.locator('.pos-products button').count()==500
  if camera:
   p.evaluate('''() => {
    delete window.BarcodeDetector;
    const c=document.createElement('canvas'); c.width=360;c.height=180;
    const g=c.getContext('2d');
    window.draw=code=>{
     const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
     const bits='101'+[...code.slice(0,4)].map(d=>L[d]).join('')+'01010'+[...code.slice(4)].map(d=>[...L[d]].map(b=>1-b).join('')).join('')+'101';
     g.fillStyle='white';g.fillRect(0,0,360,180);g.fillStyle='black';[...bits].forEach((b,i)=>{if(b==='1')g.fillRect(40+4*i,20,4,140)});
    };
    navigator.mediaDevices.getUserMedia=async()=>{
     if(window.denied)throw new DOMException('fixture','NotAllowedError');
     const s=c.captureStream(0);window.track=s.getVideoTracks()[0]; window.frame=code=>{draw(code);track.requestFrame()};frame('12345670');return s;
    };
   }''')
   open_scan=btn('Pindai barcode dengan kamera');close_scan=btn('Tutup pemindai');open_scan.click();close_scan.wait_for();p.get_by_text('Barcode 12345670 tidak ada di katalog.').wait_for(timeout=10000)
   p.evaluate("frame('55123457')");btn('Pesanan (1)').wait_for();assert p.evaluate("track.readyState==='ended'")
   open_scan.click();p.get_by_text('Barcode 12345670 tidak ada di katalog.').wait_for();close_scan.click();assert p.evaluate("track.readyState==='ended'")
   p.evaluate('window.denied=true');open_scan.click();p.get_by_text(re.compile('Izin kamera ditolak')).wait_for();close_scan.click();assert not sales and not errors,(sales,errors)
   print('PASS kamera mobile: EAN-8 asing dan cocok, tutup, track ended, izin ditolak, tanpa pembayaran');ctx.close();continue
  last.click();
  if w<600:btn('Pesanan (1)').click();btn('Katalog').click();btn('Pesanan (1)').click()
  name=p.get_by_label('Nama pelanggan');assert name.is_enabled()==named
  if named:name.fill('  Nur Fixture  ')
  if method=='cash':btn('Uang pas').click();assert p.get_by_label('Uang diterima').input_value()=='12000'
  else:btn('QRIS').click();p.get_by_alt_text('QRIS toko').wait_for();p.wait_for_function("Array.from(document.images).some(i=>i.alt==='QRIS toko' && i.naturalWidth>0)")
  assert p.evaluate('document.documentElement.scrollWidth')==w;btn('Bayar Rp 12.000').click();p.get_by_text('Pembayaran berhasil').wait_for();assert len(sales)==1 and sales[0]['received']==12000 and sales[0]['p_payment_method']==method and sales[0].get('customer_name')==('Nur Fixture' if named else None)
  p.goto(base+'/app/fixture/kasir/riwayat');p.reload();btn('Cetak ulang').click();p.get_by_text('Tanpa struk asli.',exact=False).wait_for();assert not errors,errors
  if named:p.get_by_text('Pelanggan: Nur Fixture').first.wait_for()
  print('PASS',w,method,named,flush=True);ctx.close()
