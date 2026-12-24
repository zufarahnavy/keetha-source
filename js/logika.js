/* =====================================================================
 * KEETHA CHOCOLATE: aturan bisnis (Logika.gs)
 * Murni: tidak menyentuh Sheets/Drive langsung, hanya lewat KL.env.
 * Berkas yang sama dipakai mode contoh di browser (js/logika.js).
 * ===================================================================== */
var KL = { A: {}, env: null };

(function () {
  var PRODUK = ['dark', 'matcha', 'hazelnut', 'caramel'];
  var TEMPLATE = ['klasik', 'ulang-tahun', 'cinta', 'terima-kasih', 'hari-raya', 'selamat'];
  KL.SETELAN_AWAL = {
    harga: { dark: 95000, matcha: 130000, hazelnut: 125000, caramel: 125000 },
    hargaKartu: 10000,        // biaya satu kartu Memories = satu ucapan. 0 = gratis
    diskonWeb: { aktif: false, jenis: 'persen', nilai: 5, minBelanja: 0, maks: 0, mulai: '', akhir: '', kartu: false },
    bayar: { qris: true, tunai: true, qrisMode: 'toko', qrisIsi: '', qrisNama: '', produksi: false, batasJam: 24, infoTunai: '', infoTunaiEn: '' },
    notif: { email: true, surel: [], wa: true, nomor: [], pembeli: true, acara: { pesanan: true, bayar: true, tukar: true, ucapan: false } },
    masaBerlaku: 30,          // hari ucapan bisa dibuka, dihitung dari tanggal mulai
    masaTenggang: 7,          // hari setelah berakhir sebelum foto & video dihapus
    poinPerpanjang: 10, hariPerpanjang: 30,
    poin: { aktif: true, rupiahPerPoin: 10000, minBelanja: 0, hitungKartu: true, maksPerPesanan: 0, bonusDaftar: 0, cara: 'otomatis', batasKlaim: 30, hangusBulan: 0, mulai: '', akhir: '', kali: 1, kaliMulai: '', kaliAkhir: '', maksTukarBulan: 0 },
    hadiah: [
      { id: 'kartu', nama: 'Kartu Memories gratis', namaEn: 'Free Memories card', poin: 10, jenis: 'kartu', nilai: 0, stok: '', berlaku: 0, aktif: true, cara: '', caraEn: '' },
      { id: 'potongan', nama: 'Potongan Rp 10.000', namaEn: 'Rp 10.000 off', poin: 15, jenis: 'potongan', nilai: 10000, stok: '', berlaku: 60, aktif: true, cara: '', caraEn: '' },
      { id: 'dark', nama: '1 kotak Dark Chocolate', namaEn: '1 box of Dark Chocolate', poin: 120, jenis: 'barang', nilai: 0, stok: '', berlaku: 60, aktif: true, cara: 'Tunjukkan kode ini di outlet Jember.', caraEn: 'Show this code at the Jember outlet.' }
    ],
    seo: { domain: '', indeks: true, google: '', bing: '', ga4: '', halaman: {}, repo: '', cabang: 'main', cname: false, terbit: '' }
  };

  /* ---------- alat bantu ---------- */
  function galat(code, message, fields) { var e = new Error(message); e.code = code; e.fields = fields || null; return e; }
  KL.galat = galat;
  function teks(v, maks) { return String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, maks); }
  function angka(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function bulat(v, min, maks) { return Math.max(min, Math.min(maks, Math.round(angka(v)))); }
  /** 0812…, +62 812…, 62812… menjadi 62812… */
  function wa(v) {
    var s = String(v == null ? '' : v).replace(/\D/g, '');
    if (s.indexOf('0') === 0) s = '62' + s.slice(1); else if (s.indexOf('8') === 0) s = '62' + s;
    return /^[1-9]\d{8,14}$/.test(s) ? s : '';
  }
  KL.wa = wa;
  function json(v, bawaan) { if (v && typeof v === 'object') return v; try { return JSON.parse(v); } catch (e) { return bawaan; } }
  function hari(ms) { return new Date((ms == null ? KL.env.now() : ms) + 7 * 3600e3).toISOString().slice(0, 10); }      // tanggal WIB
  function tambahHari(tgl, n) { return new Date(Date.parse(tgl + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function selisih(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }   // b - a
  function saat() { return new Date(KL.env.now()).toISOString(); }
  function db() { return KL.env.db; }

  /* isian baru di versi berikutnya tetap punya nilai bawaan walau setelan lama sudah tersimpan */
  function gabung(a, b) { if (!a || typeof a !== 'object' || Array.isArray(a) || !b || typeof b !== 'object') return b; var o = {}; Object.keys(a).forEach(function (k) { o[k] = k in b ? gabung(a[k], b[k]) : a[k]; }); Object.keys(b).forEach(function (k) { if (!(k in o)) o[k] = b[k]; }); return o; }
  function setelan() {
    var s = JSON.parse(JSON.stringify(KL.SETELAN_AWAL));
    db().all('PENGATURAN').forEach(function (r) { if (r.id in s) s[r.id] = gabung(s[r.id], json(r.nilai, s[r.id])); });
    return s;
  }
  function pelanggan(no) { return db().all('PELANGGAN').filter(function (p) { return String(p.wa) === no; })[0] || null; }
  /* setiap poin masuk punya tanggal hangus sendiri; pemakaian mengambil yang paling cepat hangus lebih dulu */
  function rekapPoin(baris, h) {
    var lot = [], utang = 0, tunggu = 0, batas = '';
    baris.slice().sort(function (a, b) { return String(a.waktu).localeCompare(String(b.waktu)); }).forEach(function (x) {
      var n = angka(x.jumlah), st = x.status || 'masuk'; if (st === 'batal') return;
      if (st === 'tunggu') { if (!x.batasKlaim || String(x.batasKlaim) >= h) { tunggu += n; if (x.batasKlaim && (!batas || String(x.batasKlaim) < batas)) batas = String(x.batasKlaim); } return; }
      if (n > 0) { var u = Math.min(utang, n); utang -= u; lot.push({ n: n - u, h: String(x.hangus || '') }); return; }
      var perlu = -n, t = hari(Date.parse(x.waktu)); lot.sort(function (a, b) { return (a.h || '9') < (b.h || '9') ? -1 : 1; });
      lot.forEach(function (l) { if (perlu && (!l.h || l.h >= t)) { var d = Math.min(perlu, l.n); l.n -= d; perlu -= d; } }); utang += perlu;
    });
    var hidup = lot.filter(function (l) { return l.n > 0 && (!l.h || l.h >= h); }), dekat = hidup.filter(function (l) { return l.h; }).sort(function (a, b) { return a.h < b.h ? -1 : 1; })[0];
    return { saldo: hidup.reduce(function (a, l) { return a + l.n; }, 0) - utang, tunggu: tunggu, batasKlaim: batas, hangus: dekat ? { tanggal: dekat.h, jumlah: hidup.filter(function (l) { return l.h === dekat.h; }).reduce(function (a, l) { return a + l.n; }, 0) } : null };
  }
  function poinDari(no) { return rekapPoin(db().all('POIN').filter(function (p) { return String(p.wa) === no; }), hari()); }
  function saldo(no) { return poinDari(no).saldo; }
  function tambahBulan(tgl, n) { var d = new Date(tgl + 'T00:00:00Z'), hr = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); d.setUTCDate(Math.min(hr, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); return d.toISOString().slice(0, 10); }
  function tglHangus() { var b = angka(setelan().poin.hangusBulan); return b ? tambahBulan(hari(), b) : ''; }
  function catatPoin(no, jumlah, jenis, ket, ref, batasKlaim) {
    if (jumlah) db().insert('POIN', [{ id: KL.env.uuid(), wa: no, waktu: saat(), jumlah: jumlah, jenis: jenis, ket: ket, ref: ref || '', status: batasKlaim ? 'tunggu' : 'masuk', hangus: jumlah > 0 && !batasKlaim ? tglHangus() : '', batasKlaim: batasKlaim || '' }]);
  }
  function dalam(h, a, b) { return (!a || h >= a) && (!b || h <= b); }
  function poinBelanja(b, s) {
    var p = s.poin, h = hari(), dasar = angka(b.total) - (p.hitungKartu ? 0 : angka(b.kartu) * angka(s.hargaKartu));
    if (!p.aktif || !dalam(h, p.mulai, p.akhir) || dasar < angka(p.minBelanja)) return 0;
    var n = Math.floor(Math.max(0, dasar) / Math.max(1, angka(p.rupiahPerPoin))); if (angka(p.kali) > 1 && dalam(h, p.kaliMulai, p.kaliAkhir)) n = Math.floor(n * angka(p.kali));
    return angka(p.maksPerPesanan) ? Math.min(n, angka(p.maksPerPesanan)) : n;
  }

  /* ---------- biaya pesanan ---------- */
  function diskonBerlaku(s) { var d = s.diskonWeb; return d.aktif && angka(d.nilai) > 0 && dalam(hari(), d.mulai, d.akhir) ? d : null; }
  function biaya(cokelat, kartu, s, web, voucher) {
    var bk = kartu * angka(s.hargaKartu), d = web && diskonBerlaku(s), dis = 0, dasar = cokelat + (d && d.kartu ? bk : 0);
    if (d && cokelat >= angka(d.minBelanja)) { dis = d.jenis === 'rupiah' ? angka(d.nilai) : Math.round(dasar * Math.min(100, angka(d.nilai)) / 100); if (angka(d.maks)) dis = Math.min(dis, angka(d.maks)); dis = Math.min(dis, dasar); }
    var pot = voucher ? Math.min(angka(voucher.nilai), cokelat + bk - dis) : 0;
    return { subtotal: cokelat + bk, diskon: dis, potongan: pot, total: cokelat + bk - dis - pot };
  }
  function metodeAda(s) { var b = s.bayar; return { qris: !!(b.qris && (b.qrisMode === 'midtrans' ? KL.env.prop('MIDTRANS_KEY') : b.qrisIsi)), tunai: !!b.tunai }; }

  /* ---------- QRIS dinamis dari QRIS toko: isi nominal (tag 54), tandai dinamis (tag 01 = 12), hitung ulang CRC ---------- */
  function crc16(t) { var c = 0xFFFF; for (var i = 0; i < t.length; i++) { c ^= t.charCodeAt(i) << 8; for (var j = 0; j < 8; j++) c = c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1; c &= 0xFFFF; } return ('000' + c.toString(16).toUpperCase()).slice(-4); }
  function tlv(t) { var o = [], i = 0; while (i < t.length) { var n = Number(t.substr(i + 2, 2)); if (!/^\d{4}$/.test(t.substr(i, 4)) || i + 4 + n > t.length) return null; o.push([t.substr(i, 2), t.substr(i + 4, n)]); i += 4 + n; } return o; }
  KL.periksaQris = function (isi) {
    var q = String(isi || '').trim(), o = tlv(q), m = {}; if (!o) return { salah: 'Isi QRIS tidak terbaca.' }; o.forEach(function (x) { m[x[0]] = x[1]; });
    if (m['00'] !== '01' || m['58'] !== 'ID' || m['53'] !== '360' || !m['63']) return { salah: 'Ini bukan QRIS Indonesia.' };
    if (crc16(q.slice(0, -4)) !== q.slice(-4).toUpperCase()) return { salah: 'Kode QRIS tidak utuh. Ambil ulang gambarnya.' };
    return { nama: m['59'] || '', kota: m['60'] || '', isi: q };
  };
  KL.qrisNominal = function (isi, nominal) {
    var o = tlv(String(isi).trim()).filter(function (x) { return ['54', '55', '56', '57', '63'].indexOf(x[0]) < 0; }), a = String(Math.round(nominal)), t = '';
    var tulis = function (k, v) { t += k + ('0' + v.length).slice(-2) + v; }, sudah = false;
    o.forEach(function (x) { if (!sudah && Number(x[0]) > 54) { tulis('54', a); sudah = true; } tulis(x[0], x[0] === '01' ? '12' : x[1]); });
    t += '6304'; return t + crc16(t);
  };

  /* ---------- kabar untuk admin: panel, WhatsApp, email ---------- */
  function rupiah(n) { return 'Rp ' + String(Math.round(angka(n))).replace(/\B(?=(\d{3})+$)/g, '.'); }
  function lokal(no) { return String(no).replace(/^62/, '0'); }
  function isiPesanan(b) { var n = { dark: 'Dark', matcha: 'Matcha', hazelnut: 'Hazelnut', caramel: 'Caramel' }, i = json(b.item, {}), a = Object.keys(i).map(function (k) { return (n[k] || k) + ' x ' + i[k]; }); if (angka(b.kartu)) a.push('Kartu Memories x ' + b.kartu); return a.join(', '); }
  function situs(s) { return s.seo.domain ? 'https://' + s.seo.domain : ''; }
  function antre(kanal, tujuan, subjek, pesan) { db().insert('ANTRIAN', [{ id: KL.env.uuid(), kanal: kanal, tujuan: tujuan, subjek: subjek, pesan: pesan, status: 'antri', coba: 0, galat: '', dibuat: saat(), dikirim: '' }]); }
  function beri(s, acara, judul, isi, ref) {
    db().insert('PEMBERITAHUAN', [{ id: KL.env.uuid(), waktu: saat(), jenis: acara, judul: judul, isi: isi, ref: ref || '', dibaca: '' }]);
    if (!s.notif.acara[acara]) return;
    var teksnya = judul + '\n' + isi + (situs(s) ? '\n\nBuka portal: ' + situs(s) + '/admin.html' : '');
    if (s.notif.wa) s.notif.nomor.forEach(function (n) { antre('wa', n, judul, teksnya); });
    if (s.notif.email) s.notif.surel.forEach(function (m) { antre('email', m, judul, teksnya); });
  }
  /* mengirim antrean di luar kunci; gagal dicoba sampai tiga kali */
  KL.kuras = function () {
    var lama = new Date(KL.env.now() - 6e5).toISOString();
    var ambil = db().all('ANTRIAN').some(function (x) { return x.status === 'antri' || x.status === 'proses'; }) ? KL.env.lock(function () {
      return db().all('ANTRIAN').filter(function (x) { return x.status === 'antri' || (x.status === 'proses' && String(x.dikirim) < lama); }).slice(0, 12).map(function (x) { db().update('ANTRIAN', x.id, { status: 'proses', coba: angka(x.coba) + 1, dikirim: saat() }); return { id: x.id, kanal: x.kanal, tujuan: String(x.tujuan), subjek: String(x.subjek), pesan: String(x.pesan), coba: angka(x.coba) }; });
    }) : [];
    if (!ambil.length) return 0;
    var hasil = KL.env.kirim(ambil);
    KL.env.lock(function () { ambil.forEach(function (x, i) { var g = hasil[i] || { ok: false, galat: 'Tidak ada balasan' }; db().update('ANTRIAN', x.id, { status: g.ok ? (g.status || 'terkirim') : x.coba >= 3 ? 'gagal' : 'antri', galat: g.ok ? '' : teks(g.galat, 160) }); }); });
    return ambil.length;
  };

  /* ---------- database nomor: satu baris per nomor, dengan peran pengirim dan/atau penerima ---------- */
  function catatKontak(no, nama, peran, izin) {
    var k = db().get('KONTAK', no), o = { nama: nama, terakhir: saat() }; o[peran] = '1'; if (izin === true) { o.izin = 'ya'; o.izinPada = saat(); }
    if (k) { if (k.nama && peran === 'penerima' && String(k.pengirim) === '1') delete o.nama; if (k.izin === 'tolak') { delete o.izin; delete o.izinPada; } db().update('KONTAK', no, o); }
    else db().insert('KONTAK', [{ id: no, wa: no, nama: nama, pengirim: o.pengirim || '', penerima: o.penerima || '', pertama: saat(), terakhir: saat(), izin: o.izin || '', izinPada: o.izinPada || '', catatan: '' }]);
  }

  function kodePesanan() {
    var awal = 'KT' + hari().slice(2, 7).replace('-', ''), n = 0;
    db().all('PESANAN').forEach(function (p) { if (String(p.id).indexOf(awal) === 0) n = Math.max(n, angka(String(p.id).slice(awal.length + 1))); });
    return awal + '-' + ('000' + (n + 1)).slice(-4);
  }

  /** terjadwal | aktif | tenggang | berakhir | ditutup */
  function statusUcapan(u, s, h) {
    if (u.status === 'ditutup') return 'ditutup';
    if (u.status === 'terhapus') return 'berakhir';
    if (h < String(u.mulai)) return 'terjadwal';
    if (h <= String(u.akhir)) return 'aktif';
    return selisih(String(u.akhir), h) <= angka(s.masaTenggang) ? 'tenggang' : 'berakhir';
  }
  function ringkasUcapan(u, s, h) {
    return { id: u.id, pesananId: u.pesananId, untuk: String(u.untuk), waPenerima: String(u.waPenerima), dari: String(u.dari), pesan: String(u.pesan), template: u.template, mulai: String(u.mulai), akhir: String(u.akhir), adaFoto: !!u.foto, adaVideo: !!u.video, status: statusUcapan(u, s, h), sisaHari: selisih(h, String(u.akhir)), hapusPada: tambahHari(String(u.akhir), angka(s.masaTenggang) + 1), dibuka: angka(u.dibuka), pertamaDibuka: u.pertamaDibuka || '', dibuat: u.dibuat };
  }
  function lewatBatas(p) { return p.status === 'baru' && !p.klaimBayar && !!p.kadaluarsa && String(p.kadaluarsa) < saat(); }
  function ringkasPesanan(p) {
    return { id: p.id, dibuat: p.dibuat, wa: String(p.wa), nama: String(p.nama), item: json(p.item, {}), kartu: angka(p.kartu), terpakai: angka(p.terpakai), total: angka(p.total), ambil: String(p.ambil || ''), catatan: String(p.catatan || ''), status: p.status, poin: angka(p.poin), sumber: p.sumber,
      subtotal: angka(p.subtotal) || angka(p.total), diskon: angka(p.diskon), potongan: angka(p.potongan), voucher: String(p.voucher || ''), metode: String(p.metode || ''), klaimBayar: String(p.klaimBayar || ''), adaBukti: !!p.bukti, kadaluarsa: String(p.kadaluarsa || ''), habis: lewatBatas(p) };
  }
  function terbaru(a, b) { return String(b.dibuat || b.waktu).localeCompare(String(a.dibuat || a.waktu)); }

  /* ---------- sesi ---------- */
  function b64(s) { return KL.env.b64(s); }
  function buatToken(id, peran, ver, jam) { var b = b64(JSON.stringify({ u: id, r: peran, v: ver, x: KL.env.now() + jam * 3600e3 })); return b + '.' + KL.env.hmac(b); }
  function bacaToken(t) {
    var p = String(t || '').split('.'); if (p.length !== 2 || !KL.env.sama(KL.env.hmac(p[0]), p[1])) return null;
    try { var o = JSON.parse(KL.env.b64baca(p[0])); return o.x > KL.env.now() ? o : null; } catch (e) { return null; }
  }
  /** Mengembalikan { id, peran } atau null. Ganti PIN menaikkan versi, sehingga sesi lama berakhir. */
  KL.siapa = function (token) {
    var o = bacaToken(token); if (!o) return null;
    if (o.r === 'admin') return String(o.v) === String(KL.env.prop('ADMIN_VER')) ? { id: 'admin', peran: 'admin' } : null;
    var p = pelanggan(o.u);
    return p && p.status !== 'nonaktif' && String(p.ver) === String(o.v) ? { id: o.u, peran: 'pembeli', p: p } : null;
  };
  function kunciMasuk(k) { if (KL.env.hitung(k) >= 5) throw galat('TERKUNCI', 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.'); }

  function A(nama, peran, tulis, fn) { KL.A[nama] = { peran: peran, tulis: tulis, fn: fn }; }

  /* =================== PUBLIK =================== */
  A('info.publik', null, false, function () {
    var s = setelan();
    var d = diskonBerlaku(s), p = s.poin;
    return { harga: s.harga, hargaKartu: s.hargaKartu, masaBerlaku: s.masaBerlaku, rupiahPerPoin: p.rupiahPerPoin, poinAktif: !!p.aktif && dalam(hari(), p.mulai, p.akhir), diskon: d ? { jenis: d.jenis, nilai: d.nilai, minBelanja: d.minBelanja, maks: d.maks, kartu: d.kartu, akhir: d.akhir } : null, metode: metodeAda(s) };
  });

  function isiItem(item, s) {
    var o = {}, total = 0; item = item || {};
    PRODUK.forEach(function (k) { var n = bulat(item[k], 0, 99); if (n) { o[k] = n; total += n * angka(s.harga[k]); } });
    return { item: o, total: total };
  }
  function barisPesanan(d, s, sumber, voucher) {
    var i = isiItem(d.item, s), kartu = bulat(d.kartu, 0, 20), u = biaya(i.total, kartu, s, sumber === 'web', voucher), jam = angka(s.bayar.batasJam);
    return { id: kodePesanan(), dibuat: saat(), wa: d.wa, nama: d.nama, item: JSON.stringify(i.item), kartu: kartu, terpakai: 0, total: u.total, ambil: teks(d.ambil, 60), catatan: teks(d.catatan, 400), status: 'baru', lunasPada: '', poin: 0, sumber: sumber,
      subtotal: u.subtotal, diskon: u.diskon, voucher: voucher ? voucher.kode : '', potongan: u.potongan, metode: d.metode || '', kunci: KL.env.acak(16), kadaluarsa: sumber === 'web' && jam ? new Date(KL.env.now() + jam * 36e5).toISOString() : '', klaimBayar: '', bukti: '', gerbang: '' };
  }
  function cariVoucher(kode, no) {
    kode = teks(kode, 12).toUpperCase().replace(/[^A-Z0-9]/g, ''); var v = kode && db().all('TUKAR').filter(function (x) { return x.kode === kode && x.jenis === 'potongan'; })[0];
    if (!v || (no && String(v.wa) !== no)) throw galat('VOUCHER', 'Kode voucher tidak ditemukan untuk nomor ini.', { voucher: 'Kode voucher tidak ditemukan untuk nomor ini.' });
    if (v.status !== 'siap' || (v.berlaku && String(v.berlaku) < hari())) throw galat('VOUCHER', 'Voucher ini sudah dipakai atau kedaluwarsa.', { voucher: 'Voucher ini sudah dipakai atau kedaluwarsa.' });
    return v;
  }
  A('voucher.cek', null, false, function (c, p) { var v = cariVoucher(p.kode); return { kode: v.kode, nilai: angka(v.nilai) }; });
  A('pesanan.buat', null, true, function (c, p) {
    if (p.situs) return { id: '' };                                       // jebakan bot
    var no = wa(p.wa), nama = teks(p.nama, 60), s = setelan(), ada = metodeAda(s);
    if (!nama || !no) throw galat('VALIDATION', 'Nama dan nomor WhatsApp wajib diisi.', { nama: nama ? undefined : 'Isi namamu dulu, ya.', wa: no ? undefined : 'Nomor WhatsApp belum benar.' });
    if (!Object.keys(isiItem(p.item, s).item).length) throw galat('VALIDATION', 'Keranjang masih kosong.');
    var metode = ada[p.metode] ? p.metode : ada.qris ? 'qris' : ada.tunai ? 'tunai' : '';
    if (KL.env.hitung('pesan_' + no, 600) >= 10) throw galat('TERKUNCI', 'Terlalu banyak pesanan dalam waktu singkat.');
    return KL.env.lock(function () {
      var v = p.voucher ? cariVoucher(p.voucher, no) : null, b = barisPesanan({ wa: no, nama: nama, item: p.item, kartu: p.kartu, ambil: p.ambil, catatan: p.catatan, metode: metode }, s, 'web', v);
      db().insert('PESANAN', [b]); if (v) db().update('TUKAR', v.id, { status: 'dipakai', pesananId: b.id });
      catatKontak(no, nama, 'pengirim', p.izin === true);
      beri(s, 'pesanan', 'Pesanan baru ' + b.id, nama + ' (' + lokal(no) + ')\n' + isiPesanan(b) + '\nTotal ' + rupiah(b.total) + ', bayar ' + ({ qris: 'QRIS', tunai: 'tunai di outlet' }[metode] || 'belum dipilih') + (b.catatan ? '\nCatatan: ' + b.catatan : ''), b.id);
      return { id: b.id, kunci: b.kunci, total: b.total };
    });
  });
  A('notif.kuras', null, true, function () { return { n: KL.kuras() }; });

  /* ----- halaman pembayaran: hanya pemegang tautan pesanan yang bisa membukanya ----- */
  function pesananKunci(p) { var b = db().get('PESANAN', String(p.id || '')); if (!b || !b.kunci || !KL.env.sama(String(b.kunci), String(p.kunci || ''))) throw galat('TIDAK_ADA', 'Pesanan tidak ditemukan.'); return b; }
  /* tanya Midtrans, paling sering tiap 5 detik; lunas langsung diproses */
  function cekGerbang(b, s) {
    var g = json(b.gerbang, null); if (!g || !g.order || b.status !== 'baru' || KL.env.hitung('cek_' + b.id) || KL.env.hitung('cek_' + b.id, 5)) return;
    if (KL.env.gerbang.status(g.order, s.bayar.produksi, angka(b.total)) === 'lunas') KL.env.lock(function () { var x = db().get('PESANAN', b.id); if (x.status === 'baru') { var h = lunasi(x, s); beri(s, 'bayar', 'Pembayaran masuk ' + b.id, b.nama + ' membayar ' + rupiah(b.total) + ' lewat QRIS. Sudah ditandai lunas otomatis.', b.id); return h; } });
  }
  KL.gerbangKabar = function (order) { var b = db().all('PESANAN').filter(function (x) { return x.gerbang && String(x.gerbang).indexOf('"' + order + '"') >= 0; })[0]; if (b) cekGerbang(b, setelan()); };
  function tampilBayar(b, s) {
    var r0 = ringkasPesanan(b), otomatis = s.bayar.qrisMode === 'midtrans', q = null, a = pelanggan(String(b.wa));
    if (b.status === 'baru' && !r0.habis && b.metode === 'qris' && r0.total > 0) {
      if (!otomatis) q = s.bayar.qrisIsi ? { isi: KL.qrisNominal(s.bayar.qrisIsi, r0.total), nama: s.bayar.qrisNama } : null;
      else {
        var g = json(b.gerbang, null);
        if (!g || (g.habis && g.habis < saat())) { g = KL.env.gerbang.buat(b.id + '-' + KL.env.acak(4), r0.total, s.bayar); KL.env.lock(function () { db().update('PESANAN', b.id, { gerbang: JSON.stringify(g) }); }); }
        q = { isi: g.isi || '', gambar: g.gambar || '', otomatis: true };
      }
    }
    r0.qris = q; r0.metodeAda = metodeAda(s); r0.info = { id: s.bayar.infoTunai, en: s.bayar.infoTunaiEn }; r0.wa = lokal(r0.wa); r0.klaimPoin = s.poin.cara === 'klaim';
    r0.akun = b.status === 'lunas' ? (a && a.asal === b.id && String(a.gantiPin) === '1' ? 'buat' : 'ada') : '';
    return r0;
  }
  A('bayar.lihat', null, true, function (c, p) { var b = pesananKunci(p), s = setelan(); cekGerbang(b, s); return tampilBayar(db().get('PESANAN', b.id), s); });
  A('bayar.metode', null, true, function (c, p) {
    var b = pesananKunci(p), s = setelan(); if (b.status !== 'baru' || b.klaimBayar || !metodeAda(s)[p.metode]) throw galat('VALIDATION', 'Cara bayar tidak bisa diganti.');
    KL.env.lock(function () { db().update('PESANAN', b.id, { metode: p.metode }); }); return tampilBayar(db().get('PESANAN', b.id), s);
  });
  A('bayar.klaim', null, true, function (c, p) {
    var b = pesananKunci(p), s = setelan(); if (b.status !== 'baru') return tampilBayar(b, s);
    if (p.bukti && p.bukti.length > 3 * 1048576) throw galat('VALIDATION', 'Gambar terlalu besar.');
    if (KL.env.hitung('klaim_' + b.id, 600) >= 5) throw galat('TERKUNCI', 'Terlalu sering. Tunggu beberapa menit.');
    var id = p.bukti ? KL.env.berkas.simpan(p.bukti, 'image/jpeg', 'bukti-' + b.id, false) : '', lama = b.bukti;
    KL.env.lock(function () { var pertama = !b.klaimBayar; db().update('PESANAN', b.id, { klaimBayar: saat(), bukti: id || lama }); if (pertama || id) beri(s, 'bayar', 'Cek pembayaran ' + b.id, b.nama + ' (' + lokal(b.wa) + ') mengaku sudah membayar ' + rupiah(b.total) + '.' + (id ? ' Bukti terlampir di portal.' : '') + '\nCocokkan dengan mutasi QRIS, lalu tandai lunas.', b.id); });
    if (id && lama) KL.env.berkas.hapus(lama); return tampilBayar(db().get('PESANAN', b.id), s);
  });
  A('bayar.pin', null, true, function (c, p) {
    var b = pesananKunci(p), a = pelanggan(String(b.wa)); if (b.status !== 'lunas' || !a || a.asal !== b.id || String(a.gantiPin) !== '1') throw galat('TIDAK_ADA', 'Akun ini sudah punya PIN. Silakan masuk.');
    periksaPin(p.pin, 'pin'); return KL.env.lock(function () { return { token: buatToken(String(a.wa), 'pembeli', aturPin(String(a.wa), String(p.pin), false), 24 * 14) }; });
  });

  /* ----- penerima: satu QR bersama, dibuka dengan nomor WhatsApp ----- */
  A('kenangan.cari', null, false, function (c, p) {
    var no = wa(p.wa); if (!no) throw galat('VALIDATION', 'Nomor WhatsApp belum benar.');
    if (KL.env.hitung('cari_' + no, 600) >= 20) throw galat('TERKUNCI', 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.');
    var s = setelan(), h = hari();
    var semua = db().all('UCAPAN').filter(function (u) { return String(u.waPenerima) === no; }).map(function (u) { return ringkasUcapan(u, s, h); });
    var ada = function (st) { return semua.filter(function (u) { return u.status === st; }); };
    return {
      ucapan: ada('aktif').sort(terbaru).map(function (u) { return { id: u.id, untuk: u.untuk, dari: u.dari, template: u.template, mulai: u.mulai, akhir: u.akhir, sisaHari: u.sisaHari }; }),
      terjadwal: ada('terjadwal').map(function (u) { return u.mulai; }).sort()[0] || '',
      berakhir: ada('tenggang').length + ada('berakhir').length
    };
  });
  A('kenangan.buka', null, true, function (c, p) {
    var no = wa(p.wa), u = db().get('UCAPAN', String(p.id || '')), s = setelan();
    if (!u || !no || String(u.waPenerima) !== no) throw galat('TIDAK_ADA', 'Ucapan tidak ditemukan.');
    if (statusUcapan(u, s, hari()) !== 'aktif') throw galat('BERAKHIR', 'Masa berlaku ucapan ini sudah berakhir.');
    KL.env.lock(function () { var b = db().get('UCAPAN', u.id); db().update('UCAPAN', u.id, { dibuka: angka(b.dibuka) + 1, pertamaDibuka: b.pertamaDibuka || saat() }); catatKontak(no, String(u.untuk), 'penerima', p.izin === true); });
    return { untuk: String(u.untuk), dari: String(u.dari), pesan: String(u.pesan), template: u.template, akhir: String(u.akhir), foto: u.foto ? KL.env.berkas.ambil(u.foto) : '', video: u.video ? KL.env.berkas.video(u.video) : null };
  });

  /* =================== AKUN PEMBELI =================== */
  A('akun.masuk', null, true, function (c, p) {
    var no = wa(p.wa), k = 'masuk_' + no; if (!no) throw galat('VALIDATION', 'Nomor WhatsApp belum benar.');
    kunciMasuk(k);
    var a = pelanggan(no);
    if (!a || a.status === 'nonaktif' || !KL.env.sama(KL.env.hash(String(p.pin || ''), String(a.salt)), String(a.hash))) { KL.env.hitung(k, 900, true); throw galat('SALAH', 'Nomor WhatsApp atau PIN tidak cocok.'); }
    KL.env.hapusHitung(k);
    return { token: buatToken(no, 'pembeli', a.ver, 24 * 14), nama: String(a.nama) };
  });
  function statusTukar(x, h) { return x.status === 'siap' && x.berlaku && String(x.berlaku) < h ? 'kedaluwarsa' : x.status; }
  function caraKlaim(x, s, k) { var g = s.hadiah.filter(function (y) { return y.id === x.hadiahId; })[0]; return g ? g[k] || '' : ''; }
  function sisaStok(g) { return Math.max(0, angka(g.stok) - db().all('TUKAR').filter(function (x) { return x.hadiahId === g.id && x.status !== 'ditolak'; }).length); }
  A('akun.data', 'pembeli', false, function (c) {
    var no = c.id, s = setelan(), h = hari();
    var pes = db().all('PESANAN').filter(function (x) { return String(x.wa) === no; }).map(function (x) { var o = ringkasPesanan(x); if (x.status === 'baru') o.kunci = String(x.kunci || ''); return o; }).sort(terbaru);
    var punya = function (t) { return db().all(t).filter(function (x) { return String(x.wa) === no; }); };
    var pn = poinDari(no);
    return {
      saya: { wa: no, nama: String(c.p.nama), gantiPin: String(c.p.gantiPin) === '1' }, poin: pn.saldo,
      kuota: pes.reduce(function (a, x) { return x.status === 'lunas' ? a + Math.max(0, x.kartu - x.terpakai) : a; }, 0),
      pesanan: pes, ucapan: punya('UCAPAN').map(function (u) { return ringkasUcapan(u, s, h); }).sort(terbaru),
      klaim: pn.tunggu ? { jumlah: pn.tunggu, batas: pn.batasKlaim } : null, hangus: pn.hangus,
      riwayat: punya('POIN').map(function (x) { return { waktu: x.waktu, jumlah: angka(x.jumlah), jenis: x.jenis, ket: String(x.ket), status: x.status || 'masuk', hangus: String(x.hangus || '') }; }).sort(terbaru),
      tukar: punya('TUKAR').map(function (x) { return { waktu: x.waktu, nama: String(x.nama), poin: angka(x.poin), status: statusTukar(x, h), jenis: x.jenis, kode: String(x.kode || ''), berlaku: String(x.berlaku || ''), cara: caraKlaim(x, s, 'cara'), caraEn: caraKlaim(x, s, 'caraEn') }; }).sort(terbaru),
      setelan: { masaBerlaku: s.masaBerlaku, masaTenggang: s.masaTenggang, poinPerpanjang: s.poinPerpanjang, hariPerpanjang: s.hariPerpanjang, hargaKartu: s.hargaKartu, poin: s.poin, hadiah: s.hadiah.filter(function (g) { return g.aktif; }).map(function (g) { return { id: g.id, nama: g.nama, namaEn: g.namaEn, poin: g.poin, jenis: g.jenis, berlaku: g.berlaku, sisa: g.stok === '' ? null : sisaStok(g) }; }) }, hariIni: h
    };
  });
  function periksaPin(pin, kolom) {
    var f = {}; pin = String(pin || ''); f[kolom] = !/^\d{6}$/.test(pin) ? 'PIN harus 6 angka.' : /^(\d)\1{5}$/.test(pin) || pin === '123456' || pin === '654321' ? 'PIN ini terlalu mudah ditebak.' : '';
    if (f[kolom]) throw galat('VALIDATION', f[kolom], f);
  }
  function aturPin(no, pin, wajibGanti) {
    var a = pelanggan(no), salt = KL.env.acak(20);
    db().update('PELANGGAN', a.id, { salt: salt, hash: KL.env.hash(pin, salt), ver: angka(a.ver) + 1, gantiPin: wajibGanti ? '1' : '0' });
    return angka(a.ver);
  }
  A('akun.pin', 'pembeli', true, function (c, p) {
    periksaPin(p.baru, 'baru');
    kunciMasuk('pin_' + c.id);
    if (!KL.env.sama(KL.env.hash(String(p.lama || ''), String(c.p.salt)), String(c.p.hash))) { KL.env.hitung('pin_' + c.id, 900, true); throw galat('VALIDATION', 'PIN lama tidak cocok.', { lama: 'PIN lama tidak cocok.' }); }
    return KL.env.lock(function () { var v = aturPin(c.id, String(p.baru), false); return { token: buatToken(c.id, 'pembeli', v, 24 * 14) }; });
  });

  function periksaUcapan(p) {
    var f = {}, o = { untuk: teks(p.untuk, 40), waPenerima: wa(p.waPenerima), dari: teks(p.dari, 40), pesan: teks(p.pesan, 600), template: TEMPLATE.indexOf(p.template) >= 0 ? p.template : 'klasik' };
    if (!o.untuk) f.untuk = 'Tulis nama penerima.';
    if (!o.waPenerima) f.waPenerima = 'Nomor WhatsApp penerima belum benar.';
    if (!o.dari) f.dari = 'Tulis nama pengirim.';
    if (!o.pesan) f.pesan = 'Tulis ucapannya dulu.';
    if (Object.keys(f).length) throw galat('VALIDATION', 'Ada isian yang belum lengkap.', f);
    return o;
  }
  A('ucapan.simpan', 'pembeli', true, function (c, p) {
    var s = setelan(), h = hari(), o = periksaUcapan(p), lama = p.id ? db().get('UCAPAN', String(p.id)) : null;
    if (p.id && (!lama || String(lama.wa) !== c.id)) throw galat('TIDAK_ADA', 'Ucapan tidak ditemukan.');
    if (lama && ['tenggang', 'berakhir'].indexOf(statusUcapan(lama, s, h)) >= 0) throw galat('BERAKHIR', 'Ucapan ini sudah berakhir. Perpanjang dulu untuk mengubahnya.');
    var mulai = /^\d{4}-\d{2}-\d{2}$/.test(p.mulai || '') ? p.mulai : h;
    if (lama && String(lama.mulai) <= h) mulai = String(lama.mulai);       // sudah tayang: tanggal mulai tidak bisa digeser
    else { if (mulai < h) mulai = h; if (selisih(h, mulai) > 365) throw galat('VALIDATION', 'Tanggal mulai paling jauh satu tahun dari sekarang.', { mulai: 'Paling jauh satu tahun dari sekarang.' }); }
    if (!lama && !db().all('PESANAN').some(function (x) { return String(x.wa) === c.id && x.status === 'lunas' && angka(x.kartu) > angka(x.terpakai); })) throw galat('KUOTA', 'Jatah kartu Memories kamu sudah habis. Pesan kartu baru untuk membuat ucapan lagi.');
    var waLama = lama && String(lama.waPenerima), lamaFoto = lama && lama.foto, lamaVideo = lama && lama.video;
    /* berkas dibuat di luar kunci supaya kunci tetap pendek */
    var baru = [];
    try {
      if (p.foto) { o.foto = KL.env.berkas.simpan(p.foto, 'image/jpeg', 'foto', false); baru.push(o.foto); } else if (p.hapusFoto) o.foto = '';
      if (p.video) { if (!/^video\/[\w.+-]+$/.test(p.videoTipe || '')) throw galat('VALIDATION', 'Berkas ini bukan video.', { video: 'Berkas ini bukan video.' }); o.video = KL.env.berkas.simpan(p.video, p.videoTipe, 'video', true); baru.push(o.video); } else if (p.hapusVideo) o.video = '';
      var hasil = KL.env.lock(function () {
        if (lama) {
          var kini = db().get('UCAPAN', lama.id);
          if (String(lama.mulai) > h) { o.mulai = mulai; o.akhir = tambahHari(mulai, angka(s.masaBerlaku) - 1); }
          o.diubah = saat(); db().update('UCAPAN', kini.id, o); if (String(kini.waPenerima) !== waLama) catatKontak(o.waPenerima, o.untuk, 'penerima'); return { id: kini.id };
        }
        var pes = db().all('PESANAN').filter(function (x) { return String(x.wa) === c.id && x.status === 'lunas' && angka(x.kartu) > angka(x.terpakai); }).sort(function (a, b) { return -terbaru(a, b); })[0];
        if (!pes) throw galat('KUOTA', 'Jatah kartu Memories kamu sudah habis. Pesan kartu baru untuk membuat ucapan lagi.');
        db().update('PESANAN', pes.id, { terpakai: angka(pes.terpakai) + 1 });
        var b = { id: 'U' + KL.env.acak(15), pesananId: pes.id, wa: c.id, untuk: o.untuk, waPenerima: o.waPenerima, dari: o.dari, pesan: o.pesan, template: o.template, mulai: mulai, akhir: tambahHari(mulai, angka(s.masaBerlaku) - 1), foto: o.foto || '', video: o.video || '', status: 'aktif', dibuka: 0, pertamaDibuka: '', dibuat: saat(), diubah: '' };
        db().insert('UCAPAN', [b]); catatKontak(o.waPenerima, o.untuk, 'penerima'); beri(s, 'ucapan', 'Ucapan baru dari ' + o.dari, 'Untuk ' + o.untuk + ' (' + lokal(o.waPenerima) + '), bisa dibuka ' + mulai + '.', b.id); return { id: b.id };
      });
      if (lama) { if ('foto' in o && lamaFoto && lamaFoto !== o.foto) KL.env.berkas.hapus(lamaFoto); if ('video' in o && lamaVideo && lamaVideo !== o.video) KL.env.berkas.hapus(lamaVideo); }
      return hasil;
    } catch (e) { baru.forEach(function (id) { KL.env.berkas.hapus(id); }); throw e; }
  });
  A('ucapan.isi', 'pembeli', false, function (c, p) {
    var u = db().get('UCAPAN', String(p.id || '')); if (!u || String(u.wa) !== c.id) throw galat('TIDAK_ADA', 'Ucapan tidak ditemukan.');
    return { foto: u.foto ? KL.env.berkas.ambil(u.foto) : '', video: u.video ? KL.env.berkas.video(u.video) : null };
  });
  A('ucapan.tutup', 'pembeli', true, function (c, p) {
    var u = db().get('UCAPAN', String(p.id || '')); if (!u || String(u.wa) !== c.id || u.status === 'terhapus') throw galat('TIDAK_ADA', 'Ucapan tidak ditemukan.');
    return KL.env.lock(function () { db().update('UCAPAN', u.id, { status: p.tutup ? 'ditutup' : 'aktif' }); return {}; });
  });
  function perpanjang(u, s, n) {
    var h = hari(), st = statusUcapan(u, s, h); if (st === 'berakhir') throw galat('BERAKHIR', 'Masa tenggang sudah lewat, foto dan videonya sudah dihapus.');
    var dasar = String(u.akhir) > h ? String(u.akhir) : h; db().update('UCAPAN', u.id, { akhir: tambahHari(dasar, n) });
  }
  A('ucapan.perpanjang', 'pembeli', true, function (c, p) {
    var s = setelan();
    return KL.env.lock(function () {
      var u = db().get('UCAPAN', String(p.id || '')); if (!u || String(u.wa) !== c.id) throw galat('TIDAK_ADA', 'Ucapan tidak ditemukan.');
      if (saldo(c.id) < s.poinPerpanjang) throw galat('POIN', 'Poin kamu belum cukup.');
      perpanjang(u, s, s.hariPerpanjang); catatPoin(c.id, -s.poinPerpanjang, 'perpanjang', 'Perpanjang ucapan untuk ' + u.untuk, u.id); return {};
    });
  });
  function kartuBonus(no, nama, ket) { db().insert('PESANAN', [{ id: kodePesanan(), dibuat: saat(), wa: no, nama: nama, item: '{}', kartu: 1, terpakai: 0, total: 0, ambil: '', catatan: ket, status: 'lunas', lunasPada: saat(), poin: 0, sumber: 'poin' }]); }
  A('poin.klaim', 'pembeli', true, function (c) {
    return KL.env.lock(function () {
      var h = hari(), n = 0; db().all('POIN').forEach(function (x) { if (String(x.wa) === c.id && x.status === 'tunggu' && (!x.batasKlaim || String(x.batasKlaim) >= h)) { n += angka(x.jumlah); db().update('POIN', x.id, { status: 'masuk', waktu: saat(), hangus: tglHangus() }); } });
      if (!n) throw galat('POIN', 'Tidak ada poin yang bisa diklaim.'); return { jumlah: n };
    });
  });
  A('poin.tukar', 'pembeli', true, function (c, p) {
    var s = setelan(), g = s.hadiah.filter(function (x) { return x.id === p.id && x.aktif; })[0]; if (!g || !s.poin.aktif) throw galat('TIDAK_ADA', 'Hadiah ini sudah tidak tersedia.');
    return KL.env.lock(function () {
      var bulan = hari().slice(0, 7), sudah = db().all('TUKAR').filter(function (x) { return String(x.wa) === c.id && x.status !== 'ditolak' && hari(Date.parse(x.waktu)).slice(0, 7) === bulan; }).length;
      if (angka(s.poin.maksTukarBulan) && sudah >= angka(s.poin.maksTukarBulan)) throw galat('BATAS', 'Batas penukaran bulan ini sudah tercapai.');
      if (g.stok !== '' && !sisaStok(g)) throw galat('HABIS', 'Stok hadiah ini sudah habis.');
      if (saldo(c.id) < angka(g.poin)) throw galat('POIN', 'Poin kamu belum cukup.');
      var id = KL.env.uuid(), langsung = g.jenis === 'kartu', kode = langsung ? '' : KL.env.acak(8);
      db().insert('TUKAR', [{ id: id, wa: c.id, waktu: saat(), hadiahId: g.id, nama: g.nama, poin: g.poin, status: langsung ? 'selesai' : 'siap', jenis: g.jenis, kode: kode, nilai: angka(g.nilai), berlaku: angka(g.berlaku) && !langsung ? tambahHari(hari(), angka(g.berlaku)) : '', pesananId: '' }]);
      catatPoin(c.id, -angka(g.poin), 'tukar', g.nama, id);
      if (langsung) kartuBonus(c.id, String(c.p.nama), 'Penukaran poin');
      beri(s, 'tukar', 'Penukaran poin: ' + g.nama, c.p.nama + ' (' + lokal(c.id) + ') menukar ' + g.poin + ' poin.' + (kode ? '\nKode: ' + kode : ''), id);
      return { jenis: g.jenis, kode: kode, nama: g.nama };
    });
  });

  /* =================== ADMIN =================== */
  A('admin.masuk', null, true, function (c, p) {
    kunciMasuk('admin');
    if (!KL.env.prop('ADMIN_HASH') || !KL.env.sama(KL.env.hash(String(p.sandi || ''), KL.env.prop('ADMIN_SALT')), KL.env.prop('ADMIN_HASH'))) { KL.env.hitung('admin', 900, true); throw galat('SALAH', 'Kata sandi tidak cocok.'); }
    KL.env.hapusHitung('admin');
    return { token: buatToken('admin', 'admin', KL.env.prop('ADMIN_VER'), 12) };
  });
  A('admin.data', 'admin', false, function () {
    var s = setelan(), h = hari(), poin = {}, bulan = h.slice(0, 7);
    db().all('POIN').forEach(function (x) { (poin[x.wa] = poin[x.wa] || []).push(x); }); Object.keys(poin).forEach(function (k) { poin[k] = rekapPoin(poin[k], h).saldo; });
    var pes = db().all('PESANAN').map(ringkasPesanan).sort(terbaru), uc = db().all('UCAPAN').map(function (u) { var o = ringkasUcapan(u, s, h); o.wa = String(u.wa); delete o.pesan; return o; }).sort(terbaru);
    var pel = db().all('PELANGGAN').map(function (p) {
      var milik = pes.filter(function (x) { return x.wa === String(p.wa) && x.status === 'lunas'; });
      return { wa: String(p.wa), nama: String(p.nama), dibuat: p.dibuat, poin: poin[p.wa] || 0, belanja: milik.reduce(function (a, x) { return a + x.total; }, 0), kali: milik.filter(function (x) { return x.sumber !== 'poin'; }).length, sisaKartu: milik.reduce(function (a, x) { return a + x.kartu - x.terpakai; }, 0), ucapan: uc.filter(function (u) { return u.wa === String(p.wa); }).length };
    }).sort(function (a, b) { return b.belanja - a.belanja; });
    var tk = db().all('TUKAR').map(function (x) { return { id: x.id, wa: String(x.wa), waktu: x.waktu, nama: String(x.nama), poin: angka(x.poin), status: statusTukar(x, h), jenis: x.jenis, kode: String(x.kode || ''), berlaku: String(x.berlaku || ''), pesananId: String(x.pesananId || '') }; }).sort(terbaru);
    var lunasBulan = pes.filter(function (x) { return x.status === 'lunas' && hari(Date.parse(x.dibuat)).slice(0, 7) === bulan; });
    return {
      angka: { baru: pes.filter(function (x) { return x.status === 'baru' && !x.habis; }).length, cek: pes.filter(function (x) { return x.status === 'baru' && x.klaimBayar; }).length, omzet: lunasBulan.reduce(function (a, x) { return a + x.total; }, 0), aktif: uc.filter(function (u) { return u.status === 'aktif'; }).length, segera: uc.filter(function (u) { return u.status === 'aktif' && u.sisaHari <= 3 || u.status === 'tenggang'; }).length, tukar: tk.filter(function (x) { return x.status === 'siap' && x.jenis !== 'potongan'; }).length },
      pesanan: pes.slice(0, 500), pelanggan: pel, ucapan: uc.slice(0, 500), tukar: tk.slice(0, 300), setelan: s, hariIni: h,
      kontak: db().all('KONTAK').map(function (x) { return { wa: String(x.wa), nama: String(x.nama), pengirim: String(x.pengirim) === '1', penerima: String(x.penerima) === '1', pertama: x.pertama, terakhir: x.terakhir, izin: String(x.izin || ''), catatan: String(x.catatan || '') }; }).sort(function (a, b) { return String(b.terakhir).localeCompare(String(a.terakhir)); }),
      kabar: db().all('PEMBERITAHUAN').slice(-40).reverse().map(function (x) { return { id: x.id, waktu: x.waktu, jenis: x.jenis, judul: String(x.judul), isi: String(x.isi), ref: String(x.ref), dibaca: !!x.dibaca }; }),
      antrian: db().all('ANTRIAN').slice(-25).reverse().map(function (x) { return { kanal: x.kanal, tujuan: String(x.tujuan), subjek: String(x.subjek), status: x.status, galat: String(x.galat || ''), dibuat: x.dibuat }; }),
      rahasia: { FONNTE_TOKEN: KL.env.samar('FONNTE_TOKEN'), MIDTRANS_KEY: KL.env.samar('MIDTRANS_KEY'), GITHUB_TOKEN: KL.env.samar('GITHUB_TOKEN') }
    };
  });
  function pastikanAkun(no, nama, asal) {
    if (pelanggan(no)) return null;
    var pin = KL.env.pin(), salt = KL.env.acak(20);
    db().insert('PELANGGAN', [{ id: 'P' + no, wa: no, nama: nama, salt: salt, hash: KL.env.hash(pin, salt), ver: 1, gantiPin: '1', status: 'aktif', dibuat: saat(), asal: asal || '' }]);
    return { wa: no, nama: nama, pin: pin };
  }
  function lunasi(b, s) {
    var no = String(b.wa), poin = poinBelanja(b, s), akun = pastikanAkun(no, String(b.nama), b.id), klaim = s.poin.cara === 'klaim', bonus = akun && s.poin.aktif ? angka(s.poin.bonusDaftar) : 0;
    db().update('PESANAN', b.id, { status: 'lunas', lunasPada: saat(), poin: poin });
    catatPoin(no, poin, 'belanja', 'Pembelian ' + b.id, b.id, klaim ? tambahHari(hari(), Math.max(1, angka(s.poin.batasKlaim))) : '');
    catatPoin(no, bonus, 'bonus', 'Bonus akun baru', b.id); catatKontak(no, String(b.nama), 'pengirim');
    if (s.notif.pembeli && s.notif.wa && b.sumber === 'web' && KL.env.samar('FONNTE_TOKEN')) antre('wa', no, '', 'Halo ' + b.nama + ', pembayaran pesanan ' + b.id + ' sebesar ' + rupiah(b.total) + ' sudah kami terima. Terima kasih!' + (poin ? ' Kamu mendapat ' + poin + ' poin' + (klaim ? ', klaim di akunmu.' : '.') : '') + (situs(s) ? '\n\nLihat pesanan' + (angka(b.kartu) ? ' dan isi ucapan Memories' : '') + ': ' + situs(s) + '/bayar.html#' + b.id + '.' + b.kunci : ''));
    return { akun: akun, poin: poin, id: b.id, nama: String(b.nama), wa: no, kartu: angka(b.kartu) };
  }
  /* batal: poin ditarik (atau klaimnya dihapus), voucher dikembalikan */
  function batalkan(b, h) {
    var pt = db().all('POIN').filter(function (x) { return x.ref === b.id && x.jenis === 'belanja'; })[0];
    if (b.status === 'lunas' && pt) { if (pt.status === 'tunggu') db().update('POIN', pt.id, { status: 'batal' }); else catatPoin(String(b.wa), -angka(b.poin), 'batal', 'Pembatalan ' + b.id, b.id); }
    if (b.voucher) { var v = db().all('TUKAR').filter(function (x) { return x.pesananId === b.id; })[0]; if (v) db().update('TUKAR', v.id, { status: 'siap', pesananId: '' }); }
    db().update('PESANAN', b.id, { status: 'batal', poin: 0 });
  }
  /* tiap beberapa menit: cek Midtrans, batalkan pesanan yang lewat batas bayar, kirim antrean kabar */
  KL.berkala = function () {
    var s = setelan(); db().all('PESANAN').filter(function (b) { return b.status === 'baru' && b.gerbang; }).slice(0, 10).forEach(function (b) { try { cekGerbang(b, s); } catch (e) { KL.env.catat(e); } });
    if (db().all('PESANAN').some(lewatBatas)) KL.env.lock(function () { db().all('PESANAN').filter(lewatBatas).forEach(batalkan); });
    KL.kuras();
  };
  A('admin.pesanan.simpan', 'admin', true, function (c, p) {
    var s = setelan(), no = wa(p.wa), nama = teks(p.nama, 60), f = {};
    if (!nama) f.nama = 'Isi nama pembeli.'; if (!no) f.wa = 'Nomor WhatsApp belum benar.';
    if (!Object.keys(isiItem(p.item, s).item).length && !bulat(p.kartu, 0, 20)) f.item = 'Isi minimal satu barang.';
    if (Object.keys(f).length) throw galat('VALIDATION', 'Ada isian yang belum lengkap.', f);
    return KL.env.lock(function () {
      var b = barisPesanan({ wa: no, nama: nama, item: p.item, kartu: p.kartu, ambil: p.ambil, catatan: p.catatan }, s, 'admin');
      if (p.total !== '' && p.total != null) b.total = bulat(p.total, 0, 1e9);
      b.metode = p.metode === 'qris' ? 'qris' : 'tunai'; db().insert('PESANAN', [b]); catatKontak(no, nama, 'pengirim'); return p.lunas ? lunasi(b, s) : { id: b.id };
    });
  });
  A('admin.pesanan.status', 'admin', true, function (c, p) {
    var s = setelan();
    return KL.env.lock(function () {
      var b = db().get('PESANAN', String(p.id || '')); if (!b) throw galat('TIDAK_ADA', 'Pesanan tidak ditemukan.');
      if (b.status === p.status) return { id: b.id };                       // aman ditekan dua kali
      if (p.status === 'lunas') return lunasi(b, s);
      if (p.status === 'batal') {
        if (b.status === 'lunas' && angka(b.terpakai) > 0) throw galat('VALIDATION', 'Kartu Memories dari pesanan ini sudah dipakai, jadi tidak bisa dibatalkan.');
        batalkan(b); return { id: b.id };
      }
      throw galat('VALIDATION', 'Status tidak dikenal.');
    });
  });
  A('admin.pelanggan.pin', 'admin', true, function (c, p) {
    var a = pelanggan(wa(p.wa)); if (!a) throw galat('TIDAK_ADA', 'Pelanggan tidak ditemukan.');
    return KL.env.lock(function () { var pin = KL.env.pin(); aturPin(String(a.wa), pin, true); KL.env.hapusHitung('masuk_' + a.wa); return { akun: { wa: String(a.wa), nama: String(a.nama), pin: pin } }; });
  });
  A('admin.poin', 'admin', true, function (c, p) {
    var a = pelanggan(wa(p.wa)), n = bulat(p.jumlah, -100000, 100000); if (!a || !n) throw galat('VALIDATION', 'Isi jumlah poin.', { jumlah: 'Isi jumlah poin.' });
    if (!teks(p.ket, 80)) throw galat('VALIDATION', 'Tulis alasannya.', { ket: 'Tulis alasannya.' });
    return KL.env.lock(function () { if (saldo(String(a.wa)) + n < 0) throw galat('VALIDATION', 'Saldo poin tidak boleh minus.', { jumlah: 'Saldo tidak boleh minus.' }); catatPoin(String(a.wa), n, 'sesuaikan', teks(p.ket, 80)); return {}; });
  });
  A('admin.ucapan', 'admin', true, function (c, p) {
    var s = setelan();
    return KL.env.lock(function () {
      var u = db().get('UCAPAN', String(p.id || '')); if (!u) throw galat('TIDAK_ADA', 'Ucapan tidak ditemukan.');
      if (p.aksi === 'perpanjang') perpanjang(u, s, bulat(p.hari, 1, 365)); else if (u.status !== 'terhapus') db().update('UCAPAN', u.id, { status: p.aksi === 'tutup' ? 'ditutup' : 'aktif' });
      return {};
    });
  });
  A('admin.ucapan.isi', 'admin', false, function (c, p) {
    var u = db().get('UCAPAN', String(p.id || '')); if (!u) throw galat('TIDAK_ADA', 'Ucapan tidak ditemukan.');
    return { untuk: String(u.untuk), dari: String(u.dari), pesan: String(u.pesan), template: u.template, foto: u.foto ? KL.env.berkas.ambil(u.foto) : '', video: u.video ? KL.env.berkas.video(u.video) : null };
  });
  A('admin.tukar', 'admin', true, function (c, p) {
    return KL.env.lock(function () {
      var x = db().get('TUKAR', String(p.id || '')); if (!x) throw galat('TIDAK_ADA', 'Penukaran tidak ditemukan.');
      if (x.status !== 'siap') return {};
      if (p.status !== 'selesai' && x.jenis === 'kartu') return {}; db().update('TUKAR', x.id, { status: p.status === 'selesai' ? 'selesai' : 'ditolak' });
      if (p.status !== 'selesai') catatPoin(String(x.wa), angka(x.poin), 'batal', 'Poin dikembalikan: ' + x.nama, x.id);
      return {};
    });
  });
  /* ----- setelan: tiap kelompok dibersihkan sendiri, hanya yang dikirim yang berubah ----- */
  var TGL = /^\d{4}-\d{2}-\d{2}$/;
  function tglOk(v) { return TGL.test(v || '') ? v : ''; }
  function ya(v) { return v === true || v === 'true' || v === 1 || v === '1'; }
  function rentang(o, a, b, nama) { if (o[a] && o[b] && o[a] > o[b]) { var f = {}; f[nama || b] = 'Tanggal akhir harus setelah tanggal mulai.'; throw galat('VALIDATION', 'Tanggal akhir harus setelah tanggal mulai.', f); } }
  KL.domain = function (v) { var d = teks(v, 120).toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, ''); return !d || /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(\/[\w.-]+)*$/.test(d) ? d : null; };
  var BERSIH = {
    harga: function (v, s) { var o = {}; PRODUK.forEach(function (k) { o[k] = bulat(v[k], 0, 1e8) || s.harga[k]; }); return o; },
    diskonWeb: function (v) {
      var o = { aktif: ya(v.aktif), jenis: v.jenis === 'rupiah' ? 'rupiah' : 'persen', nilai: 0, minBelanja: bulat(v.minBelanja, 0, 1e8), maks: bulat(v.maks, 0, 1e8), mulai: tglOk(v.mulai), akhir: tglOk(v.akhir), kartu: ya(v.kartu) };
      o.nilai = bulat(v.nilai, 0, o.jenis === 'persen' ? 100 : 1e7); if (o.aktif && !o.nilai) throw galat('VALIDATION', 'Isi besar diskonnya.', { nilai: 'Isi besar diskonnya.' }); rentang(o, 'mulai', 'akhir'); return o;
    },
    bayar: function (v) {
      var o = { qris: ya(v.qris), tunai: ya(v.tunai), qrisMode: v.qrisMode === 'midtrans' ? 'midtrans' : 'toko', qrisIsi: '', qrisNama: '', produksi: ya(v.produksi), batasJam: bulat(v.batasJam, 0, 168), infoTunai: teks(v.infoTunai, 300), infoTunaiEn: teks(v.infoTunaiEn, 300) };
      if (teks(v.qrisIsi, 600)) { var q = KL.periksaQris(v.qrisIsi); if (q.salah) throw galat('VALIDATION', q.salah, { qrisIsi: q.salah }); o.qrisIsi = q.isi; o.qrisNama = q.nama; }
      if (!o.qris && !o.tunai) throw galat('VALIDATION', 'Aktifkan minimal satu cara bayar.', { tunai: 'Aktifkan minimal satu cara bayar.' }); return o;
    },
    notif: function (v) {
      var no = [], em = [], a = v.acara || {}; (v.nomor || []).forEach(function (n) { if (!teks(n, 20)) return; var w = wa(n); if (!w) throw galat('VALIDATION', 'Nomor ' + n + ' belum benar.', { nomor: 'Nomor ' + n + ' belum benar.' }); if (no.indexOf(w) < 0) no.push(w); });
      (v.surel || []).forEach(function (m) { m = teks(m, 100); if (!m) return; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) throw galat('VALIDATION', 'Email ' + m + ' belum benar.', { surel: 'Email ' + m + ' belum benar.' }); if (em.indexOf(m) < 0) em.push(m); });
      return { email: ya(v.email), surel: em.slice(0, 5), wa: ya(v.wa), nomor: no.slice(0, 5), pembeli: ya(v.pembeli), acara: { pesanan: ya(a.pesanan), bayar: ya(a.bayar), tukar: ya(a.tukar), ucapan: ya(a.ucapan) } };
    },
    poin: function (v) {
      var o = { aktif: ya(v.aktif), rupiahPerPoin: bulat(v.rupiahPerPoin, 100, 1e7), minBelanja: bulat(v.minBelanja, 0, 1e8), hitungKartu: ya(v.hitungKartu), maksPerPesanan: bulat(v.maksPerPesanan, 0, 1e6), bonusDaftar: bulat(v.bonusDaftar, 0, 1e5), cara: v.cara === 'klaim' ? 'klaim' : 'otomatis', batasKlaim: bulat(v.batasKlaim, 1, 365), hangusBulan: bulat(v.hangusBulan, 0, 60), mulai: tglOk(v.mulai), akhir: tglOk(v.akhir), kali: Math.max(1, Math.min(10, angka(v.kali) || 1)), kaliMulai: tglOk(v.kaliMulai), kaliAkhir: tglOk(v.kaliAkhir), maksTukarBulan: bulat(v.maksTukarBulan, 0, 100) };
      rentang(o, 'mulai', 'akhir'); rentang(o, 'kaliMulai', 'kaliAkhir'); return o;
    },
    hadiah: function (v) {
      return (Array.isArray(v) ? v : []).slice(0, 20).map(function (g) {
        var j = ['kartu', 'potongan', 'barang'].indexOf(g.jenis) >= 0 ? g.jenis : 'barang', o = { id: teks(g.id, 20) || KL.env.acak(6), nama: teks(g.nama, 60), namaEn: teks(g.namaEn, 60), poin: bulat(g.poin, 1, 1e6), jenis: j, nilai: j === 'potongan' ? bulat(g.nilai, 0, 1e7) : 0, stok: g.stok === '' || g.stok == null ? '' : bulat(g.stok, 0, 1e5), berlaku: bulat(g.berlaku, 0, 730), aktif: ya(g.aktif), cara: teks(g.cara, 200), caraEn: teks(g.caraEn, 200) };
        if (o.nama && j === 'potongan' && !o.nilai) throw galat('VALIDATION', 'Isi nilai potongan untuk "' + o.nama + '".'); return o;
      }).filter(function (g) { return g.nama; });
    },
    seo: function (v, s) {
      var d = KL.domain(v.domain), hl = {}, ada = v.halaman || {}; if (d === null) throw galat('VALIDATION', 'Alamat domain belum benar.', { domain: 'Contoh yang benar: www.keethachocolate.id' });
      KL.HALAMAN.forEach(function (f) { ['id', 'en'].forEach(function (b) { var k = b + '/' + f, x = ada[k] || {}; if (teks(x.judul, 120) || teks(x.desk, 320)) hl[k] = { judul: teks(x.judul, 120), desk: teks(x.desk, 320) }; }); });
      var repo = teks(v.repo, 120).replace(/^https?:\/\/github\.com\//, '').replace(/\.git$|\/+$/g, ''); if (repo && !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw galat('VALIDATION', 'Tulis repo seperti nama-akun/nama-repo.', { repo: 'Contoh: rakitaksara/keetha' });
      var kode = function (x) { x = teks(x, 300); var m = /content=["']([^"']+)/.exec(x); return (m ? m[1] : x).replace(/[^\w.=-]/g, '').slice(0, 120); }, ga = teks(v.ga4, 20).toUpperCase(); if (ga && !/^G-[A-Z0-9]{4,14}$/.test(ga)) throw galat('VALIDATION', 'ID Google Analytics diawali G-.', { ga4: 'Contoh: G-AB12CD34EF' });
      return { domain: d, indeks: ya(v.indeks), google: kode(v.google), bing: kode(v.bing), ga4: ga, halaman: hl, repo: repo, cabang: teks(v.cabang, 60).replace(/[^\w./-]/g, '') || 'main', cname: ya(v.cname) && d.indexOf('/') < 0, terbit: s.seo.terbit };
    }
  };
  [['hargaKartu', 0, 1e7], ['masaBerlaku', 1, 365], ['masaTenggang', 0, 90], ['poinPerpanjang', 0, 1e5], ['hariPerpanjang', 1, 365]].forEach(function (x) { BERSIH[x[0]] = function (v) { return bulat(v, x[1], x[2]); }; });
  function simpanSetelan(o) { Object.keys(o).forEach(function (k) { var v = JSON.stringify(o[k]); if (db().get('PENGATURAN', k)) db().update('PENGATURAN', k, { nilai: v }); else db().insert('PENGATURAN', [{ id: k, nilai: v }]); }); }
  A('admin.setelan', 'admin', true, function (c, p) {
    var s = setelan(), o = {}; Object.keys(p).forEach(function (k) { if (BERSIH[k] && p[k] !== undefined) o[k] = BERSIH[k](p[k], s); });
    return KL.env.lock(function () { simpanSetelan(o); return {}; });
  });
  /* kunci rahasia: hanya nama di daftar ini, disimpan di Script Properties, tidak pernah dikirim balik utuh */
  A('admin.rahasia', 'admin', true, function (c, p) {
    if (['FONNTE_TOKEN', 'MIDTRANS_KEY', 'GITHUB_TOKEN'].indexOf(p.nama) < 0) throw galat('VALIDATION', 'Kunci tidak dikenal.');
    var v = teks(p.nilai, 300); if (!v) throw galat('VALIDATION', 'Isi kuncinya dulu.'); KL.env.simpanRahasia(p.nama, v === '__HAPUS__' ? '' : v); return {};
  });
  A('admin.tes', 'admin', true, function (c, p) {
    var s = setelan(), isi = 'Tes notifikasi Keetha berhasil. Pesan ini dikirim dari portal admin.', d = p.kanal === 'wa' ? s.notif.nomor : p.kanal === 'email' ? s.notif.surel : null;
    if (p.kanal === 'midtrans') return KL.env.gerbang.tes(s.bayar.produksi);
    if (!d || !d.length) throw galat('VALIDATION', 'Isi dan simpan tujuannya dulu.');
    var h = KL.env.kirim(d.map(function (x) { return { kanal: p.kanal, tujuan: x, subjek: 'Tes notifikasi Keetha', pesan: isi }; })), g = h.filter(function (x) { return !x.ok; })[0];
    return { ok: !g, pesan: g ? g.galat : h[0].status === 'contoh' ? 'Mode contoh: pesan tidak benar-benar dikirim.' : 'Terkirim ke ' + d.length + ' tujuan.' };
  });
  A('admin.kabar.baca', 'admin', true, function () { return KL.env.lock(function () { db().all('PEMBERITAHUAN').forEach(function (x) { if (!x.dibaca) db().update('PEMBERITAHUAN', x.id, { dibaca: '1' }); }); return {}; }); });
  A('admin.bukti', 'admin', false, function (c, p) { var b = db().get('PESANAN', String(p.id || '')); return { gambar: b && b.bukti ? KL.env.berkas.ambil(b.bukti) : '' }; });
  A('admin.kontak', 'admin', true, function (c, p) {
    var k = db().get('KONTAK', wa(p.wa)); if (!k) throw galat('TIDAK_ADA', 'Kontak tidak ditemukan.');
    return KL.env.lock(function () { db().update('KONTAK', k.id, { nama: teks(p.nama, 60) || k.nama, izin: ['ya', 'tolak'].indexOf(p.izin) >= 0 ? p.izin : '', izinPada: saat(), catatan: teks(p.catatan, 200) }); return {}; });
  });

  /* ---------- SEO: berkas website ditulis ulang sesuai setelan. Dipakai server (GitHub) dan browser (unduh ZIP) ---------- */
  KL.HALAMAN = ['index.html', 'memories.html', 'jurnal-apa-itu-nama-chocolate.html', 'jurnal-cara-menikmati.html', 'jurnal-dari-buah-kakao.html', 'privasi.html'];
  KL.BERKAS_SEO = KL.HALAMAN.concat(KL.HALAMAN.map(function (f) { return 'en/' + f; }), ['kenangan.html', 'akun.html', 'admin.html', 'kartu.html', 'bayar.html', 'js/config.js']);
  function amanHtml(v) { return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  KL.seoTerapkan = function (file, isi, seo) {
    var ganti = function (re, v) { isi = isi.replace(re, function (m, a, b) { return a + v + b; }); };
    if (file === 'js/config.js') { if (seo.domain) ganti(/(SITE_URL:\s*')[^']*(')/, 'https://' + seo.domain); return isi; }
    var lama = /<meta name="keetha:situs" content="([^"]+)">/.exec(isi), en = file.indexOf('en/') === 0, nama = en ? file.slice(3) : file;
    if (seo.domain && lama) isi = isi.split(lama[1]).join('https://' + seo.domain);
    if (KL.HALAMAN.indexOf(nama) < 0) return isi;
    var h = (seo.halaman || {})[(en ? 'en/' : 'id/') + nama] || {};
    if (h.judul) { ganti(/(<title>)[^<]*(<\/title>)/, amanHtml(h.judul)); ganti(/(<meta property="og:title" content=")[^"]*(")/, amanHtml(h.judul)); }
    if (h.desk) { ganti(/(<meta name="description" content=")[^"]*(")/, amanHtml(h.desk)); ganti(/(<meta property="og:description" content=")[^"]*(")/, amanHtml(h.desk)); }
    ganti(/(<meta name="robots" content=")[^"]*(")/, seo.indeks ? 'index, follow, max-image-preview:large' : 'noindex, nofollow');
    var x = ''; if (seo.google) x += '\n<meta name="google-site-verification" content="' + amanHtml(seo.google) + '">'; if (seo.bing) x += '\n<meta name="msvalidate.01" content="' + amanHtml(seo.bing) + '">';
    if (seo.ga4) x += '\n<script async src="https://www.googletagmanager.com/gtag/js?id=' + seo.ga4 + '"></' + 'script>\n<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","' + seo.ga4 + '")</' + 'script>';
    ganti(/(<!--seo:tambahan-->)[\s\S]*?(<!--\/seo:tambahan-->)/, x + (x ? '\n' : '')); return isi;
  };
  KL.seoBerkas = function (seo) {
    var o = {}, d = 'https://' + seo.domain, url = function (f) { return f === 'index.html' ? '' : f; }; if (!seo.domain) return o;
    var satu = function (f, en) { return '  <url>\n    <loc>' + d + '/' + (en ? 'en/' : '') + url(f) + '</loc>\n    <lastmod>' + hari() + '</lastmod>\n    <xhtml:link rel="alternate" hreflang="id" href="' + d + '/' + url(f) + '"/>\n    <xhtml:link rel="alternate" hreflang="en" href="' + d + '/en/' + url(f) + '"/>\n  </url>\n'; };
    o['sitemap.xml'] = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + KL.HALAMAN.map(function (f) { return satu(f) + satu(f, 1); }).join('') + '</urlset>\n';
    o['robots.txt'] = 'User-agent: *\nAllow: /\n' + (seo.indeks ? 'Sitemap: ' + d + '/sitemap.xml\n' : ''); if (seo.cname) o.CNAME = seo.domain + '\n'; return o;
  };
  A('admin.seo.terbit', 'admin', true, function () {
    var s = setelan(); if (!s.seo.domain) throw galat('VALIDATION', 'Isi dan simpan domainnya dulu.'); if (!s.seo.repo || !KL.env.prop('GITHUB_TOKEN')) throw galat('VALIDATION', 'Sambungkan GitHub dulu, atau pakai tombol unduh ZIP.');
    var n = KL.env.terbitkan(s.seo); s.seo.terbit = saat(); KL.env.lock(function () { simpanSetelan({ seo: s.seo }); }); return { berubah: n };
  });

  /* ---------- pembersihan harian: hapus foto & video yang lewat masa tenggang ---------- */
  KL.bersihkan = function () {
    var s = setelan(), h = hari(), buang = [];
    KL.env.lock(function () {
      db().all('UCAPAN').forEach(function (u) { if (u.status !== 'terhapus' && String(u.akhir) < h && selisih(String(u.akhir), h) > angka(s.masaTenggang)) { if (u.foto) buang.push(u.foto); if (u.video) buang.push(u.video); db().update('UCAPAN', u.id, { status: 'terhapus', foto: '', video: '' }); } });
      db().all('PESANAN').forEach(function (b) { if (b.bukti && selisih(hari(Date.parse(b.dibuat)), h) > 90) { buang.push(b.bukti); db().update('PESANAN', b.id, { bukti: '' }); } });   // bukti bayar cukup 90 hari
    });
    buang.forEach(function (id) { KL.env.berkas.hapus(id); }); return buang.length;
  };

  /* ---------- pintu masuk ---------- */
  KL.handle = function (req) {
    try {
      var a = KL.A[req.action]; if (!a) throw galat('VALIDATION', 'Aksi tidak dikenal.');
      var c = {};
      if (a.peran) { c = KL.siapa(req.token); if (!c || c.peran !== a.peran) throw galat('AUTH_REQUIRED', 'Sesi berakhir. Silakan masuk lagi.'); }
      return { ok: true, data: a.fn(c, req.payload || {}) };
    } catch (e) {
      if (!e.code) KL.env.catat(e);
      return { ok: false, error: { code: e.code || 'SERVER', message: e.code ? e.message : 'Terjadi kesalahan di server. Coba lagi.', fields: e.fields || null } };
    }
  };
})();
