# Spesifikasi Detail Sistem Kasir & ERP Berbasis AI (Infois.ai) — Bagian 3 (Screenshot 21–30)

Dokumen ini memuat spesifikasi detail per kata, tab, metrik, kolom, dan fitur pada **Screenshot 21 sampai Screenshot 30** (modul **Persediaan / Stok Barang**, **Keuangan** [*Biaya*, *Piutang*, *Hutang*, *Kas & Bank*, *Aset Tetap*, *Anggaran*], serta awal **Akuntansi** [*Jurnal Umum* dan *Bagan Akun / COA*]).

---

## Screenshot 21 — Inventori › `Persediaan` (`Stok Barang`)

### Header & Tombol Aksi
- **Judul Halaman:** `Stok Barang`
- **Tombol Kanan Atas (2 tombol):**
  1. `Export Excel`
  2. `Stok opname` (dengan ikon checklist/dokumen)

### 7 Sub-Tab Navigasi Persediaan
1. `Stok Barang` (aktif dengan garis bawah hijau)
2. `Kartu Stok`
3. `Stok Opname`
4. `Produksi`
5. `Transfer Stok`
6. `Gudang`
7. `Pengaturan Stok`

### Grid 4 Kartu Ringkasan Stok
1. `Nilai persediaan` → `Rp 0` → Subteks hijau: `Dinilai dengan HPP rata-rata` (+ ikon timbangan).
2. `Barang dikelola` → `0` → Subteks biru/link: `Barang dengan stok aktif` (+ ikon kubus).
3. `Stok menipis` → `0` → Subteks kuning: `Di bawah/sama dengan stok minimum` (+ ikon peringatan segitiga `!`).
4. `Stok habis` → `0` → Subteks merah/pink: `Tidak bisa dijual sampai ada stok` (+ ikon larangan/dilarang).

### Tabel Stok & Empty State
- **Toolbar:** Input `Cari` + ikon filter dengan badge `0`.
- **Kolom Tabel:** `No.`, `Barang` (`⌄`), `Stok` (`⌄`), `HPP rata-rata` (`⌄`), `Nilai persediaan` (`⌄`), `Harga jual`.
- **Empty State:**
  - Ikon kotak dalam lingkaran hijau.
  - Judul tebal: `Belum ada barang yang dikelola stoknya`
  - Deskripsi 2 baris: `Aktifkan "Kelola stok" pada barang di menu Inventori › Katalog Barang & Jasa, lalu catat stok awal lewat stok opname atau tagihan pemasok.`

---

## Screenshot 22 — Keuangan › `Biaya` (`Biaya > Daftar` — Bagian Atas)

### Breadcrumb, Header & Tombol Aksi
- **Breadcrumb:** `Biaya > Daftar`
- **Judul Halaman:** `Biaya`
- **Deskripsi:** `Semua pengeluaran usaha di satu tempat: yang langsung dibayar dari kas/bank dan yang dibayar nanti (tagihan pemasok).`
- **Tombol Kanan Atas (3 tombol):**
  1. `+ Catat biaya`
  2. `Export Excel`
  3. `⋮ Lainnya`

### Grid 3 Kartu Ringkasan Biaya
1. `Total biaya · Hari ini (21 Nov 2026)` → `Rp 0` → Subteks hijau: `Belum ada biaya di kemarin untuk dibandingkan` (+ ikon).
2. `Biaya belum dibayar` → `Rp 0` → Subteks hijau: `Tidak ada biaya yang menunggu dibayar` (+ ikon centang).
3. `Catatan biaya` → `0` → Subteks hijau: `Semua sudah masuk pembukuan` (+ ikon centang).

