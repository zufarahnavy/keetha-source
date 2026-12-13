# Keetha Chocolate — Landing Page

Landing page satu halaman untuk Keetha Chocolate (Jember). Biaya operasional **Rp 0**:
GitHub Pages + Google Apps Script + Google Sheets.

---

## 1. Isi folder

```
index.html      → halaman (markup + JavaScript)
styles.css      → font + design system + Tailwind terkompilasi
assets/         → foto produk & butik
assets/fonts/   → font self-hosted (Cormorant Garamond, Cinzel, Plus Jakarta Sans)
Code.gs         → backend form (tempel di Apps Script)
CNAME           → custom domain (hapus kalau belum punya domain)
```

---

## 2. Dua hal yang WAJIB diganti

Buka `index.html`, cari blok **KONFIGURASI** di dekat bagian bawah:

```js
const GAS_URL  = 'URL_GOOGLE_APPS_SCRIPT_DISINI';
const WA_PHONE = '6281234567890';
```

- `WA_PHONE` → nomor WhatsApp, format internasional tanpa `+` (contoh `6281234567890`).
  Satu baris ini otomatis mengganti **semua** link WhatsApp di halaman.
- `GAS_URL` → lihat langkah 3.

> Selama `GAS_URL` belum diisi, form tetap berfungsi: data pengunjung
> langsung diteruskan ke WhatsApp. Jadi halaman ini bisa dipakai hari ini juga.

---

## 3. Form → Google Sheets

1. Buat Google Sheet baru.
2. **Extensions → Apps Script**, hapus isinya, tempel seluruh isi `Code.gs`.
3. **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Salin URL yang berakhiran `/exec`, tempel ke `GAS_URL`.
5. Tes: buka URL `/exec` di browser — harus muncul `{"status":"ok", ...}`.

Mau notifikasi email tiap lead masuk? Isi `NOTIFY_EMAIL` di `Code.gs`.

---

## 4. Deploy ke GitHub Pages

1. Buat repository baru, upload seluruh isi folder ini ke root.
2. **Settings → Pages → Deploy from a branch** → `main` / `root`.
3. Situs aktif di `https://<username>.github.io/<repo>/`.

### Custom domain

- Edit `CNAME`, isi dengan domain kamu (contoh: `www.keethachocolate.com`).
- Di panel DNS penyedia domain, arahkan record `CNAME` `www` ke `<username>.github.io`.
- Belum punya domain? **Hapus file `CNAME`.**

### Blog (Blogger)

Ganti `https://keethachocolate.blogspot.com` di navbar dan footer dengan URL blog kamu.
Kalau pakai domain yang sama, arahkan Blogger ke `blog.keethachocolate.com`.

---

## 5. Daftar yang perlu diverifikasi sebelum live

Semua ditandai komentar `<!-- GANTI: ... -->` di dalam `index.html`.

### Sudah memakai data asli — tidak perlu diubah

| Bagian | Sumber |
|---|---|
| Harga 4 varian (95 / 130 / 125 / 125 rb) | price list resmi Keetha |
| "25 potong · Reguler Size" | foto price list (tray 5×5) |
| Foto produk Dark, Matcha, Hazelnut, Caramel | price list resmi |
| Sertifikat halal ID35110085053771126 | sertifikat BPJPH 23 Nov 2026 |
| Pelaku usaha KITA TERBAIK ABADI | sertifikat BPJPH |
| Alamat Perumahan Gunung Batu E11, Sumbersari, Jember 68121 | sertifikat BPJPH |
| "Brand cokelat premium pertama di Jember", kutipan "Lo mah enak.", promo 12.12 | Instagram @keethachocolate.id |

### Masih placeholder — wajib diganti

| Bagian | Isi sekarang |
|---|---|
| Nomor WhatsApp | `+62 812-3456-7890` |
| Email | `halo@keethachocolate.com` |
| Jam buka | `10.00 – 21.00 WIB` |
| Link TikTok | `#` |
| URL Blog (Blogger) | `keethachocolate.blogspot.com` |
| Rating & "500+ box" | angka contoh |
| Testimoni (3 orang) | ditulis sebagai contoh |
| FAQ masa simpan & metode pembayaran | jawaban umum |

