/* Pintu tunggal ke server. GAS_URL kosong = mode contoh: aturan yang sama jalan di browser ini saja. */
(() => {
  const K = window.KEETHA, akar = document.documentElement.dataset.akar || '';
  const BACA = /^(info\.publik|kenangan\.cari|akun\.data|ucapan\.isi|admin\.data|admin\.ucapan\.isi|admin\.bukti|bayar\.lihat|voucher\.cek|notif\.kuras)$/;
  const jeda = ms => new Promise(r => setTimeout(r, ms));
  const muatSkrip = s => new Promise((ok, no) => { const e = document.createElement('script'); e.src = akar + s; e.onload = ok; e.onerror = no; document.head.append(e); });
  let contohSiap;
  class GalatApi extends Error { constructor(e = {}) { super(e.message || 'Terjadi kesalahan.'); this.code = e.code || 'SERVER'; this.fields = e.fields || {}; } }
  const API = window.API = {
    contoh: !K.GAS_URL, token: '', Galat: GalatApi,
    /** panggil('aksi', {...}, { sesudah: [['akun.data', {}]] }) */
    async panggil(action, payload = {}, o = {}) {
      const req = { action, token: API.token, payload: o.sesudah ? { ...payload, _sesudah: o.sesudah } : payload };
      const r = API.contoh ? await API._contoh(req) : await API._kirim(req, 0);
      if (!r.ok) throw new GalatApi(r.error);
      return o.sesudah ? { data: r.data, sesudah: r.sesudah || [] } : r.data;
    },
    async _kirim(req, coba) {
      const c = new AbortController(), t = setTimeout(() => c.abort(), req.payload.video ? 240000 : 45000);
      let r;
      try { const x = await fetch(K.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), signal: c.signal }); r = JSON.parse(await x.text()); }
      catch (e) { if (BACA.test(req.action) && coba < 2) { await jeda(600 * (coba + 1)); return API._kirim(req, coba + 1); } throw new GalatApi({ code: 'JARINGAN', message: 'Tidak dapat terhubung.' }); }
      finally { clearTimeout(t); }
      if (!r.ok && r.error && r.error.code === 'SERVER_BUSY' && coba < 3) { await jeda(800 * (coba + 1)); return API._kirim(req, coba + 1); }
      return r;
    },
    async _contoh(req) {
      await (contohSiap ||= (window.KL ? Promise.resolve() : muatSkrip('js/logika.js')).then(() => muatSkrip('js/demo.js')).then(() => window.KeethaContoh.siap()));
      await jeda(220); return window.KeethaContoh.jalan(req);
    },
    async ulangContoh() { await API.panggil('info.publik'); await window.KeethaContoh.hapus(); location.reload(); },
    hangatkan() { if (!API.contoh) fetch(K.GAS_URL + '?w=1', { mode: 'no-cors' }).catch(() => {}); }
  };
})();
