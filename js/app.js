/* Menu, keranjang, animasi masuk, peta, QR contoh. Teks ditulis t('Indonesia', 'English'). */
(() => {
  const K = window.KEETHA, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const akar = document.documentElement.dataset.akar || '', EN = document.documentElement.lang === 'en', t = (id, en) => EN ? en : id;
  const rp = n => 'Rp ' + n.toLocaleString('id-ID');
  const aman = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const simpan = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const wa = teks => `https://wa.me/${K.WA}?text=${encodeURIComponent(teks)}`;
  const alamat = () => (K.SITE_URL || new URL(akar || './', location.href.split('#')[0]).href).replace(/\/$/, '');
  window.KeethaAlat = { rp, aman, simpan, baca, wa, alamat, akar, t };
  /* api.js dimuat hanya saat dibutuhkan */
  let apiSiap; const api = () => apiSiap ||= new Promise((ok, no) => { if (window.API) return ok(window.API); const e = document.createElement('script'); e.src = akar + 'js/api.js'; e.onload = () => ok(window.API); e.onerror = no; document.body.append(e); });
  /* halaman penerima ikut bahasa terakhir yang dipilih pengunjung */
  if (document.querySelector('.atas')) try { localStorage.setItem('keetha-bahasa', EN ? 'en' : 'id'); } catch (e) {}

  /* menu HP */
  const atas = $('.atas'), tMenu = $('.buka-menu');
  const menu = buka => { atas.classList.toggle('menu-buka', buka); tMenu.setAttribute('aria-expanded', buka); };
  if (tMenu) {
    tMenu.onclick = () => menu(!atas.classList.contains('menu-buka'));
    $$('.nav a').forEach(a => a.addEventListener('click', () => menu(false)));
    addEventListener('keydown', e => e.key === 'Escape' && menu(false));
  }

  /* tautan WhatsApp & harga dari config.js */
  $$('[data-wa]').forEach(a => { a.href = wa(a.dataset.wa || t('Halo Keetha, saya ingin bertanya.', 'Hello Keetha, I have a question.')); });
  const pasangHarga = () => {
    $$('[data-harga]').forEach(e => { const p = K.PRODUK[e.dataset.harga]; if (p) e.textContent = rp(p.harga); });
    $$('[data-termurah]').forEach(e => { e.textContent = rp(Math.min(...Object.values(K.PRODUK).map(p => p.harga))); });
  };
  pasangHarga();
  /* harga, diskon, dan cara bayar terbaru dari portal admin, diambil di latar */
  let info = null, infoSiap, gambarLaci = () => {};
  const sampai = d => new Intl.DateTimeFormat(EN ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'));
  const muatInfo = () => infoSiap ||= api().then(a => a.panggil('info.publik')).then(d => {
    info = d; Object.keys(d.harga).forEach(k => { if (K.PRODUK[k]) K.PRODUK[k].harga = d.harga[k]; }); K.HARGA_KARTU = d.hargaKartu; pasangHarga(); gambarLaci();
    $$('[data-info]').forEach(e => { const k = e.dataset.info, v = d[k]; if (v != null) e.textContent = k === 'hargaKartu' && !v ? t('gratis', 'free') : /rupiah|harga/.test(k) ? rp(v) : v; });
    $$('[data-poin]').forEach(e => { e.hidden = d.poinAktif === false; });
    const x = d.diskon; $$('[data-promo]').forEach(e => { e.hidden = !x; if (x) e.textContent = (x.jenis === 'persen' ? t(`Potongan ${x.nilai}% `, `${x.nilai}% off `) : t(`Potongan ${rp(x.nilai)} `, `${rp(x.nilai)} off `)) + t('untuk pesanan lewat website', 'when you order on this website') + (x.minBelanja ? t(`, minimal belanja ${rp(x.minBelanja)}`, `, minimum spend ${rp(x.minBelanja)}`) : '') + (x.akhir ? t(`, sampai ${sampai(x.akhir)}`, `, until ${sampai(x.akhir)}`) : '') + '.'; });
    return d;
  }).catch(() => { infoSiap = null; });
  let adaContoh; try { adaContoh = localStorage.getItem('keetha-contoh-3'); } catch (e) {}
  if ((K.GAS_URL || adaContoh) && $('[data-harga],[data-info]')) (window.requestIdleCallback || setTimeout)(muatInfo);

  /* urutan muncul dalam satu kelompok */
  $$('.produk,.langkah,.artikel,.siklus ol,.nav').forEach(g => [...g.children].forEach((x, i) => x.style.setProperty('--n', i)));

  /* muncul saat digulir */
  const pantau = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('tampak'); pantau.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  $$('.muncul,.poros').forEach(e => pantau.observe(e));

  /* keranjang */
  const laci = $('#laci');
  if (laci) {
    let isi = baca('keetha-keranjang', {});
    Object.keys(isi).forEach(k => { if (!K.PRODUK[k] || !(isi[k] > 0)) delete isi[k]; });
    /* hitungan yang sama dengan server; server tetap menghitung ulang saat pesanan masuk */
    const biaya = () => {
      const c = Object.entries(isi).reduce((a, [k, n]) => a + K.PRODUK[k].harga * n, 0), b = kartu * (K.HARGA_KARTU || 0), d = info && info.diskon, dasar = c + (d && d.kartu ? b : 0); let dis = 0;
      if (d && c >= d.minBelanja) { dis = d.jenis === 'rupiah' ? d.nilai : Math.round(dasar * d.nilai / 100); if (d.maks) dis = Math.min(dis, d.maks); dis = Math.min(dis, dasar); }
      const pot = voucher ? Math.min(voucher.nilai, c + b - dis) : 0; return { sub: c + b, dis, pot, total: c + b - dis - pot };
    };
    const total = () => biaya().total;
    const jumlah = () => Object.values(isi).reduce((a, n) => a + n, 0);
    let kartu = Math.max(0, Math.min(20, +baca('keetha-kartu', 0) || 0)), voucher = null, metode = '';

    const gambar = () => {
      const n = jumlah();
      $$('.jml').forEach(e => { e.textContent = n; e.hidden = !n; });
      $$('.buka-laci').forEach(b => b.setAttribute('aria-label', n ? t(`Keranjang, ${n} kotak`, `Cart, ${n} box${n > 1 ? 'es' : ''}`) : t('Keranjang kosong', 'Cart is empty')));
      $('#laci-item').innerHTML = Object.entries(isi).map(([k, q]) => {
        const p = K.PRODUK[k];
        return `<div class="item"><img src="${akar}${p.foto}" alt="" width="66" height="80"><b>${p.nama}</b>
          <span class="hitung"><button type="button" data-kurang="${k}" aria-label="${t('Kurangi', 'Remove one')} ${p.nama}">−</button><span>${q}</span><button type="button" data-lebih="${k}" aria-label="${t('Tambah', 'Add one')} ${p.nama}">+</button></span>
          <span class="harga">${rp(p.harga * q)}</span></div>`;
      }).join('');
      $('#laci-kosong').hidden = n > 0; $('#laci-form').hidden = !n; $('#laci-kaki').hidden = !n;
      const u = biaya(), baris = [];
      if (u.dis || u.pot) baris.push([t('Subtotal', 'Subtotal'), rp(u.sub)]); if (u.dis) baris.push([info.diskon.jenis === 'persen' ? t(`Potongan website ${info.diskon.nilai}%`, `Website discount ${info.diskon.nilai}%`) : t('Potongan website', 'Website discount'), '−' + rp(u.dis).replace(' ', '\u00a0')]); if (u.pot) baris.push(['Voucher ' + voucher.kode, '−' + rp(u.pot).replace(' ', '\u00a0')]);
      $('#laci-rinci').hidden = !baris.length; $('#laci-rinci').innerHTML = baris.map(([a, b]) => `<p><span>${aman(a)}</span><span>${b}</span></p>`).join('');
      $('#laci-total').textContent = rp(u.total);
      const m = info ? info.metode : {}, pil = [['qris', 'QRIS', t('Nominal terisi otomatis', 'Amount filled in for you')], ['tunai', t('Tunai di outlet', 'Cash at the outlet'), t('Bayar saat mengambil', 'Pay when you pick up')]].filter(x => m[x[0]]), f = $('#laci-metode');
      if (!pil.some(x => x[0] === metode)) metode = ''; const aktif = metode || (pil[0] || [''])[0]; f.hidden = !pil.length;
      f.innerHTML = `<legend>${t('Cara bayar', 'Payment')}</legend><div>${pil.map(([k, n, d]) => `<label><input type="radio" name="metode" value="${k}" ${k === aktif ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`).join('')}</div>`;
      $('#laci-memo').innerHTML = `<b>${t('Tambahkan kartu Memories', 'Add a Memories card')}</b>${t('Penerima memindai kartunya untuk membuka ucapan, foto, atau videomu. Kamu mengisinya lewat akun setelah pembayaran dikonfirmasi.', 'The recipient scans it to open your message, photo or video. You fill it in from your account once payment is confirmed.')}
        <div class="stepper"><span class="harga">${K.HARGA_KARTU ? `${rp(K.HARGA_KARTU)} <small>${t('per ucapan', 'per message')}</small>` : t('Gratis', 'Free')}</span><span class="hitung"><button type="button" data-kartu="-1" aria-label="${t('Kurangi kartu', 'Remove a card')}">−</button><span>${kartu}</span><button type="button" data-kartu="1" aria-label="${t('Tambah kartu', 'Add a card')}">+</button></span></div>`;
    };
    const ubah = (k, d) => { isi[k] = Math.min(99, (isi[k] || 0) + d); if (isi[k] < 1) delete isi[k]; simpan('keetha-keranjang', isi); gambar(); };
    const buka = () => { menu(false); toast.classList.remove('ada'); gambar(); if (!laci.open) laci.showModal(); muatInfo(); };

    const toast = document.createElement('div');
    toast.className = 'toast'; toast.setAttribute('role', 'status');
    toast.innerHTML = `<span></span><button type="button">${t('Lihat keranjang', 'View cart')}</button>`;
    document.body.append(toast); $('button', toast).onclick = buka;
    let jeda;

    document.addEventListener('click', e => {
      const el = e.target.closest('[data-tambah],[data-lebih],[data-kurang],[data-kartu],.buka-laci,.tutup-laci');
      if (e.target === laci) return laci.close();
      if (!el) return;
      if (el.dataset.tambah) {
        ubah(el.dataset.tambah, 1);
        $('span', toast).textContent = K.PRODUK[el.dataset.tambah].nama + t(' masuk keranjang', ' added');
        toast.classList.add('ada'); clearTimeout(jeda); jeda = setTimeout(() => toast.classList.remove('ada'), 3600);
      } else if (el.dataset.lebih) ubah(el.dataset.lebih, 1);
      else if (el.dataset.kurang) ubah(el.dataset.kurang, -1);
      else if (el.dataset.kartu) { const arah = el.dataset.kartu; kartu = Math.max(0, Math.min(20, kartu + +arah)); simpan('keetha-kartu', kartu); gambar(); $(`[data-kartu="${arah}"]`).focus(); }
      else if (el.matches('.buka-laci')) buka();
      else laci.close();
    });

    const fl = $('#laci-form'), pembeli = baca('keetha-pembeli', {}); fl.nama.value = pembeli.nama || ''; fl.wa.value = pembeli.wa || '';
    fl.addEventListener('input', e => { const g = $(`#${e.target.name}-salah`); if (g) { g.hidden = true; e.target.classList.remove('salah'); } });
    fl.addEventListener('change', e => { if (e.target.name === 'metode') metode = e.target.value; });
    const vs = $('#voucher-salah'), galatVoucher = m => { vs.textContent = m || ''; vs.hidden = !m; if (m) $('#laci-vch').open = true; };
    const sibuk = async (b, fn) => { if (b.dataset.sibuk) return; const asli = b.innerHTML; b.dataset.sibuk = 1; b.style.minWidth = b.offsetWidth + 'px'; b.innerHTML = '<span class="putar"></span>'; b.setAttribute('aria-busy', 'true'); try { return await fn(); } finally { delete b.dataset.sibuk; b.innerHTML = asli; b.removeAttribute('aria-busy'); b.style.minWidth = ''; } };
    fl.voucher.addEventListener('input', () => { if (voucher) { voucher = null; gambar(); } galatVoucher(); });
    $('#cek-voucher').onclick = e => { const kode = fl.voucher.value.trim(); if (!kode) return galatVoucher(t('Ketik kodenya dulu.', 'Type the code first.')); sibuk(e.currentTarget, async () => { try { voucher = await (await api()).panggil('voucher.cek', { kode }); galatVoucher(); gambar(); } catch (x) { voucher = null; gambar(); galatVoucher(x.code === 'JARINGAN' ? t('Koneksi terputus. Coba lagi.', 'Connection lost. Please try again.') : EN ? 'This voucher cannot be used.' : x.message); } }); };
    fl.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === fl.voucher) { e.preventDefault(); $('#cek-voucher').click(); } });
    fl.addEventListener('submit', e => {
      e.preventDefault();
      const nama = fl.nama.value.trim(), no = fl.wa.value.trim(), okNo = no.replace(/\D/g, '').length >= 9; let pertama;
      [['nama', !!nama], ['wa', okNo]].forEach(([k, ok]) => { fl[k].classList.toggle('salah', !ok); $(`#${k}-salah`).hidden = ok; if (!ok) pertama ||= fl[k]; });
      if (pertama) return pertama.focus();
      simpan('keetha-pembeli', { nama, wa: no });
      const cat = fl.catatan.value.trim(), lewatWa = e.submitter && e.submitter.value === 'wa', salah = $('#laci-galat'); salah.hidden = true;
      const kirim = { nama, wa: no, item: isi, kartu, ambil: fl.ambil.value, catatan: cat, metode, voucher: voucher ? voucher.kode : fl.voucher.value.trim(), izin: fl.izin.checked, situs: fl.situs.value };
      if (lewatWa) {
        const u = biaya(), baris = Object.entries(isi).map(([k, q]) => `• ${K.PRODUK[k].nama} × ${q} (${rp(K.PRODUK[k].harga * q)})`); if (kartu) baris.push(`• ${t('Kartu Memories', 'Memories card')} × ${kartu}${K.HARGA_KARTU ? ` (${rp(K.HARGA_KARTU * kartu)})` : ''}`);
        if (u.dis) baris.push(`• ${t('Potongan website', 'Website discount')} −${rp(u.dis)}`); if (u.pot) baris.push(`• Voucher ${voucher.kode} −${rp(u.pot)}`);
        const teks = [t('Halo Keetha, saya ingin memesan:', 'Hello Keetha, I would like to order:'), ...baris, `Total: ${rp(u.total)}`, '', `${t('Nama', 'Name')}: ${nama}`, `WhatsApp: ${no}`, `${t('Pengambilan', 'Pickup or delivery')}: ${fl.ambil.value}`]; if (cat) teks.push(`${t('Catatan', 'Note')}: ${cat}`);
        /* tercatat di portal admin; WhatsApp tetap terbuka walau pencatatan gagal */
        api().then(a => a.panggil('pesanan.buat', kirim).then(() => a.panggil('notif.kuras'))).catch(() => {});
        const a = document.createElement('a'); a.href = wa(teks.join('\n')); a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); return;
      }
      sibuk($('#laci-pesan'), async () => {
        try {
          const o = await (await api()).panggil('pesanan.buat', kirim); if (!o.id) return;
          isi = {}; kartu = 0; voucher = null; simpan('keetha-keranjang', null); simpan('keetha-kartu', null); simpan('keetha-pesanan', [o.id, o.kunci]);
          location.href = `${akar}bayar.html#${o.id}.${o.kunci}`; await new Promise(ok => setTimeout(ok, 4000));
        } catch (x) {
          if (x.code === 'VOUCHER') { voucher = null; gambar(); return galatVoucher(EN ? 'This voucher cannot be used.' : x.message); }
          salah.textContent = x.code === 'JARINGAN' || !x.code ? t('Pesanan belum terkirim karena koneksi terputus. Coba lagi, atau pesan lewat WhatsApp.', 'Your order was not sent because the connection dropped. Try again, or order through WhatsApp.') : EN ? 'We could not place this order. Please check your details or order through WhatsApp.' : x.message; salah.hidden = false;
        }
      });
    });
    addEventListener('pageshow', () => { isi = baca('keetha-keranjang', {}); kartu = Math.max(0, Math.min(20, +baca('keetha-kartu', 0) || 0)); gambar(); });
    gambar();
    gambarLaci = gambar;
  }

  /* peta baru dimuat saat diminta, supaya halaman ringan */
  const peta = $('#muat-peta');
  if (peta) peta.onclick = () => {
    const f = document.createElement('iframe');
    f.src = 'https://www.google.com/maps?q=Keetha%20Chocolate%2C%20Perumahan%20Gunung%20Batu%20E11%2C%20Sumbersari%2C%20Jember&z=16&output=embed';
    f.title = t('Peta outlet Keetha Chocolate', 'Map of the Keetha Chocolate outlet'); f.referrerPolicy = 'no-referrer-when-downgrade';
    peta.closest('.peta').append(f); peta.remove();
  };

  /* QR contoh di beranda: benar-benar bisa dipindai */
  const qr = $('#qr-contoh');
  if (qr) new IntersectionObserver((es, o) => {
    if (!es[0].isIntersecting) return; o.disconnect();
    const s = document.createElement('script'); s.src = akar + 'js/qrcode.js';
    s.onload = () => { qr.innerHTML = window.KeethaQR(alamat() + '/kenangan.html'); };
    document.body.append(s);
  }, { rootMargin: '500px' }).observe(qr);

  window.KeethaQR = teks => {
    const q = window.qrcode(0, 'M'); q.addData(teks); q.make();
    const n = q.getModuleCount(), g = 3; let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + g} ${y + g}h1v1h-1z`;
    return `<svg viewBox="0 0 ${n + g * 2} ${n + g * 2}" shape-rendering="crispEdges" role="img" aria-label="${t('Kode QR', 'QR code')}"><path fill="#24110a" d="${d}"/></svg>`;
  };
})();
