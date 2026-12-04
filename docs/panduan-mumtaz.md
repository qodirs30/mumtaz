# Panduan operasional Mumtaz

Status dokumen: catatan langkah manual yang belum dijalankan otomatis oleh aplikasi.

## 1. SQL yang wajib dijalankan di Supabase

Buka Supabase, project `mumtaz`, menu SQL Editor, lalu jalankan berurutan:

1. `docs/migrasi-mumtaz-all.sql` (migrasi 01 sampai 08), sekali saja.
2. `src/lib/supabase/sql/09_auth_rls_fix.sql`, sekali saja.
3. `src/lib/supabase/sql/10_coa_seed.sql` (akun kas, persediaan, pendapatan, HPP).
4. `src/lib/supabase/sql/11_pos_shift_and_flags.sql` (status barang dan shift kasir).

Semua skrip idempotent, jadi aman dijalankan ulang kecuali `docs/migrasi-mumtaz-all.sql`
yang berisi `create table` biasa.

## 2. Akun dan peran

Buat user di Authentication, lalu daftarkan perannya:

```sql
insert into public.workspace_members (workspace_id, user_id, role)
select id, '<uid-user>', 'owner' from public.workspaces where slug = 'mumtaz'
on conflict (workspace_id, user_id) do update set role = excluded.role;
```

Peran yang dikenal: `owner`, `admin`, `cashier`, `staff`.

- `owner` dan `admin` dapat mengubah katalog, pemasok, dan profil toko.
- `owner` satu-satunya yang boleh mengganti QRIS.
- `cashier` dapat membuka shift dan menerima pembayaran.
- `staff` hanya melihat.

## 3. Urutan pemakaian toko

1. Login sebagai owner.
2. Profil: isi nama toko, alamat, lebar kertas, unggah logo dan QRIS statis.
3. Katalog: buat barang, isi harga jual, HPP, stok awal, dan kategori.
4. Kasir: isi kas awal lalu buka shift.
5. Jual barang, pilih Tunai atau QRIS, lalu cetak struk.
6. Tutup shift, masukkan uang fisik, periksa selisih.
7. Laporan: pilih rentang tanggal untuk melihat omzet, HPP, dan laba kotor.

## 4. Deploy

1. Vercel, import repo `qodirs30/mumtaz`.
2. Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://gljplknjpztykowlfmrc.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = publishable key dari Supabase.
3. Jangan pernah memakai secret key atau service role key di variabel `NEXT_PUBLIC_*`.
4. Domain dari Hostinger: tambahkan domain di Vercel, lalu arahkan DNS sesuai
   instruksi Vercel (A record ke IP Vercel atau CNAME ke `cname.vercel-dns.com`).

## 5. Batasan yang masih ada

- Laporan hanya membaca jurnal penjualan kasir, belum pembelian dan beban.
- Cetak struk memakai dialog print browser, belum langsung ke printer thermal.
- Belum ada impor atau ekspor katalog.
