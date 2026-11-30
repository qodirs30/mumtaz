# Spesifikasi Detail Sistem Kasir & ERP Berbasis AI (Infois.ai) — Bagian 5 (Screenshot 41–50 & Panduan Agen AI)

Dokumen ini memuat spesifikasi detail per kata, tab, form, dan fitur pada **Screenshot 41 sampai Screenshot 50** (modul **Pengaturan** [*Perusahaan*, *Dokumen & Nota*, *Tim & Akses*, *Otomatisasi*], **Bantuan**, serta **panduan arsitektur & strategi implementasi kompleks** untuk AI agen `gemini-3-flash-preview`).

---

## Screenshot 41 — Pengaturan › `Perusahaan` (`Profil Perusahaan` — Bagian Atas)
- **URL:** `https://dashboard.infois.ai/app/qrstudio/pengaturan/perusahaan`
- **Breadcrumb & Judul:** `Perusahaan` / `Profil Perusahaan`
- **4 Sub-Tab Perusahaan:**
  1. `Profil Perusahaan` (aktif dengan garis bawah hijau)
  2. `Pengaturan Kasir`
  3. `Mata Uang & Kurs`
  4. `Pusat Biaya & Proyek`
- **Blok `Identitas Perusahaan`:**
  - Deskripsi: `Nama & logo tampil di navbar aplikasi, invoice, dan halaman verifikasi publik.`
  - `Nama perusahaan*`: `qrstudio` — Helper: `Unik di seluruh Infois.`
  - `Jenis usaha` (dropdown terpilih): `Toko / retail — Jual barang eceran dari stok.` — Helper: `Tim AI menyesuaikan cara mencatat dengan jenis usaha ini.`
  - `Email perusahaan`: `qabdul30@gmail.com`
  - `Telepon`: `0815-4829-1038`
  - `Website`: placeholder `www.perusahaan.co.id`
  - `Logo perusahaan`: dropzone `Seret & Jatuhkan berkas Anda atau Jelajahi` — Helper: `PNG/JPG/SVG maks. 1 MB. Latar transparan disarankan.`

---

## Screenshot 42 — Pengaturan › `Perusahaan` (`Profil Perusahaan` — Bagian Tengah)
- **Blok `Tentang usaha Anda (opsional)`:**
  - Deskripsi: `Catatan bebas untuk Tim AI supaya pencatatan dan jawabannya sesuai usaha Anda. Bisa juga diatur dari Tim AI › Atur tim.`
  - Label textarea: `Ceritakan usaha Anda`
  - Placeholder contoh di dalam textarea:
    `Contoh: Kami kedai kopi dengan 2 outlet dan 1 roastery. Menu utama Kopi Susu Senja (disingkat KSS), roti bakar, dan biji kopi 250 g.`
    `Jualan lewat kasir outlet, GoFood, dan grosir ke kafe lain (bayar tempo 14 hari).`
    `Sebut "PO" untuk pesanan kafe. Belanja bahan selalu dari Toko Makmur, bayar nanti.`
  - Helper di bawah textarea: `Tulis bebas: produk/jasa utama, cara jualan (toko, online, grosir), istilah atau singkatan yang Anda pakai, kebiasaan pencatatan, dan hal yang harus atau tidak boleh dilakukan Tim AI. Aturan keamanan tetap berlaku: pencatatan tetap menunggu Setujui dan hak akses tidak berubah.`
- **Blok `Alamat perusahaan`:**
  - Deskripsi: `Opsional, tapi sebaiknya lengkap: alamat tersusun otomatis untuk invoice, kuitansi, dan laporan.`
  - Field: `Alamat` (`Jl. Sudirman No. 1, RT 01/RW 02, Gedung/Lantai`), `Kelurahan / desa`, `Kecamatan`, `Kota / kabupaten` (`Kota Bandung`), `Provinsi` (`Pilih provinsi`), `Kode pos`, `Negara` (`Indonesia`).

---

## Screenshot 43 — Pengaturan › `Perusahaan` (`Profil Perusahaan` — Bagian Bawah)
- **Lanjutan `Alamat perusahaan`** sampai `Negara` (`Indonesia`).
- **Blok `Data legal (opsional)`:**
  - Deskripsi: `Tampil di invoice bila diisi. Tidak wajib.`
  - Field: `NPWP` (`00.000.000.0-000.000`), `Nomor akta pendirian`.
- **Tombol Form:** `✓ Simpan` (hijau), `Batal`.
- **Blok `Zona berbahaya`:**
  - Deskripsi: `Tutup perusahaan ini beserta semua datanya. Akun Usaha, paket, koin bersama, dan perusahaan lain Anda tetap berjalan.`
  - Tombol merah outline: `Tutup perusahaan ini`

