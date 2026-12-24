/* =====================================================================
 * KEETHA CHOCOLATE: server (Kode.gs), pasangan Logika.gs
 *
 * CARA PASANG (sekali saja)
 * 1. Buat Google Sheets baru di akun Google milik Keetha.
 * 2. Ekstensi > Apps Script. Buat dua berkas: Kode.gs dan Logika.gs, tempel isinya.
 * 3. Pilih fungsi "siapkan", klik Jalankan, beri izin.
 *    Kata sandi admin muncul SEKALI di Log eksekusi. Catat.
 * 4. Terapkan > Deployment baru > Aplikasi web.
 *    Jalankan sebagai: Saya.  Yang punya akses: Siapa saja.
 * 5. Salin URL /exec ke GAS_URL di js/config.js.
 *
 * MEMPERBARUI DARI VERSI LAMA: tempel kedua berkas, jalankan "siapkan" sekali lagi
 * (kolom dan tab baru ditambahkan, data lama tetap), lalu Kelola deployment > Edit > Versi baru.
 *
 * Rahasia (kunci sesi, sandi admin, token Fonnte, Midtrans, GitHub) hanya ada di Script Properties.
 * ===================================================================== */
var VERSI_APP = '3.0.0';
var TAB = {
  PELANGGAN: ['id', 'wa', 'nama', 'salt', 'hash', 'ver', 'gantiPin', 'status', 'dibuat', 'asal'],
  PESANAN: ['id', 'dibuat', 'wa', 'nama', 'item', 'kartu', 'terpakai', 'total', 'ambil', 'catatan', 'status', 'lunasPada', 'poin', 'sumber', 'subtotal', 'diskon', 'voucher', 'potongan', 'metode', 'kunci', 'kadaluarsa', 'klaimBayar', 'bukti', 'gerbang'],
  UCAPAN: ['id', 'pesananId', 'wa', 'untuk', 'waPenerima', 'dari', 'pesan', 'template', 'mulai', 'akhir', 'foto', 'video', 'status', 'dibuka', 'pertamaDibuka', 'dibuat', 'diubah'],
  POIN: ['id', 'wa', 'waktu', 'jumlah', 'jenis', 'ket', 'ref', 'status', 'hangus', 'batasKlaim'],
  TUKAR: ['id', 'wa', 'waktu', 'hadiahId', 'nama', 'poin', 'status', 'jenis', 'kode', 'nilai', 'berlaku', 'pesananId'],
  KONTAK: ['id', 'wa', 'nama', 'pengirim', 'penerima', 'pertama', 'terakhir', 'izin', 'izinPada', 'catatan'],
  PEMBERITAHUAN: ['id', 'waktu', 'jenis', 'judul', 'isi', 'ref', 'dibaca'],
  ANTRIAN: ['id', 'kanal', 'tujuan', 'subjek', 'pesan', 'status', 'coba', 'galat', 'dibuat', 'dikirim'],
  PENGATURAN: ['id', 'nilai']
};

