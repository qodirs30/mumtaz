# Spesifikasi Detail Sistem Kasir & ERP Berbasis AI (Infois.ai) — Bagian 1 (Screenshot 01–10)

Dokumen ini merupakan **spesifikasi teknis dan fungsional tingkat sangat detail** yang disusun dari **Screenshot 01 sampai Screenshot 10** pada workspace `qrstudio` (`dashboard.infois.ai`). Dokumen ini ditujukan sebagai **blueprint/panduan implementasi** untuk AI agen coding (termasuk model ringan/cepat seperti `gemini-3-flash-preview`) agar setiap teks, label, tombol, perhitungan, state, dan alur kerja dapat dibangun secara utuh dan konsisten.

---

## Aturan Pemakaian untuk AI Agen (`gemini-3-flash-preview`)
1. **Jangan menyederhanakan fitur:** Setiap label, tab, metrik, status, dan alur yang tertera di bawah wajib diimplementasikan atau dimodelkan secara eksplisit di schema database, API/state, dan UI.
2. **Pemisahan yang tegas:**
   - **AI Chat / Tim AI** bersifat *propose-then-approve* ("Tidak ada yang dicatat sebelum Anda menekan Setujui").
   - **Kasir (POS)** bersifat *shift-based* (Buka Kasir → Transaksi/Keranjang/Simpan/Bayar → Riwayat Nota/Printer Struk → Tutup Kasir & Rekonsiliasi Laci → Laporan Tutup Kasir).
   - **Dashboard** bersifat agregatif/analitik lintas modul berdasarkan periode aktif.
3. **Konsistensi format mata uang & tanggal:** Gunakan format Rupiah (`Rp 0`, `Rp 100.000`, `Rp 50.000`) dan tanggal bahasa Indonesia (`21 Nov 2026 09:13`, `Jun 2026`, `Nov 2026`, `Des 2026`, `Jan 2027`).

---

## Screenshot 01 — Beranda Percakapan AI & Ringkasan Cepat (`Percakapan baru`)

### Identitas & Konteks Layar
- **URL/Rute contoh:** `/app/qrstudio/invoice` (di status bar bawah kiri terlihat pada awal sesi) / Beranda Workspace `qrstudio`.
- **Tema:** *Dark mode* dominan hitam/hijau tua dengan aksen hijau terang (`#22c55e` / emerald) pada tombol aktif, ikon, dan garis/indikator.
- **Pengguna & Workspace:** Nama pengguna `qodir Anjay`, workspace/perusahaan `qrstudio`.

### Sidebar Kiri (Navigasi Utama & Kuota)
- **Logo Brand:** `Infois.ai` dengan ikon kotak-kotak/grid hijau di bagian kiri.
- **Kartu Tim AI:**
  - Judul: `Tim AI Anda`
  - Subjudul: `6 tim siap bekerja`
  - Ikon: 6 avatar/ikon lingkaran bertumpuk di kiri, panah kanan `>` di kanan.
- **Kolom Pencarian Riwayat:**
  - Placeholder: `Cari riwayat percakapan` dengan ikon kaca pembesar di kiri.
- **Area Riwayat Kosong:**
  - Teks tengah: `Percakapan Anda akan muncul di sini.`
- **Panel Trial (Kotak Hijau Border/BG Tipis):**
  - Judul kiri: `Trial semua fitur`
  - Keterangan kanan: `14 hari lagi`
  - Progress bar horizontal hijau.
  - Link/tombol bawah: `Pilih paket →`
- **Panel Koin / Kuota AI:**
  - Ikon koin emas + angka besar: `50`
  - Persentase kanan: `0% terpakai`
  - Teks bawah kiri: `Bonus baru 1 Des`
  - Tautan aksi kanan: `Isi ulang`
- **Pintasan Backoffice:**
  - Ikon grid + label kiri: `Backoffice`
  - Label kanan: `menu lengkap`
- **Profil Bawah:**
  - Avatar foto pengguna `qodir Anjay`
  - Baris 1: `qodir Anjay`
  - Baris 2: `qrstudio`
  - Ikon up/down chevron di kanan.

