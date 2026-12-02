# Rilis POS Mumtaz

Keputusan: satu workspace `mumtaz`, akun individu, owner Abah, admin toko juga dapat berkasir. Kasir khusus hanya bila diperlukan. AI dan ERP lanjutan tidak menjadi syarat buka toko. Dokumen ini checklist, bukan bukti deployment.

## Kondisi kode saat audit
- Root mengarah ke `/app/demo/dashboard`. Belum ada rute login di `src/app`. Supabase client memakai fallback placeholder saat env kosong.
- Katalog membaca `items.select('*')` tanpa pemilihan workspace eksplisit, mengganti kosong/gagal dengan contoh. Tambah barang hanya `setItems`, tombol edit tanpa handler.
- Kasir mengulang query dan mock, mencari nama/SKU, status shift dan nama kasir hardcoded. Bayar dan Simpan tidak punya handler. Database checkout dan komponen print yang ada belum membuktikan alur browser.
- Dashboard sudah dirender di browser; rekap belum terhubung. Pemasok ada implementasi parsial. Laporan, inventori lengkap, dan pengaturan dalam spek belum menjadi rute tersendiri.

## Urutan pengerjaan dan gerbang rilis
1. Auth undangan, nonaktifkan signup publik, recovery dan logout. Provision Abah serta admin sebagai anggota workspace yang sama. Otorisasi di DB, bukan dari slug atau nama. Uji tanpa login, owner, admin, kasir terbatas dan pengguna nonanggota.
2. Admin membuat/mengubah barang: SKU unik per toko, barcode opsional, nama, satuan, harga modal/jual, stok awal via mutasi, status aktif dan foto opsional. Bedakan database kosong dari gagal memuat. Barang bertahan sesudah refresh dan terlihat pada sesi kasir terpisah.
3. Kasir buka shift, cari/scan barcode, ubah qty, terima tunai, hitung kembalian, keluarkan nota setelah DB commit. Transfer/QRIS manual bukan konfirmasi bank. Checkout atomik: validasi harga dan stok di server, simpan detail transaksi, mutasi, pembayaran dan jurnal sekaligus. Kunci idempotensi unik per workspace, reuse saat retry. Jual unit terakhir serentak: hanya satu kasir berhasil.
4. Riwayat dan cetak ulang nota, hitung laci, tutup shift, laporan owner di HP. Gagal cetak bukan gagal bayar. Jangan melaporkan sukses saat offline; jika jaringan putus periksa status nota sebelum mengulang.
5. Storage privat terpisah dari Postgres. Kompres foto produk sebelum upload: satu WebP maks. 1000px / 150 KiB. Validasi tipe dan ukuran file pada bucket/server, batasi ke role admin/owner dan path workspace. Simpan hanya path di tabel; hapus file lama setelah referensi baru berhasil disimpan. Produk tanpa foto tetap dapat dijual. Backup database dan objek di luar proyek, uji restore.

## Vercel + Hostinger
- Gunakan akun infrastruktur milik toko; hak owner aplikasi bukan akses ke dashboard Supabase. Hosting Vercel untuk penggunaan komersial memerlukan Pro atau Enterprise. Domain saja cukup di Hostinger.
- Siapkan DB staging. Uji migrasi fresh dan seed workspace, role, akun ledger serta gudang menggunakan data sintetis, bukan penjualan sungguhan. Jangan menganggap SQL di src/lib/supabase/sql otomatis dijalankan Vercel. Patch dependency Next/React ke rilis yang masih didukung dan uji ulang.
- Import repo privat di Vercel, preset Next.js, root folder yang memuat package.json, `npm ci` lalu `npm run build`. Pisahkan env Preview dan Production; jangan izinkan branch preview menulis ke DB toko. Kode saat ini membaca `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`; gunakan public key proyek, jangan service role. Tolak config kosong saat produksi. Redeploy setelah perubahan env build-time.
- Tambahkan subdomain `kasir.<domain>` di Vercel Settings > Domains. Di pengelola DNS aktif (hPanel bila DNS di Hostinger), pasang target CNAME persis dari Vercel serta TXT verifikasi bila diminta. Jangan ubah nameserver, MX, atau DNS situs utama tanpa alasan. Tunggu verified/HTTPS. Di Supabase Auth set Site URL domain produksi dan allowlist callback login/recovery yang tepat; pisahkan redirect staging.
- Persetujuan go-live: admin input produk dan jual, stok serta kas berubah sekali, owner lihat angka dari HP, backup dapat dipulihkan. Rilis pertama lakukan berdampingan dengan pencatatan lama. Jika ada selisih hentikan input baru, simpan bukti nota, rollback app bila schema kompatibel; jangan reset DB toko.

Referensi: https://supabase.com/pricing ; https://vercel.com/docs/limits/fair-use-guidelines ; https://vercel.com/docs/domains/working-with-domains/add-a-domain