### Perlu dicek sekali

- **Pin peta.** Iframe peta memakai pencarian `Keetha Chocolate, Perumahan Gunung Batu E11,
  Sumbersari, Jember`. Buka halaman dan pastikan pin-nya benar. Kalau meleset, ganti isi
  `src` pada iframe di bagian Butik dengan URL embed dari Google Maps
  (*Share → Embed a map → Copy HTML*). Tombol "Buka di Google Maps" sudah memakai
  link `share.google` milik kamu.
- **Badge "Paling Populer".** Sengaja tidak dipasang karena saya tidak tahu varian terlaris.
  Kalau mau menambahkan, salin pola badge yang ada di blok Hampers.

## 6. Mengubah tampilan

`styles.css` adalah file hasil build. Kalau hanya mengubah warna atau ukuran,
edit langsung bagian **"Keetha design system"** di dalamnya — aman.

Kalau menambah **class Tailwind baru** di `index.html`, class itu perlu dikompilasi:

```bash
npm install
npm run build        # menulis ulang styles.css
```

File sumbernya: `src/keetha.css` (design system) dan `tailwind.config.js`.

### Tema terang / gelap

Halaman berganti-ganti latar supaya ada ruang napas. Section dengan class
`theme-light` memakai latar krem dan teks gelap; tanpa class itu, section memakai
latar gelap. Warnanya diatur lewat token CSS (`--surface`, `--fg`, `--card-bg`, dst.),
jadi untuk mengubah satu section cukup tambah atau hapus `theme-light` pada tag
`<section>`-nya — isinya ikut menyesuaikan sendiri.

Urutan saat ini: Hero gelap → Masalah terang → Cerita gelap (latar foto) →
Keunggulan terang → Halal gelap → Harga terang → Testimoni gelap (latar foto) →
Butik terang → Form gelap → FAQ terang → CTA gelap → Footer gelap.

### Palet brand

| Nama | Hex | Pakai untuk |
|---|---|---|
| Ink | `#140407` | latar utama |
| Wine | `#4E0A14` | latar sekunder |
| Ruby | `#8A1526` | aksen, kartu |
| Gold | `#C8A04B` | CTA, garis, aksen |
| Gold light | `#F0DBA4` | teks di atas emas |
| Cream | `#F7F1E6` | teks utama |
| Matcha | `#8FA85C` | aksen varian matcha |

---

## 7. Catatan tentang gambar

Foto butik dan tekstur di `assets/` diambil dari grid Instagram `@keethachocolate.id`, jadi
**resolusinya terbatas** (sekitar 558 px). Untuk hasil terbaik, ganti dengan
file asli dari fotografer — cukup timpa file dengan nama yang sama.

Ukuran yang disarankan:

| File | Ukuran ideal |
|---|---|
| `store.jpg` | 1600 × 1100 |
| `nama-macro.jpg`, `texture.jpg`, `duo-trays.jpg`, `gift.jpg` | 1200 × 960 |
| `packaging.jpg`, `box-hands.jpg`, `signage.jpg` | 1200 × 900 |

Khusus `prod-dark.jpg`, `prod-matcha.jpg`, `prod-hazelnut.jpg`, `prod-caramel.jpg`:
ini dipotong dari file price list resmi, kualitasnya sudah bagus. Kalau punya file
aslinya, ukuran ideal 1200 × 900.

Kotak cokelat 3D di hero **bukan foto** — dibuat dengan CSS 3D transform,
jadi tajam di semua ukuran layar dan bereaksi terhadap gerakan kursor.

---

## 8. Catatan teknis

- Tailwind dikompilasi jadi **± 25 KB CSS**, bukan Play CDN (± 380 KB JS).
  Halaman tampil instan, tanpa flash dan tanpa warning console.
- Font di-host sendiri (± 117 KB, variable font) — tidak ada permintaan ke
  Google Fonts, jadi lebih cepat dan lebih privat.
- Semua animasi otomatis nonaktif untuk pengguna dengan
  `prefers-reduced-motion`.
- Tidak ada build step wajib untuk deploy — cukup upload file apa adanya.