### 2 Kartu Analitik di Bawahnya
- **Kiri (`Jenis biaya terbesar · Hari ini (21 Nov 2026)`):** Deskripsi: `Belum ada biaya tercatat pada periode ini. Ganti periode lewat filter tabel di bawah.`
- **Kanan (`Biaya per bulan · Jun 2026 – Nov 2026`):** Deskripsi: `Total tiap bulan kalender, 6 bulan sampai bulan terakhir periode yang dipilih. Tidak termasuk draf & yang dibatalkan.` Sumbu Y mulai `Rp 1`, `Rp 0,9`, `Rp 0,8`, `Rp 0,7`, `Rp 0,6`, `Rp 0,5`, `Rp 0,4`, `Rp 0,3`.

---

## Screenshot 23 — Keuangan › `Biaya` (Bagian Bawah: Grafik Bulanan & Tabel Daftar)
- **Lanjutan Grafik `Biaya per bulan`:** Label sumbu X `Jun 2026`, `Jul 2026`, `Agt 2026`, `Sep 2026`, `Okt 2026`, `Nov 2026` dengan legenda `Biaya`.
- **Tabel Daftar Biaya:**
  - Toolbar: Input `Cari` + ikon filter dengan badge `1`.
  - Chip filter aktif: `Filter aktif` | `Periode: Hari ini (21 Nov 2026) ×` + tombol reset `×` di kanan.
  - Kolom Tabel: `No.`, `Tanggal` (`⌄`), `No.`, `Jenis biaya`, `Keterangan`, `Penerima / pemasok`, `Jumlah` (`⌄`), `Status`, `Dibayar dari`, `Bukti`.
  - Empty State:
    - Ikon kotak/biaya dalam lingkaran hijau.
    - Judul tebal: `Belum ada biaya di periode ini`
    - Deskripsi 2 baris: `Catat biaya seperti listrik, internet, sewa, gaji, atau bensin. Ubah filter periode untuk melihat bulan lain.`

---

## Screenshot 24 — Keuangan › `Piutang` (`Piutang > Daftar`)

### Breadcrumb, Header & Tombol Aksi
- **Breadcrumb:** `Piutang > Daftar`
- **Judul Halaman:** `Piutang`
- **Deskripsi:** `Semua uang yang masih harus diterima: penjualan yang belum dibayar pelanggan dan uang yang dipinjamkan/kasbon.`
- **Tombol Kanan Atas (4 tombol):**
  1. `+ Catat piutang`
  2. `Atur akun` (ikon slider/pengaturan)
  3. `Export Excel`
  4. `Semua invoice` (ikon dokumen)

### Grid 3 Kartu Ringkasan Piutang
1. `Sisa piutang belum lunas` → `Rp 0` → Subteks hijau: `Tidak ada yang belum lunas ✓`
2. `Sudah jatuh tempo` → `Rp 0` → Subteks hijau: `Tidak ada yang terlambat ✓`
3. `Lunas bulan ini` → `Rp 0` → Subteks hijau: `Belum ada yang lunas bulan November ✓`

### Tabel & Empty State
- **Toolbar:** Input `Cari` + ikon filter dengan badge `0`.
- **Kolom Tabel:** `No.`, `Tanggal` (`⌄`), `No.`, `Pihak`, `Jatuh tempo` (`⌄`), `Total` (`⌄`), `Sisa`, `Status`.
- **Empty State:** Ikon panah turun ke kotak dalam lingkaran hijau + teks tebal `Belum ada catatan`.

---

## Screenshot 25 — Keuangan › `Hutang` (`Hutang > Daftar`)

### Breadcrumb, Header & Tombol Aksi
- **Breadcrumb:** `Hutang > Daftar`
- **Judul Halaman:** `Hutang`
- **Deskripsi:** `Semua uang yang masih harus dibayar: pembelian/biaya yang belum dibayar dan pinjaman yang diterima (bank, keluarga, teman).`
- **Tombol Kanan Atas (4 tombol):**
  1. `+ Catat hutang`
  2. `Atur akun`
  3. `Export Excel`
  4. `Semua tagihan pemasok`