/* ---------- pintu masuk: POST text/plain { action, token, payload } ---------- */
function doPost(e) {
  var t0 = Date.now(), req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return json_({ ok: false, error: { code: 'VALIDATION', message: 'Format permintaan tidak valid.' } }); }
  pasangEnv_();
  if (!req.action && req.order_id) { try { KL.gerbangKabar(String(req.order_id)); } catch (x) { console.error(x); } return json_({ ok: true }); }   // kabar Midtrans: isinya tidak dipercaya, statusnya ditanyakan ulang
  var p = req.payload || (req.payload = {}), sesudah = p._sesudah; delete p._sesudah;
  var res = jalankan_(req);
  if (res.ok && sesudah) {                                   // tulis + baca ulang dalam satu perjalanan
    var token = (res.data && res.data.token) || req.token;
    res.sesudah = sesudah.slice(0, 4).map(function (c) { var a = KL.A[c[0]]; return a && !a.tulis ? jalankan_({ action: c[0], token: token, payload: c[1] || {} }) : { ok: false }; });
  }
  res.ms = Date.now() - t0; res.v = VERSI_APP;
  if (res.ms > 5000) console.warn('LAMBAT ' + req.action + ' ' + res.ms + ' ms');
  return json_(res);
}
function doGet(e) { if (e && e.parameter && e.parameter.w) hangatkan(); return json_({ ok: true, v: VERSI_APP }); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* respons baca disimpan 5 menit per pengguna; tulis apa pun menaikkan versi sehingga simpanan lama mati sendiri */
var SIMPAN = { 'akun.data': 1, 'admin.data': 1, 'info.publik': 1 };
function jalankan_(req) {
  var a = KL.A[req.action], kunci = null;
  if (a && SIMPAN[req.action]) {
    var uid = 'publik'; if (a.peran) { var u = KL.siapa(req.token); if (!u || u.peran !== a.peran) return KL.handle(req); uid = u.id; }
    kunci = 'r_' + versi_('data') + '_' + uid + '_' + req.action + '_' + new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    var hit = CacheX.get(kunci); if (hit) { hit.cached = true; return hit; }
  }
  var res = KL.handle(req);
  if (kunci && res.ok) CacheX.put(kunci, res, 300);
  return res;
}

/* ---------- Script Properties ---------- */
var _PROP = null;
function prop_(k) { if (!_PROP) _PROP = PropertiesService.getScriptProperties().getProperties(); return _PROP[k] || ''; }
function samar_(k) { var v = prop_(k); return !v ? '' : v.length <= 8 ? '••••••' : v.slice(0, 4) + '••••••' + v.slice(-3); }
function setProps_(o) { PropertiesService.getScriptProperties().setProperties(o); if (_PROP) Object.keys(o).forEach(function (k) { _PROP[k] = String(o[k]); }); }

/* ---------- cache bernilai besar + versi ---------- */
var CacheX = {
  SZ: 90000,
  get: function (key) {
    try {
      var c = CacheService.getScriptCache(), h = c.get(key); if (h == null) return null;
      if (h.indexOf('__n:') !== 0) return JSON.parse(h);
      var n = +h.slice(4), ks = []; for (var i = 0; i < n; i++) ks.push(key + '#' + i);
      var m = c.getAll(ks), s = ''; for (var j = 0; j < n; j++) { if (m[ks[j]] == null) return null; s += m[ks[j]]; }
      return JSON.parse(s);
    } catch (e) { return null; }
  },
  put: function (key, val, ttl) {
    try {
      var s = JSON.stringify(val), c = CacheService.getScriptCache(); if (s.length <= this.SZ) return c.put(key, s, ttl);
      var n = Math.ceil(s.length / this.SZ); if (n > 30) return; var m = {};
      for (var i = 0; i < n; i++) m[key + '#' + i] = s.substr(i * this.SZ, this.SZ);
      c.putAll(m, ttl); c.put(key, '__n:' + n, ttl);
    } catch (e) { }
  }
};
var _VERS = null;
function versi_(l) {
  var c = CacheService.getScriptCache(); if (!_VERS) _VERS = JSON.parse(c.get('vers') || '{}');
  if (!_VERS[l]) { _VERS[l] = Utilities.getUuid().slice(0, 8); c.put('vers', JSON.stringify(_VERS), 21600); }
  return _VERS[l];
}
function naikkanVersi_(daftar) {
  var c = CacheService.getScriptCache(); _VERS = JSON.parse(c.get('vers') || '{}');
  daftar.forEach(function (s) { _VERS[s] = Utilities.getUuid().slice(0, 8); }); c.put('vers', JSON.stringify(_VERS), 21600);
}
/** Jalankan setelah mengedit Sheets secara langsung, supaya perubahan langsung terbaca. */
function bersihkanCache() { CacheService.getScriptCache().remove('vers'); _VERS = null; }

/* ---------- mesin data: satu tab dibaca sekali, ditulis per blok ---------- */
var _SS = null, _DB = {}, _PEND = {};
function sheet_(t) { if (!_SS) _SS = SpreadsheetApp.openById(prop_('SPREADSHEET_ID')); var s = _SS.getSheetByName(t); if (!s) throw new Error('Tab ' + t + ' tidak ada. Jalankan siapkan().'); return s; }
function nilai_(v) { return v instanceof Date ? (v.getHours() + v.getMinutes() ? v.toISOString() : Utilities.formatDate(v, 'Asia/Jakarta', 'yyyy-MM-dd')) : v; }
function muat_(t) {
  if (_DB[t]) return _DB[t];
  var k = 't_' + t + '_' + versi_('tab_' + t), hit = CacheX.get(k);
  if (!hit) {
    var s = sheet_(t), n = s.getLastRow(), head = TAB[t];
    var v = n > 1 ? s.getRange(2, 1, n - 1, head.length).getValues() : [];
    hit = v.map(function (r) { var o = {}; head.forEach(function (h, j) { o[h] = nilai_(r[j]); }); return o; });
    CacheX.put(k, hit, 3600);
  }
  return (_DB[t] = { rows: hit, n0: hit.length });
}
function sel_(v) { if (v == null) return ''; if (typeof v === 'string' && /^[=+\-@]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v)) return "'" + v; return v; }
var DB = {
  all: function (t) { return muat_(t).rows.filter(function (r) { return r.id !== ''; }); },
  get: function (t, id) { return muat_(t).rows.filter(function (r) { return String(r.id) === String(id); })[0] || null; },
  insert: function (t, rows) { var d = muat_(t), p = _PEND[t] = _PEND[t] || { tambah: [], ubah: {} }; rows.forEach(function (r) { d.rows.push(r); p.tambah.push(r); }); },
  update: function (t, id, patch) {
    var d = muat_(t), i = -1; d.rows.some(function (r, j) { if (String(r.id) === String(id)) { i = j; return true; } }); if (i < 0) throw new Error('Baris ' + id + ' tidak ada di ' + t);
    Object.keys(patch).forEach(function (k) { d.rows[i][k] = patch[k]; });
    var p = _PEND[t] = _PEND[t] || { tambah: [], ubah: {} }; if (i < d.n0) p.ubah[i] = 1;
  }
};
function flush_() {
  var tab = Object.keys(_PEND); if (!tab.length) return;
  tab.forEach(function (t) {
    var p = _PEND[t], d = _DB[t], s = sheet_(t), head = TAB[t], baris = function (r) { return head.map(function (h) { return sel_(r[h]); }); };
    var x = Object.keys(p.ubah).map(Number).sort(function (a, b) { return a - b; });
    for (var i = 0; i < x.length; i++) { var a = x[i], b = a; while (i + 1 < x.length && x[i + 1] === b + 1) b = x[++i]; s.getRange(a + 2, 1, b - a + 1, head.length).setValues(d.rows.slice(a, b + 1).map(baris)); }
    if (p.tambah.length) {
      var mulai = d.n0 + 2, perlu = mulai + p.tambah.length - 1, maks = s.getMaxRows(); if (perlu > maks) s.insertRowsAfter(maks, perlu - maks + 500);
      s.getRange(mulai, 1, p.tambah.length, head.length).setValues(p.tambah.map(baris)); d.n0 = d.rows.length;
    }
  });
  SpreadsheetApp.flush();
  naikkanVersi_(tab.map(function (t) { return 'tab_' + t; }).concat('data'));
  tab.forEach(function (t) { CacheX.put('t_' + t + '_' + versi_('tab_' + t), _DB[t].rows, 3600); });
  _PEND = {};
}
function kunci_(fn) {
  var l = LockService.getScriptLock(); if (!l.tryLock(20000)) throw KL.galat('SERVER_BUSY', 'Server sedang sibuk. Mencoba ulang.');
  try { _DB = {}; _VERS = null; var r = fn(); flush_(); return r; } catch (e) { _PEND = {}; _DB = {}; throw e; } finally { l.releaseLock(); }
}