### Top Bar (Area Utama Kanan)
- **Kiri:**
  - Judul: `Percakapan baru`
  - Subjudul: `qrstudio`
- **Kanan:**
  - Tombol: `Percakapan baru` (dengan ikon edit/compose).
  - Ikon lonceng notifikasi dengan badge angka `1`.
  - Toggle switch: `Mode cepat` (posisi off/kiri pada screenshot).
  - Tombol: `Backoffice` (dengan ikon grid).

### Konten Utama — Greeting & 3 Kartu Metrik Hari Ini
- **Heading Utama:** `Selamat pagi, qodir`
- **Subheading:** `6 tim AI siap bekerja untuk usaha Anda. Ceritakan saja transaksinya atau tanyakan apa pun, tidak perlu paham akuntansi.`
- **Grid 3 Kartu Metrik (1 baris, 3 kolom):**
  1. `Penjualan hari ini` → Nilai: `Rp 0` → Subteks: `0 transaksi`
  2. `Saldo kas & bank` → Nilai: `Rp 0` → Subteks: `per hari ini`
  3. `Piutang telat bayar` → Nilai: `Rp 0` → Subteks: `0 pelanggan`

### Grid 6 Pintasan Modul (2 baris × 3 kolom)
Setiap kartu memiliki ikon hijau di kiri atas, judul bold, dan deskripsi singkat di bawahnya:
1. `Penjualan` (dengan ikon panah keluar/eksternal kecil `↗`) — Deskripsi: `Invoice, pesanan & pelanggan`
2. `Pembelian` — Deskripsi: `Tagihan & pesanan ke pemasok`
3. `Inventori` — Deskripsi: `Stok barang & gudang`
4. `Keuangan` — Deskripsi: `Kas, bank & uang muka`
5. `Akuntansi` — Deskripsi: `Jurnal & buku besar`
6. `Laporan` — Deskripsi: `Laba rugi, neraca & arus kas`

### Input Multimodal, Prompt Saran & Composer Chat AI
- **Baris Upload/Drag & Drop:**
  - Ikon kamera + teks: `Bisa juga kirim foto nota, voice note, PDF, atau Excel daftar barang: seret saja ke layar ini.`
- **Baris Saran Pertanyaan Cepat ("Bingung letak menu? Tanya saja:"):**
  - Label: `Bingung letak menu? Tanya saja:`
  - 3 chip/tombol saran:
    1. `Di mana menu stok opname?`
    2. `Cara membuat invoice?`
    3. `Apa itu pusat biaya?`
- **Kotak Input Chat Utama:**
  - Placeholder: `Minta Tim AI... contoh: jual 2 nasi goreng @25rb, bayar QRIS`
  - Baris bawah di dalam input box:
    - Kiri: ikon lampiran (`paperclip`) dan ikon mikrofon (`voice note`).
    - Kanan: tombol kirim lingkaran hijau dengan panah atas (`↑`).
- **Disclaimer Bawah Composer (2 baris kecil di tengah):**
  - Baris 1: `Tidak ada yang dicatat sebelum Anda menekan Setujui. Shift+Enter untuk baris baru.`
  - Baris 2: `AI dapat membuat kesalahan, periksa sebelum melakukan keputusan!`

---

## Screenshot 02 — Dashboard Utama (Bagian Atas)

### Navigasi & Top Bar
- **Kiri atas:** Tombol kembali `<`, Logo `Infois.ai`.
- **Switch Workspace:** Badge/avatar `Q` + nama `qrstudio` + dropdown `⌄`.
- **Pencarian Menu:** Input `Cari menu`.
- **Menu Sidebar yang Tampak:**
  - Item aktif (highlight hijau): `Dashboard`
  - Grup `Penjualan` (expanded `^`):
    - `Kasir`
    - `Pesanan Penjualan`
    - `Invoice`
    - `Pelanggan`
  - Grup `Pembelian` (collapsed `⌄` atau mulai terlihat judulnya).
  - Panel bawah: `Trial semua fitur` (`14 hari lagi`), `Pilih paket →`.
- **Top Bar Kanan:**
  - Search bar: `Cari`
  - Lonceng notifikasi + badge `1`
  - Ikon spark/AI
  - Avatar profil pengguna.