### Grid 3 Kartu Ringkasan Hutang
1. `Sisa hutang belum lunas` → `Rp 0` → Subteks hijau: `Tidak ada yang belum lunas ✓`
2. `Sudah jatuh tempo` → `Rp 0` → Subteks hijau: `Tidak ada yang terlambat ✓`
3. `Lunas bulan ini` → `Rp 0` → Subteks hijau: `Belum ada yang lunas bulan November ✓`

### Tabel & Empty State
- **Toolbar:** Input `Cari` + ikon filter dengan badge `0`.
- **Kolom Tabel:** `No.`, `Tanggal` (`⌄`), `No.`, `Pihak`, `Jatuh tempo` (`⌄`), `Total` (`⌄`), `Sisa`, `Status`.
- **Empty State:** Ikon panah naik ke kotak dalam lingkaran hijau + teks tebal `Belum ada catatan`.

---

## Screenshot 26 — Keuangan › `Kas & Bank` (`Transaksi Kas & Bank`)

### Header & Tombol Aksi
- **Kategori:** `Kas & Bank`
- **Judul Halaman:** `Transaksi Kas & Bank`
- **Deskripsi:** `Uang masuk, uang keluar, dan pindah uang antar rekening. Pembayaran invoice & tagihan dicatat di dokumennya.`
- **Tombol Kanan Atas (3 tombol):**
  1. `Uang Masuk`
  2. `Uang Keluar`
  3. `Pindah Uang`

### 5 Sub-Tab Kas & Bank
1. `Transaksi Kas & Bank` (aktif dengan garis bawah hijau)
2. `Rekening & Saldo`
3. `Mutasi Rekening`
4. `Uang Muka` *(URL preview di kiri bawah terlihat: `/app/qrstudio/kas-bank/uang-muka`)*
5. `Rekonsiliasi Bank`

### Grid 3 Kartu Saldo Rekening
1. `Total saldo kas & bank` → `Rp 0` → Subteks hijau: `2 rekening aktif · per hari ini`
2. Badge `Kas` + `Kas` → `Rp 0` → Link hijau: `Lihat mutasi →`
3. Badge `Bank` + `Bank` → `Rp 0` → Link hijau: `Lihat mutasi →`

### Filter Tab & Kolom Tabel Transaksi
- **Filter Tab:** `Semua` (aktif hijau), `Uang keluar`, `Uang masuk`, `Pindah uang`, `Draf / menunggu`.
- **Toolbar:** Input `Cari` + ikon filter dengan badge `0`.
- **Kolom Tabel:** `No.`, `Transaksi`, `Tanggal` (`⌄`), `Rekening`, `Jumlah`.

---

## Screenshot 27 — Keuangan › `Aset Tetap` (`Aset Tetap > Daftar`)

### Breadcrumb, Header & Tombol Aksi
- **Breadcrumb:** `Aset Tetap > Daftar`
- **Judul Halaman:** `Aset Tetap`
- **Tombol Kanan Atas (2 tombol):**
  1. `Posting penyusutan` (dengan ikon grafik/penyusutan)
  2. `Tambah aset`

### 5 Filter Tab Status Aset
- `Aktif` (aktif hijau)
- `Habis disusutkan`
- `Dilepas`
- `Dibatalkan`
- `Semua`

### Tabel & Empty State
- **Toolbar:** Input `Cari`.
- **Kolom Tabel:** `No.`, `Aset`, `Perolehan` (`⌄`), `Harga perolehan`, `Akumulasi`, `Nilai buku`, `Status`.
- **Empty State:**
  - Ikon gedung/aset dalam lingkaran hijau.
  - Judul tebal: `Belum ada aset tetap`
  - Deskripsi 2 baris: `Daftarkan laptop, kendaraan, mesin, bangunan, tanah, dan aset lain supaya pembeliannya tercatat dan penyusutannya dijurnal otomatis tiap bulan.`

---

## Screenshot 28 — Keuangan › `Anggaran` (`Anggaran > Daftar`)

### Breadcrumb, Header & Tombol Aksi
- **Breadcrumb:** `Anggaran > Daftar`
- **Judul Halaman:** `Anggaran`
- **Tombol Kanan Atas:** `Anggaran baru`

