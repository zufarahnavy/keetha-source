/* ============================================================
   KEETHA CHOCOLATE — SATU-SATUNYA BERKAS YANG PERLU KAMU UBAH
   ============================================================ */
window.KEETHA = {
  // Nomor WhatsApp penerima pesanan, format 62 tanpa tanda +
  WA: '6285111555617',

  // URL web app Google Apps Script yang berakhiran /exec.
  // Kosong = mode contoh: akun, portal admin, dan Memories memakai data contoh di browser.
  GAS_URL: 'https://script.google.com/macros/s/AKfycbxDxiaQYBI3JSKHSKvNJy3_PCex8cwlPqtyfBMINeluwqeNWlNcbtK9mnwi0yoqzG9L/exec',

  // Alamat website final, contoh 'https://www.keethachocolate.com'
  // Dipakai untuk isi QR di kartu. Kosong = memakai alamat yang sedang dibuka.
  SITE_URL: '',

  // Biaya satu kartu Memories (satu ucapan). Setelah GAS_URL diisi, diatur dari portal admin.
  HARGA_KARTU: 10000,

  // Batas ukuran video Memories (MB). Sebaiknya tidak lebih dari 20.
  VIDEO_MAKS_MB: 20,

  // Harga awal. Setelah GAS_URL diisi, harga, diskon, dan cara bayar terbaru diambil dari Setelan di portal admin.
  PRODUK: {
    dark:     { nama: 'Dark Chocolate',     harga: 95000,  foto: 'img/dark-420.webp' },
    matcha:   { nama: 'Matcha Chocolate',   harga: 130000, foto: 'img/matcha-420.webp' },
    hazelnut: { nama: 'Hazelnut Chocolate', harga: 125000, foto: 'img/hazelnut-420.webp' },
    caramel:  { nama: 'Caramel Chocolate',  harga: 125000, foto: 'img/caramel-420.webp' }
  }
};