### Konten Dashboard (Bagian Atas)
- **Header:** Judul `Dashboard` di kiri; tombol dropdown periode `Periode: Bulan ini` (dengan ikon kalender) di kanan.
- **Baris 1 — 3 Kartu KPI Keuangan Utama:**
  1. `Kas & bank saat ini` → `Rp 0` → Teks hijau: `Saldo hari ini · grafik: saldo akhir tiap bulan` (+ ikon uang).
  2. `Omzet · Bulan ini` → `Rp 0` → Teks biru/link: `Beban Rp 0 ↗`.
  3. `Laba bersih · Bulan ini` → `Rp 0` → Teks hijau/link: `Margin 0% ↗`.
- **Baris 2 — 3 Kartu KPI Piutang, Hutang & Proyeksi:**
  1. `Total piutang` → `Rp 0` → Subteks: `Usaha Rp 0 · 0 invoice terlambat` (+ ikon dokumen).
  2. `Total hutang` → `Rp 0` → Subteks: `Pemasok Rp 0 · 0 tagihan jatuh tempo ≤ 7 hari` (+ ikon).
  3. `Proyeksi kas 3 bulan` → `Rp 0` → Teks hijau: `Rata-rata bergerak 3 bulan` (+ ikon grafik).
- **Baris 3 (Mulai Terlihat di Bawah):**
  - Kiri: Kartu `Pendapatan, beban & proyeksi` dengan subjudul `Garis penuh = aktual (bulan ini s.d. hari ini), putus-putus = proyeksi.` dan sumbu Y mulai `Rp 1`, `Rp 0,8`, `Rp 0,6`, `Rp 0,4`.
  - Kanan: Kartu `Komposisi beban · Bulan ini` (area kosong saat belum ada data).

---

## Screenshot 03 — Dashboard Utama (Bagian Tengah: Grafik & Aging)
- **Lanjutan Kartu Kiri (`Pendapatan, beban & proyeksi`):**
  - Skala negatif sumbu Y: `Rp -0,6`, `Rp -0,8`, `Rp -1`.
  - Label sumbu X: `Nov 2026`, `Des 2026`, `Jan 2027`.
  - Legenda bawah (4 item):
    - Lingkaran hijau: `Pendapatan`
    - Lingkaran abu-abu kehijauan: `Beban`
    - Lingkaran hijau: `Proyeksi pendapatan`
    - Lingkaran abu-abu kehijauan: `Proyeksi beban`
- **Kartu Besar Kiri (`Arus kas bulanan`):**
  - Subjudul: `Kas masuk vs keluar dari seluruh akun kas & bank, dan saldo akhir bulan.`
  - Sumbu Y: `Rp 0` sampai `Rp 1` (interval `0,1`).
  - Sumbu X: `Jun 2026`, `Jul 2026`, `Agt 2026`, `Sep 2026`, `Okt 2026`, `Nov 2026` dengan titik node di `Rp 0`.
  - Legenda bawah (3 item): `Saldo akhir`, `Kas masuk`, `Kas keluar`.
- **Kartu Kanan (`Umur piutang vs hutang`):**
  - Subjudul: `Makin ke kanan makin lama lewat jatuh tempo.`
  - Sumbu Y: `Rp 0`, `Rp 0,4`, `Rp 0,8`.
  - Sumbu X (5 kategori umur): `Belum JT`, `1-30 hari`, `31-60 hari`, `61-90 hari`, `> 90 hari`.
  - Legenda bawah (2 item): lingkaran hijau `Piutang`, lingkaran abu-abu `Hutang`.

---

## Screenshot 04 — Dashboard Utama (Bagian Bawah: Pelanggan & Jatuh Tempo)
- **Kartu Kiri (`Pelanggan terbesar · Bulan ini`):**
  - Sumbu X horizontal: `Rp 0`, `Rp 0,2`, `Rp 0,4`, `Rp 0,6`, `Rp 0,8`, `Rp 1`.
  - Legenda bawah: lingkaran hijau `Omzet (tanpa pajak)`.
