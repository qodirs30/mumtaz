# Spesifikasi Detail Sistem Kasir & ERP Berbasis AI (Infois.ai) — Bagian 4 (Screenshot 31–40)

Dokumen ini memuat spesifikasi detail per kata, tab, filter, kolom, dan aturan perhitungan pada **Screenshot 31 sampai Screenshot 40** (lanjutan **Bagan Akun / COA**, **Pengaturan Pajak**, serta seluruh modul **Laporan**: *Laporan Keuangan*, *Laporan Penjualan*, *Laporan Piutang & Hutang*, *Laporan Pajak*, dan *Buku Besar*).

---

## Screenshot 31 — Akuntansi › `Bagan Akun (COA)` (Baris 4–10 & Pagination)

### Baris Akun Terlihat (Nomor 4 s.d. 10)
4. `4` | `1-1350` | `Piutang Karyawan` — Subteks: `Aset Lancar` | Tipe: `Aset` | Kas/Bank: `✗` | Aktif: `✓`
5. `5` | `1-1360` | `Piutang Lain-lain` — Subteks: `Aset Lancar` | Tipe: `Aset` | Kas/Bank: `✗` | Aktif: `✓`
6. `6` | `1-1400` | `Persediaan Barang` — Subteks: `Aset Lancar · akun sistem · hanya lewat modul` | Tipe: `Aset` | Kas/Bank: `✗` | Aktif: `✓`
7. `7` | `1-1500` | `PPN Masukan` — Subteks: `Aset Lancar · akun sistem` | Tipe: `Aset` | Kas/Bank: `✗` | Aktif: `✓`
8. `8` | `1-1510` | `PPh Dibayar di Muka` — Subteks: `Aset Lancar` | Tipe: `Aset` | Kas/Bank: `✗` | Aktif: `✓`
9. `9` | `1-1600` | `Biaya Dibayar di Muka` — Subteks: `Aset Lancar` | Tipe: `Aset` | Kas/Bank: `✗` | Aktif: `✓`
10. `10` | `1-1700` | `Uang Muka Pembelian` — Subteks: `Aset Lancar` | Tipe: `Aset` | Kas/Bank: `✗` | Aktif: `✓`

### Footer Tabel & Pagination
- Kiri: `Menampilkan 1 sampai 10 dari 50 hasil`
- Tengah: `per halaman` + dropdown `10 ⌄`
- Kanan: tombol halaman `1` (aktif hijau), `2`, `3`, `4`, `5`, dan tombol panah kanan `>`.

---

## Screenshot 32 — Akuntansi › `Pengaturan Pajak` (`Pajak Penjualan` — Bagian Atas)

### Header & Sub-Tab Pajak
- **Kategori:** `Pengaturan Pajak`
- **Judul Halaman:** `Pajak Penjualan`
- **2 Sub-Tab:**
  1. `Pajak Penjualan` (aktif dengan garis bawah hijau)
  2. `Tarif & Jenis PPh`

### Form Pengaturan Pajak Penjualan (Bagian Atas)
- **Judul Blok:** `Pajak Penjualan`
- **Deskripsi:** `Dipakai sebagai default di setiap invoice baru dan katalog. Tarif per baris tetap bisa diubah (mis. barang bebas pajak = 0%).`
- **Baris Input 1 (2 kolom):**
  - Kiri: `Nama pajak*` → nilai: `PPN`
  - Kanan: `Tarif pajak*` → nilai: `0` dengan suffix `%`
  - Helper di bawah tarif pajak: `Isi 0 bila perusahaan belum memungut pajak (non-PKP).`
- **Pilihan Mode `Harga jual*` (2 tombol toggle):**
  1. `Belum termasuk pajak` (aktif hijau)
  2. `Sudah termasuk pajak`
  - Deskripsi di bawahnya: `Angka harga di Katalog belum termasuk pajak; pajak ditambahkan di atas harga saat transaksi. Berlaku untuk Katalog, invoice baru, kasir (POS), dan Asisten AI. Per invoice tetap bisa dipilih lain; harga Katalog disesuaikan otomatis.`
- **Dropdown `Akun pajak penjualan (COA)*`:**
  - Nilai terpilih: `2-1200 — PPN Keluaran` (dengan tombol clear `×`, dropdown `⌄`, dan tombol `+` di kanan).

---

## Screenshot 33 — Akuntansi › `Pengaturan Pajak` (`Pajak Penjualan` — Bagian Bawah)
- **Lanjutan blok `Harga jual*` & `Akun pajak penjualan (COA)*`:**
  - Helper di bawah COA: `Akun kewajiban yang dikredit sebesar pajak saat invoice terbit. Default: PPN Keluaran.`