### Tabel & Empty State
- **Toolbar:** Input `Cari`.
- **Kolom Tabel:** `No.`, `Nama`, `Tahun` (`⌄`), `Anggaran pendapatan`, `Anggaran beban`, `Target laba`.
- **Empty State:**
  - Ikon kalkulator/anggaran dalam lingkaran hijau.
  - Judul tebal: `Belum ada anggaran`
  - Deskripsi 2 baris: `Susun target pendapatan & batas biaya per bulan, lalu pantau realisasinya di Laporan › Anggaran vs Realisasi.`

---

## Screenshot 29 — Akuntansi › `Jurnal Umum` (`Jurnal > Jurnal Umum > Daftar`)

### Breadcrumb & Header
- **Breadcrumb:** `Jurnal > Jurnal Umum > Daftar`
- **Judul Halaman:** `Jurnal Umum`
- **Tombol Kanan Atas (2 tombol):**
  1. `Export Excel`
  2. `Jurnal manual`

### Sub-Tab Jurnal
- `Jurnal Umum` (aktif dengan garis bawah hijau)
- `Tutup Buku` (dengan ikon gembok)

### Grid 3 Kartu Ringkasan Jurnal
1. `Nilai jurnal diposting` → `Rp 0` → Subteks hijau: `0 jurnal` (+ ikon buku).
2. `Draft belum diposting` → `0` → Subteks hijau: `Semua jurnal sudah diposting ✓`
3. `Jurnal dibalik` → `0` → Subteks: `Koreksi lewat jurnal pembalik ↩`

### Tabel & Empty State
- **Toolbar:** Input `Cari` + ikon filter dengan badge `0`.
- **Kolom Tabel:** `No.`, `Nomor`, `Keterangan`, `Sumber`, `Total`, `Status`.
- **Empty State:** Ikon `X` dalam lingkaran hijau + teks tebal `Tidak ada data yang ditemukan`.

---

## Screenshot 30 — Akuntansi › `Bagan Akun (COA)` (`Bagan Akun > Bagan Akun (COA) > Daftar`)

### Breadcrumb, Header & Tombol Aksi
- **Breadcrumb:** `Bagan Akun > Bagan Akun (COA) > Daftar`
- **Judul Halaman:** `Bagan Akun (COA)`
- **Tombol Kanan Atas (2 tombol):**
  1. `Impor`
  2. `Buat akun`

### Sub-Tab COA
- `Daftar Akun` (aktif dengan garis bawah hijau)
- `Saldo Awal` (dengan ikon bendera)

### Kolom Tabel & Data Baris 1–4 yang Tampak
- **Toolbar:** Input `Cari` + ikon filter dengan badge `0`.
- **Kolom Tabel:** `No.`, `Kode` (`⌄`), `Nama akun`, `Tipe`, `Kas/Bank`, `Aktif`, serta kolom aksi titik tiga (`⋮`) di kanan.
- **Baris Akun Terlihat:**
  1. `1` | `1-1100` | `Kas` — Subteks: `Aset Lancar · akun sistem` | Tipe: `Aset` | Kas/Bank: `✓` | Aktif: `✓`
  2. `2` | `1-1200` | `Bank` — Subteks: `Aset Lancar · akun sistem` | Tipe: `Aset` | Kas/Bank: `✓` | Aktif: `✓`
  3. `3` | `1-1300` | `Piutang Usaha` — Subteks: `Aset Lancar · akun sistem · hanya lewat modul` | Tipe: `Aset` | Kas/Bank: `✗` | Aktif: `✓`
  4. `4` | `1-1350` | `Piutang Karyawan` — Subteks: `Aset Lancar` | Tipe: `Aset` | Kas/Bank: `✗` | Aktif: `✓`
- Di bagian bawah layar mulai terlihat baris ke-5 (`Piutang Lain-lain`), dan pada URL preview terlihat route edit akun `/app/qrstudio/akun/1808/edit`.