- **Kartu Kanan (`Invoice lewat jatuh tempo`):**
  - Header kolom tabel: `No.`, `Nomor`, `Pelanggan`, `Jatuh tempo`, `Terlambat`, `Sisa tagihan`.
  - Empty state: ikon `X` dalam lingkaran hijau + teks tebal `Tidak ada invoice yang lewat jatuh tempo`.
- **Kartu Lebar Bawah (`Tagihan pemasok jatuh tempo (7 hari)`):**
  - Header kolom tabel: `No.`, `Nomor`, `Pemasok`, `No. pemasok`, `Jatuh tempo`, `Sisa hutang`.
  - Empty state: ikon `X` dalam lingkaran hijau + teks tebal `Tidak ada tagihan yang jatuh tempo dalam 7 hari`.

---

## Screenshot 05 — Halaman Kasir (POS) Saat Katalog & Keranjang Kosong

### Header Bar POS (Full Screen / Mode Kasir)
- **Kiri:**
  - Judul: `qrstudio`
  - Subjudul: `Kasir W1 · qodir Anjay`
- **Kanan:**
  - Badge status hijau: `Online` (dengan ikon awan).
  - Tombol menu titik tiga vertikal (`⋮`).

### Baris Status Shift Kasir
- **Kiri:** Ikon gembok terbuka hijau + teks `Kasir dibuka 21 Nov 2026 09:13`.
- **Kanan:** Tombol/link teks hijau `Tutup kasir`.

### Panel Kiri (Katalog & Pencarian Produk)
- **Search Bar:**
  - Input: `Cari barang, barcode, SKU`
  - Di dalam sisi kanan search bar terdapat 2 ikon: ikon grid/barcode/QR dan ikon chat/bubble.
  - Di sebelah kanan luar search bar: ikon jam/riwayat.
- **Empty State Katalog:**
  - Ikon kotak/arsip dalam lingkaran hijau.
  - Judul tebal: `Katalog kosong`
  - Subteks: `Tambahkan barang di website (Barang & Gudang › Katalog).` *(Catatan teknis: perhatikan perbedaan istilah `Barang & Gudang › Katalog` di teks ini dibanding sidebar `Inventori › Katalog Barang & Jasa` pada SS 20).*

### Panel Kanan (Keranjang Pesanan)
- **Header Panel:** Judul `Pesanan` di kiri; ikon bookmark di kanan atas.
- **Empty State Keranjang:**
  - Ikon troli belanja dalam lingkaran hijau.
  - Judul tebal: `Belum ada pesanan`
  - Deskripsi 2 baris: `Ketuk barang untuk menambah. Tekan lama (atau klik kanan / tombol ···) untuk pilih satuan, jumlah, atau catatan.`
- **Footer Panel Keranjang (2 Tombol Bawah):**
  - Tombol kiri: `Simpan` (dengan ikon bookmark, nonaktif/redup saat keranjang kosong).
  - Tombol kanan (lebih lebar): `Bayar Rp 0` (nonaktif/redup saat `Rp 0`).

---

## Screenshot 06 — Kasir (POS) dengan Menu Opsi (`⋮`) Terbuka
- Sama seperti Screenshot 05, tetapi klik tombol `⋮` di kanan atas membuka **menu dropdown mengambang** dengan urutan item berikut:
  1. Ikon jam + teks: `Riwayat nota`
  2. Ikon printer + teks: `Printer struk`
  3. Ikon gembok terkunci + teks: `Tutup kasir`
  4. Ikon refresh/muat ulang + teks: `Muat ulang katalog`
  5. Baris pemilih tema (3 tombol ikon bersebelahan):
     - Ikon matahari (`Light`)
     - Ikon bulan (`Dark`)
     - Ikon monitor/desktop (`System` — terlihat sedang aktif dengan border/highlight).
  6. Garis pemisah, lalu: ikon panah kiri `←` + teks `Kembali ke dashboard`.

---

## Screenshot 07 — Kasir (POS) → `Riwayat nota`
- **Header:** Tombol panah kembali `←` di kiri; judul `Riwayat nota`.
- **Konten Tengah (Empty State):**
  - Ikon dokumen dalam lingkaran hijau.
  - Teks tebal: `Belum ada penjualan di kasir web ini`