/* ---------- adaptor untuk Logika.gs ---------- */
function acak_(n, huruf) { huruf = huruf || 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; var s = ''; while (s.length < n) Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid()).forEach(function (b) { b &= 255; if (s.length < n && b < 256 - 256 % huruf.length) s += huruf[b % huruf.length]; }); return s; }
function hash_(sandi, salt) { var h = String(sandi) + prop_('PEPPER'); for (var i = 0; i < 300; i++) h = Utilities.base64Encode(Utilities.computeHmacSha256Signature(h + salt, salt)); return h; }
function web64_(b) { return Utilities.base64EncodeWebSafe(b).replace(/=+$/, ''); }
function folder_() { return DriveApp.getFolderById(prop_('FOLDER_ID')); }
function pasangEnv_() {
  if (KL.env) return;
  KL.env = {
    db: DB, lock: kunci_, now: function () { return Date.now(); }, uuid: function () { return Utilities.getUuid(); },
    acak: function (n) { return acak_(n); }, pin: function () { return acak_(6, '0123456789'); }, prop: prop_, hash: hash_,
    hmac: function (s) { return web64_(Utilities.computeHmacSha256Signature(s, prop_('SESSION_SECRET'))); },
    sama: function (a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; },
    b64: function (s) { return web64_(Utilities.newBlob(s).getBytes()); },
    b64baca: function (s) { while (s.length % 4) s += '='; return Utilities.newBlob(Utilities.base64DecodeWebSafe(s)).getDataAsString(); },
    /* tanpa ttl: baca hitungan. dengan ttl: tambah satu, kembalikan nilai sebelumnya */
    hitung: function (k, ttl) { var c = CacheService.getScriptCache(), n = +c.get('n_' + k) || 0; if (ttl) c.put('n_' + k, String(n + 1), ttl); return n; },
    hapusHitung: function (k) { CacheService.getScriptCache().remove('n_' + k); },
    catat: function (e) { console.error(e && e.stack || e); },
    samar: samar_, simpanRahasia: function (k, v) { var o = {}; o[k] = v; setProps_(o); naikkanVersi_(['data']); },
    kirim: kirim_, gerbang: GERBANG, terbitkan: terbitkan_,
    berkas: {
      simpan: function (b64, tipe, nama, publik) {
        if (b64.length > 30 * 1048576) throw KL.galat('VALIDATION', 'Berkas terlalu besar.');
        var f = folder_().createFile(Utilities.newBlob(Utilities.base64Decode(b64), tipe, nama + '-' + Utilities.getUuid().slice(0, 8)));
        if (publik) f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);   // pemutar video Drive membutuhkannya
        return f.getId();
      },
      ambil: function (id) { try { return 'data:image/jpeg;base64,' + Utilities.base64Encode(DriveApp.getFileById(id).getBlob().getBytes()); } catch (e) { return ''; } },
      video: function (id) { return { drive: id }; },
      hapus: function (id) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { } }
    }
  };
}