- **Kotak `Contoh Perhitungan`:**
  - Judul: `Contoh Perhitungan`
  - Subjudul: `Untuk 1 barang dengan harga Rp 1.000.000.`
  - Kalkulasi tampil: `DPP Rp 1.000.000 + PPN 0% Rp 0 = Total ditagih Rp 1.000.000`
- **Tombol Aksi Bawah:**
  - `✓ Simpan` (hijau terang)
  - `Batal`

---

## Screenshot 34 — Laporan › `Laporan Keuangan` (`Laporan Laba Rugi` — Bagian Atas)

### Header & 6 Sub-Tab Laporan Keuangan
- **Kategori:** `Laporan Keuangan`
- **Judul Halaman:** `Laporan Laba Rugi`
- **Tombol Kanan Atas:** `Unduh` (ikon panah unduh ke bawah)
- **6 Sub-Tab:**
  1. `Laba Rugi` (aktif dengan garis bawah hijau)
  2. `Neraca`
  3. `Perubahan Ekuitas`
  4. `Arus Kas`
  5. `Kas per Pengguna`
  6. `Proyeksi`

### Filter Periode Laba Rugi (4 Field)
1. `Periode`: `Hari ini` (dengan tombol clear `×` dan dropdown `⌄`)
2. `Dari`: `21 Nov 2026`
3. `Sampai`: `21 Nov 2026`
4. `Bandingkan dengan`: `Tanpa pembanding`

### Struktur Tabel Laba Rugi (Bagian Atas)
- **Header Kolom:** `Keterangan` | `Jumlah` | `%`
- **Kelompok 1 (`Pendapatan Usaha`):**
  - Baris kosong/status: `Tidak ada transaksi` | `-`
  - Baris subtotal: `Total Pendapatan Usaha` | `Rp 0` | `-`
- **Kelompok 2 (`Harga Pokok Penjualan`):**
  - Baris kosong/status: `Tidak ada transaksi` | `-`
  - Baris subtotal: `Total Harga Pokok Penjualan` | `Rp 0` | `-`
- Baris total di bawahnya mulai terlihat: `Laba Kotor`.

---

## Screenshot 35 — Laporan › `Laporan Keuangan` (`Laporan Laba Rugi` — Bagian Bawah)
- **Lanjutan `Harga Pokok Penjualan` & `Laba Kotor`:** `Rp 0` | `-`
- **Kelompok 3 (`Beban Operasional`):**
  - `Tidak ada transaksi` | `-`
  - `Total Beban Operasional` | `Rp 0` | `-`
  - `Laba Operasional` | `Rp 0` | `-`
- **Kelompok 4 (`Pendapatan Lain-lain`):**
  - `Tidak ada transaksi` | `-`
  - `Total Pendapatan Lain-lain` | `Rp 0` | `-`
- **Kelompok 5 (`Beban Lain-lain`):**
  - `Tidak ada transaksi` | `-`
  - `Total Beban Lain-lain` | `Rp 0` | `-`
- **Baris Akhir (Hijau Tebal):**
  - `Laba (Rugi) Bersih` | `Rp 0` | `-`
- **Catatan Kaki Tabel:**
  - `Kolom % = persentase terhadap Omzet Rp 0; tanpa omzet, persentase tidak dihitung (–).`

---

## Screenshot 36 — Laporan › `Laporan Penjualan`

### Header & 3 Sub-Tab Laporan Penjualan
- **Kategori:** `Laporan Penjualan`
- **Judul Halaman:** `Laporan Penjualan`
- **Tombol Kanan Atas:** `Unduh`
- **3 Sub-Tab:**
  1. `Ringkasan` (aktif dengan garis bawah hijau)
  2. `Per Pelanggan`
  3. `Per Barang & Jasa`

### Filter Periode (3 Field)
- `Periode`: `Hari ini` (`×` `⌄`)
- `Dari`: `21 Nov 2026`
- `Sampai`: `21 Nov 2026`

### Grid 4 Kartu Ringkasan Penjualan
1. `Penjualan bersih (DPP)` → `Rp 0` → Subteks: `0 invoice · 0 pelanggan`
2. `Total ditagih (incl. PPN)` → `Rp 0` → Subteks: `PPN Rp 0 · diskon Rp 0`
3. `Laba kotor` → `Rp 0` (teks hijau) → Subteks: `HPP Rp 0 · margin 0%`
4. `Belum dibayar` → `Rp 0` → Subteks: `Sudah diterima Rp 0`

### Blok `Penjualan per bulan`
- **Subjudul:** `Rata-rata nilai invoice Rp 0.`
- **Kolom Tabel:** `Bulan`, `Invoice`, `Penjualan bersih`, `PPN`, `Total`, `HPP`, `Laba kotor`, `Belum dibayar`.
- **Baris Data Terlihat:** `November 2026` | `0` | `Rp 0` | `Rp 0` | `Rp 0` | `Rp 0` | `Rp 0` | `Rp 0`.