---

## Screenshot 08 — Kasir (POS) → `Tutup kasir` (Input Hitung Fisik Laci)
- **Header:** Tombol panah kembali `←` di kiri; judul `Tutup kasir`.
- **Kartu Ringkasan Shift (Kotak Gelap dengan Garis Batas):**
  - `Jumlah nota`: `0`
  - `Total penjualan`: `Rp 0`
  - `Tunai`: `Rp 0`
  - `Transfer`: `Rp 0`
  - `Bon (belum dibayar)`: `Rp 0`
  - Garis pemisah horizontal tipis.
  - `Uang awal`: `Rp 100.000`
  - `Seharusnya di laci` (bold): `Rp 100.000` (bold)
- **Field Input Hitung Fisik:**
  - Label mengambang di border: `Uang di laci (hitung fisik)`
  - Prefix mata uang: `Rp`
  - Nilai yang sedang diketik/terisi pada screenshot: `150000` (dengan kursor aktif di akhir angka dan border hijau fokus).
- **Indikator Selisih:**
  - Kiri (teks kuning/oranye bold): `Lebih`
  - Kanan (teks kuning/oranye bold): `Rp 50.000`
  - *Logika perhitungan:* `Selisih = Uang di laci (hitung fisik) - Seharusnya di laci`. Jika `> 0` tampil `Lebih` + nominal; jika `< 0` tampil `Kurang` + nominal positif; jika `= 0` pas/seimbang.
- **Tombol Aksi Utama (Hijau Terang Penuh):**
  - `Tutup kasir & cetak laporan`

---

## Screenshot 09 — Print Preview `LAPORAN TUTUP KASIR`
- **Latar Belakang Aplikasi:** Halaman `Kasir ditutup` (dengan tombol kembali `←` di kiri atas).
- **Modal / Dialog Cetak Browser (`Print`):**
  - **Preview Dokumen Struk (Kiri):**
    - Header tengah: `qrstudio` / `LAPORAN TUTUP KASIR`
    - Blok metadata:
      - `Kasir`: `qodir Anjay`
      - `Buka`: `21/11/2026 09:13`
      - `Tutup`: `21/11/2026 09:15`
    - Garis putus-putus (`---`), lalu rincian transaksi:
      - `Jumlah nota`: `0`
      - `Total penjualan`: `Rp 0`
      - `Tunai`: `Rp 0`
      - `Transfer`: `Rp 0`
      - `Bon (belum dibayar)`: `Rp 0`
    - Garis putus-putus (`---`), lalu rekonsiliasi kas:
      - `Uang awal`: `Rp 100.000`
      - `Seharusnya di laci`: `Rp 100.000`
      - `Uang dihitung`: `Rp 150.000`
      - `Selisih`: `Rp 50.000`
    - Footer tengah bawah: `Dicetak 21/11/2026 09:15`
  - **Panel Kontrol Print (Kanan):**
    - Judul: `Print` | Jumlah lembar: `1 sheet of paper`
    - `Destination`: `Microsoft Print to PDF`
    - `Pages`: `All`
    - `Layout`: `Portrait`
    - `Color`: `Color`
    - `More settings` (`⌄`)
    - Tombol biru bawah: `Print` (terlihat sebagian).

---

## Screenshot 10 — Dashboard Setelah Kembali dari Kasir (Sidebar Bagian Pembelian & Inventori)
- **Konten Utama:** Kembali ke `Dashboard` dengan seluruh nilai KPI masih `Rp 0` / `0` (menandakan tutup kasir dengan `0 nota` tidak menambah omzet/penjualan hari ini; perlu diuji apakah selisih `Rp 50.000` masuk ke kas/jurnal atau tidak).
- **Perluasan Sidebar Kiri:**
  - Grup `Pembelian` terbuka (`^`):
    - `Pesanan Pembelian`
    - `Tagihan Pemasok`
    - `Pemasok`
  - Grup `Inventori` terbuka (`^`):
    - `Katalog Barang & Jasa`
    - `Persediaan`
  - Grup `Keuangan` mulai tampak di bawah (`^`).