# Spesifikasi Detail Sistem Kasir & ERP Berbasis AI (Infois.ai) — Bagian 2 (Screenshot 11–20)

Dokumen ini memuat spesifikasi detail per kata, kolom tabel, tab filter, status, dan fitur pada **Screenshot 11 sampai Screenshot 20** (modul **Penjualan**, **Pembelian**, dan **Inventori › Katalog Barang & Jasa**).

---

## Screenshot 11 — Penjualan › `Pesanan Penjualan` (`Pesanan Penjualan > Daftar`)

### Breadcrumb & Header Halaman
- **Breadcrumb:** `Pesanan Penjualan > Daftar`
- **Judul Halaman:** `Pesanan Penjualan`
- **Tombol Aksi Kanan Atas:** `Pesanan baru`

### Filter Tab Status
- `Belum selesai` (aktif dengan latar hijau)
- `Semua`

### Toolbar Tabel & Kolom
- **Pencarian:** Input `Cari` di kanan atas tabel.
- **Ikon Filter:** Ikon corong/filter dengan badge angka `0` di kanan kolom search.
- **Kolom Tabel:** `No.`, `Nomor`, `Pelanggan`, `Kirim` (dengan ikon panah sort `⌄`), `Total`, `Ditagih`, `Status`.
- **Empty State:**
  - Ikon dokumen/catatan dalam lingkaran hijau.
  - Judul tebal: `Belum ada pesanan penjualan`
  - Deskripsi 2 baris: `Catat pesanan pelanggan sebelum ditagih supaya pesanan yang belum terkirim/tertagih selalu terpantau.`

---

## Screenshot 12 — Penjualan › `Invoice`

### Header Halaman & Tombol Aksi
- **Judul Halaman:** `Invoice`
- **Tombol Kanan Atas (2 tombol):**
  1. `Export Excel` (dengan ikon unduh/excel)
  2. `Buat invoice`

### Grid 4 Kartu Ringkasan Tagihan
1. `Total ditagihkan` → `Rp 0` → Subteks hijau: `0 invoice terbit` (+ ikon dokumen).
2. `Belum dibayar` → `Rp 0` → Subteks kuning: `0 invoice terbuka` (+ ikon jam).
3. `Lewat jatuh tempo` → `Rp 0` → Subteks merah/pink: `0 invoice perlu ditagih` (+ ikon peringatan segitiga `!`).
4. `Sudah diterima` → `Rp 0` → Subteks hijau: `0% tingkat penagihan` (+ ikon centang lingkaran).

### Filter Tab Status Invoice (5 Tab)
- `Semua` (aktif hijau)
- `Draft`
- `Belum lunas`
- `Lunas`
- `Dibatalkan`

### Toolbar Tabel, Kolom & Empty State
- **Search & Filter:** Input `Cari` + ikon filter dengan badge `0` + ikon layout/kolom di kanan.
- **Kolom Tabel:** `No.`, `Nomor`, `Pelanggan`, `Jatuh tempo` (`⌄`), `Total` (`⌄`), `Sisa`, `Status`, `Verify`.
- **Empty State:** Ikon `X` dalam lingkaran hijau + teks tebal `Tidak ada data yang ditemukan`.

---

## Screenshot 13 — Penjualan › `Nota Kredit` (`Nota Kredit > Daftar`)

### Breadcrumb & Header
- **Breadcrumb:** `Nota Kredit > Daftar`
- **Judul Halaman:** `Nota Kredit`
- **Sidebar Khusus:** Di bawah `Invoice` pada menu `Penjualan`, muncul sub-item `Nota Kredit` (dengan titik hijau/aktif).

### Tabel & Empty State
- **Toolbar:** Input `Cari` + ikon filter dengan badge `0`.
- **Kolom Tabel:** `No.`, `Nomor`, `Pelanggan`, `Alasan`, `Total`, `Status`.
- **Empty State:**
  - Ikon dokumen dengan panah kembali/retur dalam lingkaran hijau.
  - Judul tebal: `Belum ada nota kredit`
  - Deskripsi 2 baris: `Buat nota kredit dari halaman invoice (tombol "Retur / potongan harga") untuk retur barang atau potongan harga.`

