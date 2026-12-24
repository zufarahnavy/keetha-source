/* MODE CONTOH: data hanya ada di browser ini, dipakai selama GAS_URL kosong. Aturannya sama persis dengan server (logika.js). */
(() => {
  const KUNCI = 'keetha-contoh-3', JAM = 36e5, HARI = 864e5;
  let D, berkas = {}, idb;
  const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(D)); } catch (e) {} };
  const buka = () => new Promise(ok => { try { const r = indexedDB.open('keetha-contoh', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } });
  const idbTulis = (id, v) => { try { const s = idb && idb.transaction('f', 'readwrite').objectStore('f'); s && (v == null ? s.delete(id) : s.put(v, id)); } catch (e) {} };
  const acak = (n, h = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789') => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => h[x % h.length]).join('');
  const rangkum = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }; /* bukan kriptografi: hanya untuk contoh */
  const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const hitung = {};
  /* QRIS rekaan: susunannya benar, tapi merchant dan nomornya tidak ada, jadi tidak bisa dibayar */
  const QRIS = '00020101021126680016ID.CO.CONTOH.WWW01180000000000000000000215ID00000000000000303UMI5204544153033605802ID5913KEETHA CONTOH6006JEMBER6105681116304';
  const crc = t => { let c = 0xFFFF; for (const h of t) { c ^= h.charCodeAt(0) << 8; for (let j = 0; j < 8; j++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xFFFF; } return ('000' + c.toString(16).toUpperCase()).slice(-4); };
  const TABEL = ['PELANGGAN', 'PESANAN', 'UCAPAN', 'POIN', 'TUKAR', 'KONTAK', 'PEMBERITAHUAN', 'ANTRIAN', 'PENGATURAN'];
  const env = {
    db: {
      all: t => D[t], get: (t, id) => D[t].find(r => String(r.id) === String(id)) || null,
      insert: (t, r) => { D[t].push(...r); }, update: (t, id, p) => { Object.assign(D[t].find(r => String(r.id) === String(id)), p); }
    },
    lock: fn => { const r = fn(); simpan(); return r; }, now: () => Date.now(), uuid: () => acak(16), acak: n => acak(n), pin: () => acak(6, '0123456789'),
    prop: k => D.PROP[k] || '', hash: (a, b) => rangkum(a + '|' + b), hmac: s => rangkum(s + D.PROP.S), sama: (a, b) => a === b,
    b64, b64baca: s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))),
    hitung: (k, ttl) => { const n = hitung[k] || 0; if (ttl) hitung[k] = n + 1; return n; }, hapusHitung: k => { delete hitung[k]; }, catat: e => console.error(e),
    /* di mode contoh kunci rahasia TIDAK disimpan, hanya bentuk samarannya; pesan juga tidak benar-benar dikirim */
    samar: k => D.PROP[k] || '', simpanRahasia: (k, v) => { D.PROP[k] = !v ? '' : v.length <= 8 ? '••••••' : v.slice(0, 4) + '••••••' + v.slice(-3); simpan(); },
    kirim: a => a.map(() => ({ ok: true, status: 'contoh' })),
    gerbang: { buat: o => ({ order: o, isi: QRIS + crc(QRIS), gambar: '', habis: new Date(Date.now() + 36e5).toISOString() }), status: () => 'tunggu', tes: () => ({ ok: false, pesan: 'Mode contoh: Midtrans baru bisa dites setelah server terpasang.' }) },
    terbitkan: () => { throw KL.galat('CONTOH', 'Mode contoh: penerbitan ke GitHub baru jalan setelah server terpasang. Pakai tombol unduh ZIP.'); },
    berkas: {
      simpan: (b, tipe) => { const id = 'F' + acak(10), v = `data:${tipe};base64,${b}`; berkas[id] = v; idbTulis(id, v); return id; },
      ambil: id => String(id).startsWith('img/') ? (document.documentElement.dataset.akar || '') + id : berkas[id] || '',
      video: id => ({ url: berkas[id] || '' }), hapus: id => { delete berkas[id]; idbTulis(id, null); }
    }
  };
  /* data contoh: nomor 0812-0000-000x adalah nomor rekaan */
  const isiAwal = () => {
    const kini = Date.now(), iso = h => new Date(kini - h * HARI).toISOString(), tgl = h => new Date(kini + 7 * JAM + h * HARI).toISOString().slice(0, 10), S = 'contoh';
    const org = (n, wa, nama, h) => ({ id: 'P' + wa, wa, nama, salt: S, hash: rangkum('123456|' + S), ver: 1, gantiPin: '0', status: 'aktif', dibuat: iso(h), asal: '' });
    const pes = (no, wa, nama, h, item, kartu, terpakai, total, status, x = {}) => ({ id: 'KT-CONTOH-' + no, dibuat: iso(h), wa, nama, item: JSON.stringify(item), kartu, terpakai, total, ambil: 'Ambil di outlet Jember', catatan: '', status, lunasPada: '', poin: status === 'lunas' ? Math.floor(total / 10000) : 0, sumber: 'web', subtotal: total, diskon: 0, voucher: '', potongan: 0, metode: 'qris', kunci: acak(16), kadaluarsa: status === 'baru' ? iso(h - 1) : '', klaimBayar: '', bukti: '', gerbang: '', ...x });
    const uc = (id, pesananId, wa, untuk, waP, dari, template, m, foto, pesan, dibuka, h) => ({ id, pesananId, wa, untuk, waPenerima: waP, dari, pesan, template, mulai: tgl(m), akhir: tgl(m + 29), foto, video: '', status: 'aktif', dibuka, pertamaDibuka: '', dibuat: iso(h), diubah: '' });
    const ko = (wa, nama, peran, h, izin = '') => ({ id: wa, wa, nama, pengirim: /p/.test(peran) ? '1' : '', penerima: /t/.test(peran) ? '1' : '', pertama: iso(h), terakhir: iso(h), izin, izinPada: izin ? iso(h) : '', catatan: '' });
    const A = '6281200000001', B = '6281200000003', C = '6281200000004', E = '6281200000006';
    D = {
      PROP: { ADMIN_SALT: S, ADMIN_HASH: rangkum('keetha-contoh|' + S), ADMIN_VER: '1', S: acak(20) },
      PENGATURAN: [{ id: 'bayar', nilai: JSON.stringify({ qrisIsi: QRIS + crc(QRIS), qrisNama: 'KEETHA CONTOH' }) }, { id: 'notif', nilai: JSON.stringify({ nomor: ['6281200000009'], surel: ['admin@contoh.id'] }) }], TUKAR: [],
      PELANGGAN: [org(1, A, 'Dimas', 74), org(2, B, 'Sinta', 20)],
      PESANAN: [pes(1, A, 'Dimas', 74, { dark: 2, matcha: 1 }, 1, 1, 330000, 'lunas'), pes(2, A, 'Dimas', 33, { hazelnut: 1 }, 1, 1, 135000, 'lunas'), pes(3, A, 'Dimas', 3, { dark: 1, caramel: 1 }, 2, 1, 240000, 'lunas', { metode: 'tunai' }), pes(4, B, 'Sinta', 20, { matcha: 3 }, 1, 1, 400000, 'lunas'), pes(5, C, 'Bagas', .1, { dark: 1 }, 1, 0, 105000, 'baru', { catatan: 'Diambil Sabtu sore', klaimBayar: iso(.05) }), pes(6, E, 'Laras', .02, { caramel: 2 }, 0, 0, 250000, 'baru', { metode: 'tunai' })],
      UCAPAN: [
        uc('UCONTOH1', 'KT-CONTOH-3', A, 'Rani', '6281200000002', 'Dimas', 'ulang-tahun', -2, 'img/hadiah-1024.webp', 'Cokelatnya mungkin habis malam ini, tapi cerita kita masih panjang.\n\nTerima kasih sudah selalu sabar menungguku pulang.', 3, 3),
        uc('UCONTOH2', 'KT-CONTOH-2', A, 'Rani', '6281200000002', 'Dimas', 'cinta', -32, '', 'Setahun bersamamu terasa sebentar. Semoga masih banyak tahun berikutnya.', 5, 33),
        uc('UCONTOH3', 'KT-CONTOH-1', A, 'Ibu', '6281200000005', 'Dimas', 'terima-kasih', -73, '', 'Terima kasih untuk semua doa Ibu.', 2, 74),
        uc('UCONTOH4', 'KT-CONTOH-4', B, 'Rani', '6281200000002', 'Sinta', 'selamat', -6, '', 'Akhirnya wisuda juga! Bangga sekali sama kamu, Ran.', 1, 7)],
      POIN: [[A, 33, 'KT-CONTOH-1', 74], [A, 13, 'KT-CONTOH-2', 33], [A, 24, 'KT-CONTOH-3', 3], [B, 40, 'KT-CONTOH-4', 20]].map(([wa, n, ref, h], i) => ({ id: 'I' + i, wa, waktu: iso(h), jumlah: n, jenis: 'belanja', ket: 'Pembelian ' + ref, ref, status: 'masuk', hangus: '', batasKlaim: '' })),
      KONTAK: [ko('6281200000005', 'Ibu', 't', 74), ko(B, 'Sinta', 'p', 20, 'ya'), ko('6281200000002', 'Rani', 't', 3, 'ya'), ko(A, 'Dimas', 'p', 3, 'ya'), ko(C, 'Bagas', 'p', .1), ko(E, 'Laras', 'p', .02)],
      PEMBERITAHUAN: [
        { id: 'N1', waktu: iso(.1), jenis: 'pesanan', judul: 'Pesanan baru KT-CONTOH-5', isi: 'Bagas (081200000004)\nDark x 1, Kartu Memories x 1\nTotal Rp 105.000, bayar QRIS', ref: 'KT-CONTOH-5', dibaca: '1' },
        { id: 'N2', waktu: iso(.05), jenis: 'bayar', judul: 'Cek pembayaran KT-CONTOH-5', isi: 'Bagas (081200000004) mengaku sudah membayar Rp 105.000.\nCocokkan dengan mutasi QRIS, lalu tandai lunas.', ref: 'KT-CONTOH-5', dibaca: '' },
        { id: 'N3', waktu: iso(.02), jenis: 'pesanan', judul: 'Pesanan baru KT-CONTOH-6', isi: 'Laras (081200000006)\nCaramel x 2\nTotal Rp 250.000, bayar tunai di outlet', ref: 'KT-CONTOH-6', dibaca: '' }], ANTRIAN: []
    };
    simpan();
  };
  window.KeethaContoh = {
    async siap() {
      KL.env = env; try { D = JSON.parse(localStorage.getItem(KUNCI)); } catch (e) {} if (!D || TABEL.some(t => !D[t])) isiAwal();
      idb = await buka(); if (idb) await new Promise(ok => { const r = idb.transaction('f').objectStore('f').openCursor(); r.onsuccess = () => { const c = r.result; if (c) { berkas[c.key] = c.value; c.continue(); } else ok(); }; r.onerror = ok; });
      KL.bersihkan(); KL.berkala();
    },
    jalan(req) {
      try { D = JSON.parse(localStorage.getItem(KUNCI)) || D; } catch (e) {}   /* tab lain mungkin baru menulis */
      const p = { ...req.payload }, ss = p._sesudah; delete p._sesudah;
      const r = JSON.parse(JSON.stringify(KL.handle({ ...req, payload: p })));
      if (r.ok && ss) { const token = r.data && r.data.token || req.token; r.sesudah = ss.map(([action, payload]) => JSON.parse(JSON.stringify(KL.handle({ action, token, payload })))); }
      return r;
    },
    async hapus() { try { localStorage.removeItem(KUNCI); } catch (e) {} Object.keys(berkas).forEach(id => idbTulis(id, null)); }
  };
})();
