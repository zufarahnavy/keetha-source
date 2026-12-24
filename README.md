# Website Keetha Chocolate

Situs statis dua bahasa untuk GitHub Pages, dengan akun pembeli, portal admin, dan ucapan Memories. Backend memakai Google Apps Script dan Google Sheets.

| Halaman | Untuk siapa |
|---|---|
| `index.html`, `memories.html`, `jurnal-*.html`, `privasi.html` (versi Inggris di `en/`) | Pengunjung |
| `bayar.html` | Pembeli: QRIS dengan nominal terisi, atau tunai di outlet. Terbuka otomatis setelah pesanan dibuat |
| `akun.html` | Pembeli: tulis ucapan, riwayat pembelian, poin |
| `kenangan.html` | Penerima: halaman yang dibuka QR |
| `admin.html` | Tim Keetha |
| `kartu.html` | Tim Keetha: cetak kartu QR |

## Mencoba tanpa backend (mode contoh)
Selama `GAS_URL` kosong, semua halaman memakai data contoh di browser masing-masing.

| Peran | Masuk dengan |
|---|---|
| Admin | kata sandi `keetha-contoh` |
| Pembeli | nomor `0812-0000-0001`, PIN `123456` |
| Penerima | nomor `0812-0000-0002` |

**Jangan umumkan website ke publik sebelum `GAS_URL` diisi**, karena pesanan di mode contoh tidak sampai ke Keetha dan pengunjung melihat akun contoh.

## 1. Pasang di GitHub Pages
Unggah semua isi folder ke root repository, lalu Settings > Pages > Deploy from a branch > `main` / root.

## 2. Pasang domain dan SEO
Domain boleh diputuskan belakangan. Setelah backend terpasang, semuanya diatur dari **Portal admin > Setelan > SEO dan domain**.

1. Arahkan DNS. `www`: CNAME ke `<akun>.github.io`. Tanpa www: empat A record `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`.
2. Isi domain, judul, dan deskripsi, lalu pilih salah satu:
   - **Simpan dan terapkan ke website**: portal menulis langsung ke repo GitHub dalam satu commit. Butuh nama repo dan fine-grained token dengan izin *Contents: Read and write* untuk repo itu saja.
   - **Unduh berkas siap unggah (.zip)**: unggah isinya ke repo, timpa berkas lama.
3. Nyalakan **Pasang domain di GitHub Pages** (berkas `CNAME`) hanya setelah DNS diarahkan.
4. Daftarkan domain di Google Search Console, tempel kode verifikasinya, terapkan lagi, lalu kirim `sitemap.xml`.

Penerapan ini mengganti domain di semua halaman, `sitemap.xml`, `robots.txt`, dan `SITE_URL` di `js/config.js`. Google tetap menentukan sendiri kapan dan di urutan berapa halaman muncul.

**Domain harus final sebelum kartu dicetak**, karena alamatnya tertanam di QR.

## 3. Pasang backend
1. Buat Google Sheets baru di akun Google milik Keetha.
2. Ekstensi > Apps Script. Buat dua berkas, `Kode.gs` dan `Logika.gs`, tempel isinya dari folder `backend/`.
3. Pilih fungsi `siapkan`, klik Jalankan, beri izin. **Kata sandi admin muncul sekali di Log eksekusi, catat.**
4. Terapkan > Deployment baru > Aplikasi web. Jalankan sebagai: Saya. Akses: Siapa saja.
5. Salin URL `/exec` ke `GAS_URL` di `js/config.js`.
6. Isi Setelan (bagian 4 di bawah).
7. Uji satu putaran: pesan, bayar, tandai lunas, masuk akun, tulis ucapan dengan foto dan video, buka dari HP lain.

**Memperbarui dari versi sebelumnya:** tempel ulang kedua berkas, jalankan `siapkan` sekali lagi (kolom dan tab baru ditambahkan, data lama tetap), lalu Kelola deployment > Edit > Versi baru.