/* ---------- WhatsApp (Fonnte) dan email (Gmail). Hanya dipanggil dari antrean, tidak pernah saat pembeli menunggu ---------- */
function kirim_(daftar) {
  var hasil = daftar.map(function () { return null; }), minta = [], urut = [], token = prop_('FONNTE_TOKEN');
  daftar.forEach(function (x, i) {
    if (x.kanal === 'email') { try { MailApp.sendEmail({ to: x.tujuan, subject: x.subjek || 'Keetha Chocolate', body: x.pesan, name: 'Website Keetha' }); hasil[i] = { ok: true }; } catch (e) { hasil[i] = { ok: false, galat: e.message }; } return; }
    if (!token) { hasil[i] = { ok: false, galat: 'Token Fonnte belum diisi.' }; return; }
    urut.push(i); minta.push({ url: 'https://api.fonnte.com/send', method: 'post', headers: { Authorization: token }, payload: { target: String(x.tujuan), message: x.pesan, countryCode: '62' }, muteHttpExceptions: true });
  });
  if (minta.length) {
    var balas; try { balas = UrlFetchApp.fetchAll(minta); } catch (e) { urut.forEach(function (i) { hasil[i] = { ok: false, galat: 'Fonnte tidak terjangkau.' }; }); return hasil; }
    balas.forEach(function (b, j) { var o = {}; try { o = JSON.parse(b.getContentText()); } catch (e) { } var ok = o.status === true || o.status === 'true'; hasil[urut[j]] = { ok: ok, galat: ok ? '' : 'Fonnte: ' + (o.reason || o.detail || 'HTTP ' + b.getResponseCode()) }; });
  }
  return hasil;
}

