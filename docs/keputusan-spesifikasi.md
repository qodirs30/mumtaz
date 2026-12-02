# Keputusan implementasi KasirGue

Catatan pendamping spesifikasi, bukan klaim fitur sudah tersedia. Nomor SS merujuk ke lima dokumen di `docs/specs`.

- SS08–10: hitung uang fisik dikurangi saldo laci yang diharapkan. Dengan uang awal Rp100.000, nol nota, dan hitungan Rp150.000, laporkan lebih Rp50.000; omzet tetap Rp0. Penyesuaian jurnal hanya jika kebijakan workspace mengaktifkannya. Pembayaran transfer dan bon bukan kas laci.
- SS20: teks menyebut 10 kolom tetapi merinci 11; pertahankan `Di POS` sebagai kolom ke-11. SS05 memakai nama menu lama; arahkan tautan katalog ke rute inventori yang aktif.
- SS34–35 dan SS38–39: persentase terhadap omzet nol tidak terdefinisi; tampilkan tanda pisah. Bila PPN keluaran sama dengan masukan tampilkan nihil, bukan lebih bayar. Angka positif berarti kurang bayar, negatif berarti lebih bayar untuk rekap sederhana ini.
- SS01, 22, 41 dan 47: tanggal, kontak pribadi, trial dan kuota dalam screenshot adalah contoh, bukan data default tenant. Bedakan gagal memuat dari nilai nol yang benar-benar dihitung.
- SS09 dan arsitektur §3: simpan hasil tutup shift sebelum mencetak. Batal pada dialog cetak tidak membuka shift lagi; cetak ulang tidak boleh membuat transaksi baru. Browser tidak menjamin ukuran roll atau pilihan printer; uji perangkat fisik terpisah dari PDF.
- SS30–31: hanya 10 dari 50 akun terlihat; jangan isi 40 baris tebakan lalu mengklaim itu COA referensi. SS48: jam pengingat stok tidak tercantum; jangan aktifkan jadwal dengan jam asumsi.
- SS50 menandai akhir dokumentasi, bukan halaman aplikasi tambahan. Beberapa screenshot juga merupakan lanjutan halaman sebelumnya.