---

## Screenshot 14 — Penjualan › `Pelanggan`

### Header & Tombol Aksi
- **Judul Halaman:** `Pelanggan`
- **Tombol Kanan Atas (2 tombol):**
  1. `Impor` (dengan ikon panah upload/impor)
  2. `Buat pelanggan`

### Tabel & Empty State
- **Toolbar:** Input `Cari` + ikon filter dengan badge `0`.
- **Kolom Tabel:** `No.`, `Nama` (`⌄`), `Kontak`, `Invoice` (`⌄`), `Piutang` (`⌄`).
- **Empty State:** Ikon `X` dalam lingkaran hijau + teks tebal `Tidak ada data yang ditemukan`.

---

## Screenshot 15 — Pembelian › `Pesanan Pembelian` (`Pesanan Pembelian > Daftar`)

### Breadcrumb, Header & Tombol Aksi
- **Breadcrumb:** `Pesanan Pembelian > Daftar`
- **Judul Halaman:** `Pesanan Pembelian`
- **Tombol Kanan Atas:** `PO baru`

### Filter Tab Status
- `Belum selesai` (aktif hijau)
- `Semua`

### Tabel & Empty State
- **Toolbar:** Input `Cari` + ikon filter dengan badge `0`.
- **Kolom Tabel:** `No.`, `Nomor`, `Pemasok`, `Diharapkan tiba` (`⌄`), `Total`, `Ditagih`, `Status`.
- **Empty State:**
  - Ikon troli belanja dalam lingkaran hijau.
  - Judul tebal: `Belum ada pesanan pembelian`
  - Deskripsi 2 baris: `Buat PO sebelum membeli supaya pembelian terkontrol dan barang yang belum datang terpantau.`

---

## Screenshot 16 — Pembelian › `Tagihan Pemasok`

### Header & Tombol Aksi
- **Judul Halaman:** `Tagihan Pemasok`
- **Tombol Kanan Atas (2 tombol):**
  1. `Export Excel`
  2. `Input tagihan`

### Grid 4 Kartu Ringkasan Hutang/Tagihan
1. `Total tagihan` → `Rp 0` → Subteks hijau: `0 tagihan diposting` (+ ikon).
2. `Hutang terbuka` → `Rp 0` → Subteks kuning: `0 tagihan belum lunas` (+ ikon jam).
3. `Jatuh tempo ≤ 7 hari` → `Rp 0` → Subteks biru: `0 tagihan perlu disiapkan dananya` (+ ikon kalender).
4. `Lewat jatuh tempo` → `Rp 0` → Subteks merah/pink: `0 tagihan terlambat` (+ ikon peringatan `!`).

### Filter Tab Status (5 Tab)
- `Belum lunas` (aktif hijau)
- `Draft`
- `Lunas`
- `Dibatalkan`
- `Semua`

### Tabel & Empty State
- **Sub-item Sidebar Baru di Bawah `Tagihan Pemasok`:** `Retur Pembelian`.
- **Toolbar:** Input `Cari` + ikon filter dengan badge `0`.
- **Kolom Tabel:** `No.`, `Nomor`, `Pemasok`, `Jatuh tempo` (`⌄`), `Total` (`⌄`), `Sisa`, `Status`.
- **Empty State:** Ikon `X` dalam lingkaran hijau + teks tebal `Tidak ada data yang ditemukan`.

---

## Screenshot 17 — Pembelian › `Retur Pembelian (Nota Debit)` (`Retur Pembelian (Nota Debit) > Daftar`)

### Breadcrumb & Judul
- **Breadcrumb:** `Retur Pembelian (Nota Debit) > Daftar`
- **Judul Halaman:** `Retur Pembelian (Nota Debit)`