/* ---------- QRIS dinamis lewat Midtrans (opsional, butuh akun merchant) ---------- */
function midtrans_(jalur, produksi, isi) {
  var o = { method: isi ? 'post' : 'get', contentType: 'application/json', headers: { Accept: 'application/json', Authorization: 'Basic ' + Utilities.base64Encode(prop_('MIDTRANS_KEY') + ':') }, muteHttpExceptions: true };
  if (isi) o.payload = JSON.stringify(isi);
  try { return JSON.parse(UrlFetchApp.fetch((produksi ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com') + '/v2/' + jalur, o).getContentText()); } catch (e) { console.error(e); return {}; }
}
var GERBANG = {
  buat: function (order, total, bayar) {
    var menit = Math.max(15, Math.min(60, (Number(bayar.batasJam) || 1) * 60)), r = midtrans_('charge', bayar.produksi, { payment_type: 'qris', transaction_details: { order_id: order, gross_amount: Math.round(total) }, custom_expiry: { expiry_duration: menit, unit: 'minute' } });
    if (String(r.status_code) !== '201') { console.error('Midtrans ' + r.status_code + ' ' + r.status_message); throw KL.galat('GERBANG', 'QR belum bisa dibuat. Coba lagi, atau pilih bayar tunai di outlet.'); }
    var g = (r.actions || []).filter(function (a) { return a.name === 'generate-qr-code'; })[0];
    return { order: order, isi: r.qr_string || '', gambar: g ? g.url : '', habis: new Date(Date.now() + (menit - 1) * 6e4).toISOString() };
  },
  status: function (order, produksi, total) { var r = midtrans_(encodeURIComponent(order) + '/status', produksi); return r.transaction_status === 'settlement' && Math.round(Number(r.gross_amount)) === Math.round(total) ? 'lunas' : 'tunggu'; },
  tes: function (produksi) { if (!prop_('MIDTRANS_KEY')) return { ok: false, pesan: 'Server Key belum diisi.' }; var k = String(midtrans_('tes-' + Date.now() + '/status', produksi).status_code); return k === '404' ? { ok: true, pesan: 'Server Key diterima Midtrans.' } : { ok: false, pesan: k === '401' ? 'Server Key ditolak. Pastikan kuncinya sesuai mode sandbox atau produksi.' : 'Midtrans tidak memberi balasan yang dikenali.' }; }
};

/* ---------- menulis ulang judul, deskripsi, domain, sitemap di repo GitHub, dalam satu commit ---------- */
function github_(jalur, isi, metode) {
  var r = UrlFetchApp.fetch('https://api.github.com/repos/' + jalur, github0_(isi, metode)), k = r.getResponseCode();
  if (k >= 300) throw KL.galat('GITHUB', k === 401 || k === 403 ? 'Token GitHub ditolak. Pastikan izinnya Contents: Read and write untuk repo ini.' : k === 404 ? 'Repo atau cabang tidak ditemukan, atau token tidak punya akses.' : 'GitHub menolak permintaan (' + k + ').');
  return JSON.parse(r.getContentText());
}
function github0_(isi, metode) { var o = { method: metode || (isi ? 'post' : 'get'), headers: { Authorization: 'Bearer ' + prop_('GITHUB_TOKEN'), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, muteHttpExceptions: true }; if (isi) { o.contentType = 'application/json'; o.payload = JSON.stringify(isi); } return o; }
function terbitkan_(seo) {
  var repo = seo.repo, cabang = encodeURIComponent(seo.cabang), kepala = github_(repo + '/git/ref/heads/' + cabang).object.sha, pohon = github_(repo + '/git/commits/' + kepala).tree.sha, ubah = [];
  var balas = UrlFetchApp.fetchAll(KL.BERKAS_SEO.map(function (f) { var o = github0_(); o.url = 'https://api.github.com/repos/' + repo + '/contents/' + f + '?ref=' + cabang; o.headers.Accept = 'application/vnd.github.raw+json'; return o; }));
  balas.forEach(function (b, i) { if (b.getResponseCode() !== 200) return; var lama = b.getContentText('UTF-8'), baru = KL.seoTerapkan(KL.BERKAS_SEO[i], lama, seo); if (baru !== lama) ubah.push({ path: KL.BERKAS_SEO[i], isi: baru }); });
  if (balas[0].getResponseCode() !== 200) throw KL.galat('GITHUB', 'index.html tidak ada di akar repo. Unggah isi folder website ke akar repo dulu.');
  var lain = KL.seoBerkas(seo); Object.keys(lain).forEach(function (f) { ubah.push({ path: f, isi: lain[f] }); });
  var t = github_(repo + '/git/trees', { base_tree: pohon, tree: ubah.map(function (x) { return { path: x.path, mode: '100644', type: 'blob', content: x.isi }; }) }); if (t.sha === pohon) return 0;
  var c = github_(repo + '/git/commits', { message: 'SEO: perbarui judul, deskripsi, dan sitemap dari portal admin', tree: t.sha, parents: [kepala] });
  github_(repo + '/git/refs/heads/' + cabang, { sha: c.sha }, 'patch'); return ubah.length;
}

/* ---------- pemicu ---------- */
function harian() { pasangEnv_(); console.log('Berkas dihapus: ' + KL.bersihkan()); ['ANTRIAN', 'PEMBERITAHUAN'].forEach(pangkas_); }
function berkala() { pasangEnv_(); KL.berkala(); }
/* riwayat kabar cukup 500 baris terakhir */
function pangkas_(t) { var l = LockService.getScriptLock(); if (!l.tryLock(20000)) return; try { var s = sheet_(t), n = s.getLastRow() - 1; if (n > 1000) { s.deleteRows(2, n - 500); _DB = {}; naikkanVersi_(['tab_' + t, 'data']); } } finally { l.releaseLock(); } }
function hangatkan() { pasangEnv_(); Object.keys(TAB).forEach(muat_); }

/* ---------- pemasangan: aman dijalankan berulang ---------- */
function siapkan() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), baru = {};
  baru.SPREADSHEET_ID = ss.getId();
  if (!prop_('SESSION_SECRET')) baru.SESSION_SECRET = acak_(64);
  if (!prop_('PEPPER')) baru.PEPPER = acak_(32);
  if (!prop_('FOLDER_ID')) baru.FOLDER_ID = DriveApp.createFolder('Keetha Memories').getId();
  setProps_(baru);
  Object.keys(TAB).forEach(function (t) {
    var lama = ss.getSheetByName(t);
    if (lama) {                                                // versi lama: tambahkan kolom baru di kanan, data tidak disentuh
      var kini = lama.getLastColumn(), kurang = TAB[t].length - kini; if (kurang <= 0) return;
      if (lama.getMaxColumns() < TAB[t].length) lama.insertColumnsAfter(lama.getMaxColumns(), TAB[t].length - lama.getMaxColumns());
      lama.getRange(1, kini + 1, lama.getMaxRows(), kurang).setNumberFormat('@'); lama.getRange(1, kini + 1, 1, kurang).setValues([TAB[t].slice(kini)]).setFontWeight('bold').setBackground('#4a1520').setFontColor('#e0b768'); return;
    }
    var s = ss.insertSheet(t); s.getRange(1, 1, s.getMaxRows(), TAB[t].length).setNumberFormat('@');   // teks: angka 0 dan 62 di depan tetap utuh
    s.getRange(1, 1, 1, TAB[t].length).setValues([TAB[t]]).setFontWeight('bold').setBackground('#4a1520').setFontColor('#e0b768'); s.setFrozenRows(1);
  });
  ScriptApp.getProjectTriggers().forEach(function (x) { if (['harian', 'hangatkan', 'berkala'].indexOf(x.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(x); });
  ScriptApp.newTrigger('harian').timeBased().everyDays(1).atHour(2).create();
  ScriptApp.newTrigger('hangatkan').timeBased().everyMinutes(10).create();
  ScriptApp.newTrigger('berkala').timeBased().everyMinutes(5).create();   // cadangan antrean kabar, batas bayar, cek Midtrans
  bersihkanCache();
  if (!prop_('ADMIN_HASH')) gantiSandiAdmin(); else console.log('Siap. Sandi admin tidak berubah.');
}
/** Membuat sandi admin baru dan mengakhiri semua sesi admin. Sandi hanya tampil sekali di log ini. */
function gantiSandiAdmin() {
  var sandi = acak_(12, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'), salt = acak_(20);
  setProps_({ ADMIN_SALT: salt, ADMIN_HASH: hash_(sandi, salt), ADMIN_VER: acak_(8) });
  console.log('KATA SANDI ADMIN (catat sekarang): ' + sandi);
}