Lupa sandi admin? Jalankan fungsi `gantiSandiAdmin` di editor.
Habis mengedit Sheets langsung? Jalankan `bersihkanCache` supaya perubahannya langsung terbaca.

## 4. Setelan pertama kali
| Bagian | Yang diisi |
|---|---|
| Harga dan diskon | Harga cokelat, biaya kartu Memories (awal Rp 10.000 per ucapan), diskon khusus website (awal mati) |
| Pembayaran | QRIS dan tunai, sumber QRIS, batas waktu bayar, info outlet |
| Notifikasi | Token Fonnte, nomor WA admin, email admin, kejadian yang dikirim |
| Poin dan hadiah | Periode, pembagian poin, poin ganda, cara klaim, masa hangus, hadiah, stok, voucher |
| Memories | Masa berlaku dan masa tenggang |
| SEO dan domain | Lihat bagian 2 |

**QRIS, dua pilihan**
- **QRIS toko**: unggah gambar QRIS milik Keetha. Sistem menyisipkan nominal ke tiap pesanan. Uang masuk ke merchant yang sama, tapi lunasnya dicocokkan manual. Sebelum dipakai pembeli, coba QR Rp 1.000 dari dua aplikasi berbeda, karena belum tentu semua aplikasi dan penyedia menerimanya.
- **Midtrans**: lunas otomatis. Butuh akun merchant aktif. Uji dulu dengan kunci sandbox dan "Mode produksi" mati.

**Notifikasi.** Lonceng di portal mencatat semuanya. WhatsApp dikirim lewat Fonnte dan email lewat akun Google pemasang. Pengiriman dicoba tiga kali, hasilnya terlihat di Riwayat kirim. Akun Gmail biasa dibatasi 100 penerima email per hari.

Semua kunci (Fonnte, Midtrans, GitHub) disimpan di Script Properties dan hanya tampil tersamar.

## 5. Kerja harian tim
1. Pesanan dari website muncul di tab **Pesanan** bersama bunyi, lonceng, WhatsApp, dan email. Pesanan dari outlet dicatat lewat **Catat pesanan**.
2. Status **Perlu dicek** berarti pembeli mengaku sudah membayar. Cocokkan dengan mutasi, lalu klik **Tandai lunas**. Sistem membuat akun (bila pembeli baru), memberi poin, dan membuka jatah kartu.
3. Pembeli dari website bisa membuat PIN sendiri di halaman pembayarannya. Untuk pesanan yang dicatat manual, klik **Kirim lewat WhatsApp** untuk mengirim nomor, PIN, dan tautan masuk.
4. Masukkan kartu QR ke kotak. Kartunya sama untuk semua pesanan, jadi bisa dicetak banyak sekaligus dari `kartu.html`. Nyalakan "Grafis latar belakang" saat mencetak.
5. Tab **Kontak** berisi database nomor pengirim dan penerima, bisa disaring dan diunduh sebagai CSV. Kirim promo hanya ke nomor bertanda **Setuju promo**.

## 6. Mengubah teks
- Halaman biasa: ubah berkas Indonesia **dan** pasangannya di `en/`.
- Akun, pembayaran, penerima, keranjang: di folder `js/`, ditulis `t('Indonesia', 'English')`.
- Template ucapan: isi di `js/ucapan.js`, warna di `ucapan.css`, daftar nama di `Logika.gs`.
- `js/logika.js` adalah salinan `backend/Logika.gs` untuk mode contoh. Ubah keduanya bersamaan.

## 7. Batas yang perlu diketahui
- Ucapan dibuka hanya dengan nomor WhatsApp penerima. Siapa pun yang tahu nomornya bisa membukanya.
- Nomor WhatsApp tidak diverifikasi dengan OTP.
- Bukti pembayaran dihapus otomatis setelah 90 hari.
- Pesanan yang lewat batas bayar dibatalkan otomatis oleh pemicu lima menitan.
- Video disimpan di Google Drive dan bisa dibuka lewat tautannya. Maksimal 20 MB per video. Kuota Drive gratis 15 GB.