### Tabel & Empty State
- **Toolbar:** Input `Cari` + ikon filter dengan badge `0`.
- **Kolom Tabel:** `No.`, `Nomor`, `Pemasok`, `Alasan`, `Total`, `Status`.
- **Empty State:**
  - Ikon panah melingkar/retur dalam lingkaran hijau.
  - Judul tebal: `Belum ada retur pembelian`
  - Deskripsi 2 baris: `Buat dari halaman tagihan pemasok (tombol "Retur pembelian") untuk barang yang dikembalikan atau potongan harga dari pemasok.`

---

## Screenshot 18 — Pembelian › `Pemasok`

### Header & Tombol Aksi
- **Judul Halaman:** `Pemasok`
- **Tombol Kanan Atas (2 tombol):**
  1. `Impor`
  2. `Buat pemasok`

### Tabel & Empty State
- **Toolbar:** Input `Cari` + ikon filter dengan badge `0`.
- **Kolom Tabel:** `No.`, `Nama` (`⌄`), `Kontak`, `Tagihan` (`⌄`), `Hutang` (`⌄`).
- **Empty State:** Ikon `X` dalam lingkaran hijau + teks tebal `Tidak ada data yang ditemukan`.

---

## Screenshot 19 — Form Modal / Drawer Tambah Pemasok (`dashboard.infois.ai/app/qrstudio/pemasok`)

### Struktur Form 2 Kolom (Pada Field Atas) & Field Penuh (Pada Field Bawah)
- **Baris 1 (2 kolom):**
  - Kiri: `Nama pemasok*` (wajib, tampak fokus dengan border hijau).
  - Kanan: `Kontak`
- **Baris 2 (2 kolom):**
  - Kiri: `Email`
  - Kanan: `Telepon`
- **Baris 3 (1 kolom lebar penuh):**
  - `NPWP`
- **Baris 4 (1 kolom lebar penuh, textarea multi-baris):**
  - `Alamat`
- **Baris 5 (1 kolom lebar penuh, textarea multi-baris):**
  - `Rekening pemasok`
  - Helper text di bawahnya: `Rekening resmi pemasok. Waspadai permintaan transfer ke rekening yang berbeda.`
- **Baris 6 (1 kolom lebar penuh, textarea multi-baris):**
  - `Catatan internal`

### Tombol Aksi Bawah Form (3 Tombol)
1. `Buat` (hijau terang, menyimpan dan menutup)
2. `Buat & buat lainnya` (menyimpan dan mereset form untuk input pemasok berikutnya)
3. `Batal` (membatalkan dan menutup form)

---

## Screenshot 20 — Inventori › `Katalog Barang & Jasa` (`Katalog > Katalog Barang & Jasa`)

### Breadcrumb, Header & Tombol Aksi
- **Breadcrumb:** `Katalog > Katalog Barang & Jasa`
- **Judul Halaman:** `Katalog Barang & Jasa`
- **Tombol Kanan Atas (3 tombol):**
  1. `Export` (ikon panah unduh ke bawah)
  2. `Impor` (ikon panah unggah ke atas)
  3. `Buat barang/jasa`

### Sub-Tab Katalog (2 Tab)
- `Barang & Jasa` (aktif dengan garis bawah hijau)
- `Kategori`

### Filter Aktif, Kolom Tabel & Empty State
- **Baris Filter Aktif:** Label `Filter aktif` + chip `Status: Aktif ×` (dengan tombol close/hapus di kanan baris).
- **Toolbar:** Input `Cari` + ikon filter dengan badge `1` + ikon grid/tampilan kolom di kanan.
- **Kolom Tabel (10 kolom):**
  1. `No.`
  2. `Foto`
  3. `Nama` (`⌄`)
  4. `Kategori`
  5. `Jenis`
  6. `Stok`
  7. `Harga` (`⌄`)
  8. `HPP`
  9. `Margin`
  10. `Aktif`
  11. `Di POS` *(terlihat di ujung kanan kolom ke-11 pada tabel)*
- **Empty State:** Ikon `X` dalam lingkaran hijau + teks tebal `Tidak ada data yang ditemukan`.