---

## Screenshot 44 — Pengaturan › `Dokumen & Nota` (`Branding & Template Invoice` — Bagian Atas)
- **URL:** `https://dashboard.infois.ai/app/qrstudio/dokumen/branding`
- **Breadcrumb & Judul:** `Dokumen & Nota` / `Branding & Template Invoice`
- **3 Sub-Tab:**
  1. `Branding & Template` (aktif hijau)
  2. `Nota Termal`
  3. `Penomoran`
- **Blok Kiri (`Identitas di Invoice`):** `Nama di invoice*` (`qrstudio`), `NPWP (opsional)`, `Email` (`qabdul30@gmail.com`), `Telepon` (`0815-4829-1038`), `Website`, `Alamat`, `Logo` (`Seret & Jatuhkan berkas Anda atau Jelajahi`).
- **Blok Kanan (`Live preview`):**
  - Subjudul: `Tampilan identik dengan PDF yang akan dihasilkan.`
  - Preview kertas invoice contoh (`INVOICE`, nomor `INV/2026/11/0001`, tanggal `21 November 2026`, jatuh tempo `05 Desember 2026`, pelanggan `PT Pelanggan Contoh`, item `Jasa konsultasi pembukuan (bulanan)` dan `Pelatihan tim finance`, `Subtotal Rp 12.500.000`, `Diskon -Rp 500.000`, `Total Rp 12.000.000`, watermark `CONTOH`, blok `Dokumen terverifikasi Infois Verify` dengan QR code dan URL verifikasi `https://dashboard.infois.ai/verify/contoh`).

---

## Screenshot 45 — Pengaturan › `Dokumen & Nota` (`Branding & Template Invoice` — Bagian Tengah)
- **Blok `Template & Tata Letak`:**
  - Pilihan `Template*` (5 opsi dengan deskripsi):
    - `Modern` (aktif) — `Header berwarna penuh dengan aksen garis.`
    - `Minimalist` — `Bersih, garis tipis, banyak ruang kosong.`
    - `Corporate` — `Header berbingkai dan tabel bergaris tegas.`
    - `Elegant` — `Logo di tengah, huruf serif, garis ganda aksen.`
    - `Professional` — `Strip warna di atas dan blok pelanggan menonjol.`
  - Dropdown `Posisi logo*`: `Kiri`
  - Dropdown `Posisi info perusahaan*`: `Kiri`
  - Dropdown `Ukuran kertas*`: `A4`
  - Dropdown `Orientasi*`: `Potret`
  - Input `Tinggi logo`: `56` `px`
  - Dropdown `Huruf`: `Poppins`
- **Accordion Collapsible Tertutup (`⌄`):** `Warna`, `Header & Footer`.
- **Bagian Awal `Kolom Tanda Tangan`:** `Pilih kolom tanda tangan di bagian bawah invoice dan konfirmasi pesanan, mis. perusahaan dan pelanggan.`

---

## Screenshot 46 — Pengaturan › `Dokumen & Nota` (`Branding & Template Invoice` — Bagian Bawah)
- **Blok `Kolom Tanda Tangan` (Expanded):**
  - Toggle `Pakai kolom tanda tangan` (aktif hijau): `Matikan bila dokumen tidak perlu kolom tanda tangan sama sekali.`
  - `Kolom (urut dari kiri ke kanan)`: tombol panah atas/bawah/hapus, `Jenis*` (`Perusahaan (tanda tangan & stempel Anda)`), `Tulisan di atas kolom` (`Hormat kami,`), tombol `Tambah kolom` (catatan: `Maksimal 3 kolom. Pakai tombol panah untuk mengubah urutan.`).
  - Field penandatangan: `Nama penandatangan`, `Jabatan penandatangan`, toggle `Tempel gambar tanda tangan`, toggle `Tempel stempel`, upload `Tanda tangan (PNG transparan)` & `Stempel (PNG transparan)`.
- **Blok `QR Verifikasi`:**
  - Toggle `Tampilkan QR verifikasi` (aktif hijau): `Bila dimatikan, QR dan keterangannya hilang dari invoice (PDF, cetak, tautan pelanggan), nota termal, dan struk di aplikasi HP.`
- **Accordion Tertutup (`⌄`):** `Konten Invoice`.
- **Tombol Simpan:** `✓ Simpan Branding`.

---

## Screenshot 47 — Pengaturan › `Tim & Akses` (`Anggota Tim`)
- **Breadcrumb & Judul:** `Tim & Akses` / `Anggota Tim`
- **Tombol Kanan Atas:** `+ Tambah anggota`
- **6 Sub-Tab:**
  1. `Anggota Tim` (aktif hijau)
  2. `Role & Hak Akses`
  3. `Persetujuan`
  4. `Perangkat`
  5. `Perlu Ditinjau (Kasir HP)`
  6. `Jejak Audit`