---

## Screenshot 37 — Laporan › `Piutang & Hutang` (`Umur Piutang (AR Aging)`)

### Header & 4 Sub-Tab Piutang & Hutang
- **Kategori:** `Laporan Piutang & Hutang`
- **Judul Halaman:** `Umur Piutang (AR Aging)`
- **Tombol Kanan Atas:** `Unduh`
- **4 Sub-Tab:**
  1. `Umur Piutang` (aktif dengan garis bawah hijau)
  2. `Kartu Piutang`
  3. `Umur Hutang`
  4. `Kartu Hutang`

### Filter & Tabel AR Aging
- **Field Tanggal:** `Per tanggal*` → `21 Nov 2026`
- **Kolom Tabel:** `Pelanggan`, `Invoice`, `Belum jatuh tempo`, `1–30 hari`, `31–60 hari`, `61–90 hari`, `> 90 hari`, `Total`.
- **Baris Kosong:** `Tidak ada piutang terbuka.`
- **Baris Total (Hijau Tebal):** `Total` | `Rp 0` | `Rp 0` | `Rp 0` | `Rp 0` | `Rp 0` | `Rp 0`.
- **Catatan Kaki:** `Umur dihitung dari tanggal jatuh tempo invoice.`

---

## Screenshot 38 — Laporan › `Pajak` (`Rekap PPN` — Bagian Atas)

### Header & 2 Sub-Tab Pajak
- **Kategori:** `Laporan Pajak`
- **Judul Halaman:** `Rekap PPN`
- **Tombol Kanan Atas:** `Unduh`
- **2 Sub-Tab:**
  1. `Rekap PPN` (aktif dengan garis bawah hijau)
  2. `PPh Dipotong`

### Filter Periode
- `Periode`: `Hari ini` (`×` `⌄`)
- `Dari`: `21 Nov 2026`
- `Sampai`: `21 Nov 2026`

### Grid 3 Kartu Ringkasan PPN
1. `PPN Keluaran` → `Rp 0` → Subteks: `DPP Rp 0`
2. `PPN Masukan` → `Rp 0` → Subteks: `DPP Rp 0`
3. `Lebih bayar` → `Rp 0` (teks hijau) → Subteks: `Keluaran - Masukan`

### Blok `Per masa pajak` (Bagian Atas)
- **Kolom Tabel:** `Masa`, `DPP Keluaran`, `PPN Keluaran`, `DPP Masukan`, `PPN Masukan`, `Kurang (lebih) bayar`.
- **Baris Data:** `November 2026` | `Rp 0` | `Rp 0` | `Rp 0` | `Rp 0` | `Rp 0`.

---

## Screenshot 39 — Laporan › `Pajak` (`Rekap PPN` — Bagian Bawah & Integrasi Coretax)
- **Lanjutan Tabel `Per masa pajak`:** Baris `Total` (hijau tebal) dengan semua nilai `Rp 0`.
- **Blok 1 (`Faktur pajak keluaran (0)`):**
  - Header kolom: `Tanggal`, `Nomor`, `Lawan transaksi`, `NPWP`, `DPP`, `PPN`, `Keterangan`.
  - Isi kosong: `Tidak ada faktur pada periode ini.`
- **Blok 2 (`Faktur pajak masukan (0)`):**
  - Header kolom: `Tanggal`, `Nomor`, `Lawan transaksi`, `NPWP`, `DPP`, `PPN`, `Keterangan`.
  - Isi kosong: `Tidak ada faktur pada periode ini.`
- **Catatan Kaki Penting:**
  - `Disusun dari invoice/tagihan per tanggal dokumen (nota kredit/debit mengurangi). DPP hanya dari baris yang dikenai pajak. Unduh Excel untuk dicocokkan dengan faktur di Coretax sebelum lapor SPT Masa PPN.`
- **URL Tampak:** `https://dashboard.infois.ai/app/qrstudio/laporan-pajak/ppn`

---

## Screenshot 40 — Laporan › `Buku Besar` (`Neraca Saldo`)

### Header & 2 Sub-Tab Buku Besar
- **Kategori:** `Buku Besar`
- **Judul Halaman:** `Neraca Saldo`
- **Tombol Kanan Atas:** `Unduh`
- **2 Sub-Tab:**
  1. `Neraca Saldo` (aktif dengan garis bawah hijau)
  2. `Buku Besar`

### Filter & Tabel Neraca Saldo
- **Field Tanggal:** `Per tanggal*` → `21 Nov 2026`
- **Kolom Tabel:** `Kode`, `Akun`, `Tipe`, `Debit`, `Kredit`.
- **Baris Kosong:** `Belum ada jurnal yang diposting.`
- **Baris Total (Hijau Tebal):** `Total (seimbang ✓)` | `Debit: Rp 0` | `Kredit: Rp 0`.