- **Kolom Tabel:** `No.`, `Nama`, `Role`, `PIN HP`.
- **Baris Data 1:** `1` | `qodir Anjay` (`qabdul30@gmail.com`) | Badge `Owner` | ikon `✗` pada `PIN HP`.

---

## Screenshot 48 — Pengaturan › `Otomatisasi` (`Jadwal Otomatis`)
- **URL:** `https://dashboard.infois.ai/app/qrstudio/otomatisasi/jadwal`
- **Breadcrumb & Judul:** `Otomatisasi` / `Jadwal Otomatis`
- **Deskripsi:** `Pilih tugas yang berjalan otomatis setiap hari beserta jamnya (WIB).`
- **3 Sub-Tab:** `Jadwal` (aktif hijau), `Transaksi Berulang`, `Penagihan`.
- **Kartu Tugas Terjadwal (4 kartu tampak):**
  1. `Transaksi berulang` — `Membuat invoice, tagihan, dan jurnal dari template yang sudah jatuh tempo.` — Toggle `Aktif` (ON), `Jam*`: `06.00`, link: `Atur template transaksi berulang →`.
  2. `Ringkasan harian Tim AI` — `Ringkasan penjualan, kas, piutang, dan peringatan kemarin di percakapan Tim AI.` — Toggle `Aktif` (ON), `Jam*`: `07.00`.
  3. `Pengingat pelanggan perlu ditagih` — `Notifikasi ke tim penagihan. Tidak ada pesan yang dikirim ke pelanggan.` — Toggle `Aktif` (ON), `Jam*`: `08.00`, link: `Atur batas "perlu ditagih" & pesan →`.
  4. `Pengingat stok menipis` — `Notifikasi barang yang stoknya di bawah stok minimum.` — Toggle `Aktif` (ON), `Jam*`: `Jam*` terlihat di bawah.

---

## Screenshot 49 — `Bantuan` (`Pusat Bantuan`)
- **Judul Halaman:** `Bantuan`
- **2 Sub-Tab:** `Pusat Bantuan` (aktif hijau), `Kontak Support`
- **Hero Search:** Judul `Ada yang bisa kami bantu?`, subjudul `Cari panduan pemakaian Infois berdasarkan topik atau kata kunci.`, input `Contoh: cara membuat invoice`.
- **Blok `Jelajahi topik` (4 kartu):** `Demo` (`1 artikel`), `Started` (`2 artikel`), `Stok` (`3 artikel`), `Penjualan` (`1 artikel`).
- **2 Kolom Bawah:**
  - Kiri (`Artikel pilihan`): `Input penjualan` (`Cara input penjualan` · `Penjualan · 1 menit baca`).
  - Kanan (`Paling sering dibaca`): `Demo penggunaan infois.ai`, `Menambahkan barang/jasa/bahan-baku`, `Mulai menggunakan (Manual version) — Cara memulai menggunakan aplikasi manual - tidak dengan Tim AI`.

---

## Screenshot 50 — Konteks Sesi & Evaluasi Menyeluruh (1 dari 50 Tangkapan Layar)
- Menandai tercapainya **50 tangkapan layar** yang mencakup seluruh siklus sistem dari antarmuka percakapan AI, kasir POS, transaksi jual-beli, stok/persediaan, keuangan, akuntansi COA/jurnal, laporan keuangan/pajak, hingga pengaturan perusahaan, dokumen/nota, tim & akses, otomatisasi, dan pusat bantuan.

---

## Saran Arsitektur, Teknologi & Strategi Kompleks untuk Agen AI (`gemini-3-flash-preview`)

Karena `gemini-3-flash-preview` adalah model yang cepat/ringan dan tidak sedalam model reasoning besar dalam merancang sistem multi-modul berlapis, **kunci keberhasilannya adalah memecah sistem menjadi kontrak data yang ketat, mesin akuntansi deterministik di kode (bukan di LLM), dan alur build bertahap**.

### 1. Rekomendasi Stack Teknologi (Produksi & Stabil)
- **Frontend:** Next.js (App Router) + TypeScript + Tailwind CSS (dengan token tema gelap/terang & komponen tabel, drawer/modal, tab, grafik, dan *print stylesheet* `@media print` khusus nota termal 58mm/80mm serta A4 invoice).
- **Backend & Database:** PostgreSQL + Prisma/Drizzle ORM (atau Supabase/Neon) dengan **database transaction (`BEGIN ... COMMIT / ROLLBACK`)** untuk setiap posting jurnal, pembayaran, stok, dan tutup kasir.
- **Integrasi AI & Multimodal:**
  - Gunakan **Structured Outputs / JSON Schema** ketat dari Gemini agar prompt seperti `"jual 2 nasi goreng @25rb, bayar QRIS"` atau pembacaan foto nota/PDF/Excel menghasilkan **draf transaksi terstruktur** (`draft_entries`) yang harus disetujui user (`Setujui`) sebelum diposting.
  - **Jangan biarkan LLM menghitung saldo akun, HPP rata-rata, pajak, atau jurnal debit-kredit secara bebas**—semua kalkulasi wajib dijalankan oleh fungsi deterministik di backend/service layer.

### 2. Aturan Akuntansi & Integritas Sistem yang Wajib Dikunci
1. **Double-Entry Ledger & Neraca Saldo Selalu Seimbang:** Setiap dokumen yang diposting (Invoice, Pembayaran, Tagihan Pemasok, Biaya, Retur, Stok Opname, Penyusutan Aset, Kas/Bank, atau Jurnal Manual) harus menulis baris jurnal (`debit == kredit`) dengan `source_type` dan `source_id` yang jelas.
2. **Proteksi Akun Sistem (`is_system_account`, `module_only`):** Akun seperti `Kas` (`1-1100`), `Bank` (`1-1200`), `Piutang Usaha` (`1-1300`), `Persediaan Barang` (`1-1400`), dan `PPN Keluaran` (`2-1200`) ditandai di COA agar mutasi utamanya lewat modul terkait dan tercatat di `Jejak Audit`.
3. **HPP Rata-Rata (`Moving Average Cost`):** Saat pembelian/stok masuk, `new_avg_cost = ((old_qty * old_avg_cost) + (in_qty * in_unit_cost)) / (old_qty + in_qty)`. Saat penjualan barang terkelola stok, `COGS = sold_qty * current_avg_cost` dan stok berkurang; jika stok habis dan blokir jual aktif, tolak transaksi POS/AI dengan pesan jelas.
4. **Rekonsiliasi Tutup Kasir:** Hitung `expected_cash = opening_cash + cash_sales - cash_refunds_or_out`, lalu `variance = counted_cash - expected_cash`. Perbaiki anomali tampilan saat `0 nota` dengan aturan tegas: catat status `Lebih` / `Kurang` / `Pas` pada laporan shift dan sediakan opsi jurnal penyesuaian selisih kas ke akun pendapatan/beban selisih kas bila diaktifkan.
5. **Mode Pajak (`Belum termasuk pajak` vs `Sudah termasuk pajak`):** Simpan harga dasar/DPP dan tarif pajak secara eksplisit pada baris transaksi agar perubahan pengaturan pajak di masa depan tidak merusak angka historis maupun memicu pembulatan liar.

### 3. Strategi Prompting Bertahap untuk `gemini-3-flash-preview`
- **Tahap 1 — Database Schema & Seed COA:** Minta agen membuat skema tabel (`workspaces`, `users`, `roles`, `audit_logs`, `coa_accounts`, `journals`, `journal_lines`, `items`, `stock_movements`, `customers`, `suppliers`, `sales_orders`, `invoices`, `credit_notes`, `purchase_orders`, `supplier_bills`, `debit_notes`, `expenses`, `cash_bank_txns`, `fixed_assets`, `budgets`, `pos_shifts`, `pos_orders`, `ai_threads`, `ai_messages`, `ai_draft_actions`, `automation_jobs`) + seed COA standar (termasuk `1-1100` s.d. `1-1700` dan `2-1200`).
- **Tahap 2 — Mesin Akuntansi & Stok:** Bangun *service* posting jurnal, HPP rata-rata, piutang/hutang, dan laporan (`Laba Rugi`, `Neraca`, `Arus Kas`, `Neraca Saldo`, `AR/AP Aging`, `Rekap PPN`) terlebih dahulu sebelum menyambungkan UI kompleks.
- **Tahap 3 — Modul Operasional & POS:** Bangun `Kasir` (buka/tutup shift, cari SKU/barcode, keranjang, simpan/bayar, riwayat nota, tutup kasir + cetak struk) lalu `Penjualan`, `Pembelian`, `Katalog & Persediaan`, `Biaya`, `Kas & Bank`, `Aset Tetap`, `Anggaran`.
- **Tahap 4 — Tim AI, Pengaturan, Dokumen & Otomatisasi:** Sambungkan composer chat AI dengan *draft approval* (`Setujui`), `Profil Perusahaan` (termasuk konteks usaha AI), `Dokumen & Nota` (template + QR verifikasi + penomoran), `Tim & Akses` + `Jejak Audit`, dan `Otomatisasi` terjadwal.