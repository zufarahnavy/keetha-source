/* Template ucapan Memories: warna & hiasan ada di ucapan.css, isi dan geraknya di sini. */
(() => {
  const akar = document.documentElement.dataset.akar || '';
  const EN = () => document.documentElement.lang === 'en', t = (id, en) => EN() ? en : id;
  const el = (tag, c, teks) => { const e = document.createElement(tag); if (c) e.className = c; if (teks != null) e.textContent = teks; return e; };
  const diam = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const g = (d, x = '') => `<svg viewBox="0 0 120 90" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${x}>${d}</svg>`;
  const T = {
    'klasik': { nama: ['Klasik', 'Classic'], judul: n => [`Untuk ${n}`, `For ${n}`], partikel: 'debu', warna: ['#e0b768'],
      ide: ['Aku teringat kamu hari ini. Semoga cokelat ini membuat harimu sedikit lebih manis.', 'I was thinking of you today. I hope this chocolate makes your day a little sweeter.'], hias: null },
    'ulang-tahun': { nama: ['Ulang tahun', 'Birthday'], judul: n => [`Selamat ulang tahun, ${n}`, `Happy birthday, ${n}`], partikel: 'konfeti', warna: ['#e0b768', '#fbf6ec', '#d9828d', '#b5404f'],
      ide: ['Semoga tahun ini lebih banyak tawa, lebih sedikit lelah, dan selalu ada alasan untuk merayakan hal kecil.', 'May this year bring more laughter, less worry, and always a reason to celebrate the little things.'],
      hias: g('<g class="lilin"><path class="api" d="M60 12c6 8 8 11 8 16a8 8 0 0 1-16 0c0-5 3-8 8-16z" fill="currentColor" stroke="none"/><path d="M60 36v7"/><rect x="54" y="43" width="12" height="28" rx="2"/><path d="m54 53 12-6M54 63l12-6"/></g><path d="M22 84v-8a5 5 0 0 1 5-5h66a5 5 0 0 1 5 5v8M22 79c6.5 0 6.5 4 13 4s6.5-4 12.5-4 6.5 4 12.5 4 6.5-4 12.5-4 6.5 4 12.5 4 6.5-4 13-4"/>') },
    'cinta': { nama: ['Anniversary', 'Anniversary'], judul: n => [`Untuk ${n}, dengan cinta`, `To ${n}, with love`], partikel: 'kelopak', warna: ['#c9606e', '#e3a4a4', '#a83247'],
      ide: ['Terima kasih sudah berjalan bersamaku sejauh ini. Aku masih ingin melanjutkannya, pelan-pelan, bersamamu.', 'Thank you for walking with me this far. I still want to keep going, slowly, with you.'],
      hias: g('<path class="gores" pathLength="1" d="M60 80C34 62 20 48 20 31a18 18 0 0 1 34-8 40 40 0 0 1 6 11 40 40 0 0 1 6-11 18 18 0 0 1 34 8c0 17-14 31-40 49z"/>') },
    'terima-kasih': { nama: ['Terima kasih', 'Thank you'], judul: n => [`Terima kasih, ${n}`, `Thank you, ${n}`], partikel: 'daun', warna: ['#a9803f', '#7d8a4e', '#c7a76b'],
      ide: ['Untuk semua bantuan yang mungkin terlihat kecil bagimu, tapi besar sekali artinya buatku. Terima kasih.', 'For every bit of help that may have seemed small to you but meant so much to me. Thank you.'],
      hias: g('<path class="gores" pathLength="1" d="M12 70C40 66 78 52 108 18"/><path class="gores d2" pathLength="1" d="M34 65c-4-16 2-28 16-36 4 14 0 27-16 36zM58 55c8 10 20 13 34 8-6-12-18-16-34-8zM76 43c-4-14 0-24 12-31 5 12 1 23-12 31z"/>') },
    'hari-raya': { nama: ['Hari raya', 'Festive'], judul: n => [`Selamat hari raya, ${n}`, `Happy holidays, ${n}`], partikel: 'bintang', warna: ['#e0b768', '#f4ecd8'],
      ide: ['Semoga hari raya kali ini mempertemukan kita dengan orang-orang tersayang dan hati yang lebih lapang.', 'May this season bring us closer to the people we love, with lighter hearts.'],
      hias: g('<g class="ayun"><path d="M60 0v16M52 22h16l-3-6H55zM50 22h20l5 12v24l-5 10H50l-5-10V34zM60 68v10M56 78h8M60 22v46M45 34h30M45 58h30"/><path class="nyala" d="M60 38c4 5 5 7 5 10a5 5 0 0 1-10 0c0-3 1-5 5-10z" fill="currentColor" stroke="none"/></g>') },
    'selamat': { nama: ['Selamat', 'Congratulations'], judul: n => [`Selamat, ${n}!`, `Congratulations, ${n}!`], partikel: 'konfeti', warna: ['#4a1520', '#fbf6ec', '#8e2a3a'],
      ide: ['Akhirnya sampai juga di titik ini. Kerja kerasmu pantas dirayakan, dan aku ikut bangga.', 'You finally made it here. Your hard work deserves to be celebrated, and I am so proud of you.'],
      hias: g('<g class="pancar"><path d="M60 8v14M60 68v14M23 45h14M83 45h14M34 19l10 10M76 61l10 10M86 19 76 29M44 61 34 71"/></g><path d="m60 30 4.5 9.5 10.5 1.3-7.7 7.2 2 10.400L60 53.300l-9.3 5.1 2-10.4-7.7-7.2 10.5-1.300z" fill="currentColor"/>') }
  };
  const nama = (k, b) => (T[k] || T.klasik).nama[EN() ? 1 : 0];

  /* partikel ringan: satu canvas, berhenti saat tidak terlihat */
  const BENTUK = {
    konfeti: (c, p) => { c.scale(1, Math.cos(p.a * 2.2)); c.fillRect(-p.r, -p.r * .55, p.r * 2, p.r * 1.1); },
    kelopak: (c, p) => { c.scale(1, .55 + .45 * Math.cos(p.a)); c.beginPath(); c.moveTo(0, -p.r * 1.5); c.quadraticCurveTo(p.r * 1.7, -p.r * .3, 0, p.r * 1.5); c.quadraticCurveTo(-p.r * 1.7, -p.r * .3, 0, -p.r * 1.5); c.fill(); },
    daun: (c, p) => { c.beginPath(); c.moveTo(0, -p.r * 2); c.quadraticCurveTo(p.r * 1.3, 0, 0, p.r * 2); c.quadraticCurveTo(-p.r * 1.3, 0, 0, -p.r * 2); c.fill(); },
    debu: (c, p) => { c.beginPath(); c.arc(0, 0, p.r * .45, 0, 7); c.fill(); },
    bintang: (c, p) => { const r = p.r * 1.2; c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(0, 0, r, 0); c.quadraticCurveTo(0, 0, 0, r); c.quadraticCurveTo(0, 0, -r, 0); c.quadraticCurveTo(0, 0, 0, -r); c.fill(); }
  };
  const partikel = (wadah, jenis, warna, n) => {
    if (diam()) return;
    const cv = el('canvas', 'kn-partikel'), c = cv.getContext('2d'); cv.setAttribute('aria-hidden', 'true'); wadah.prepend(cv);
    let W, H, raf, lama = 0, P = []; const d = Math.min(devicePixelRatio || 1, 1.5), naik = jenis === 'debu', tetap = jenis === 'bintang', R = Math.random;
    const baru = (p, awal) => Object.assign(p, { x: R() * W, y: awal ? R() * H : naik ? H + 10 : -16, r: 3 + R() * 4, a: R() * 6, va: (R() - .5) * 2.4, vy: (naik ? -1 : 1) * (14 + R() * 26), s: R() * 6, w: warna[R() * warna.length | 0], o: .35 + R() * .55 });
    const ukur = () => { W = wadah.clientWidth; H = Math.min(wadah.clientHeight, innerHeight * 1.3); cv.width = W * d; cv.height = H * d; cv.style.height = H + 'px'; };
    const lukis = ms => {
      if (!cv.isConnected) return cancelAnimationFrame(raf);
      const dt = Math.min(.05, (ms - lama) / 1000 || 0); lama = ms; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
      for (const p of P) {
        p.a += p.va * dt; p.s += dt; if (!tetap) { p.y += p.vy * dt; p.x += Math.sin(p.s * 1.1) * 14 * dt; if (p.y > H + 20 || p.y < -20) baru(p); }
        c.save(); c.translate(p.x, p.y); if (!tetap) c.rotate(p.a); c.globalAlpha = tetap ? p.o * (.35 + .65 * Math.abs(Math.sin(p.s * .9))) : naik ? p.o * .7 : p.o; c.fillStyle = p.w; BENTUK[jenis](c, p); c.restore();
      }
      raf = requestAnimationFrame(lukis);
    };
    requestAnimationFrame(() => {
      ukur(); P = Array.from({ length: n }, () => baru({}, true));
      new ResizeObserver(ukur).observe(wadah);
      new IntersectionObserver(e => { cancelAnimationFrame(raf); if (e[0].isIntersecting) { lama = performance.now(); raf = requestAnimationFrame(lukis); } }).observe(cv);
    });
  };

  const FOTO = { 'cinta': 'hadiah-1024', 'ulang-tahun': 'hadiah-640', 'klasik': 'tutup-520', 'terima-kasih': 'dua-640', 'hari-raya': 'isi-960' };
  const contoh = (tpl = 'ulang-tahun') => ({ template: tpl, untuk: 'Rani', dari: 'Dimas', foto: FOTO[tpl] ? `${akar}img/${FOTO[tpl]}.webp` : '', pesan: T[tpl].ide[EN() ? 1 : 0] });
  window.Ucapan = {
    T, nama, contoh, ide: k => T[k].ide[EN() ? 1 : 0],
    /** d: { template, untuk, dari, pesan, foto, video:{url|drive} }   o: { ringkas, partikel } */
    isi(wadah, d, o = {}) {
      const k = T[d.template] ? d.template : 'klasik', tp = T[k], a = el('article', `kn t-${k}${o.ringkas ? ' ringkas' : ''}`);
      const h = el('div', 'kn-hias'); if (tp.hias) h.innerHTML = tp.hias; else { const i = el('img'); i.src = akar + 'img/k.webp'; i.alt = ''; i.width = 48; i.height = 45; h.append(i); }
      const j = el(o.ringkas ? 'p' : 'h1', 'kn-judul', tp.judul(d.untuk || t('dia', 'them'))[EN() ? 1 : 0]);
      const f = el('figure', 'kn-foto'); if (d.foto) { const i = el('img'); i.src = d.foto; i.alt = t('Foto dari ', 'Photo from ') + (d.dari || ''); f.append(i); }
      const p = el('p', 'kn-pesan');
      if (o.ringkas || diam()) p.textContent = d.pesan || ''; else { let n = 0; String(d.pesan || '').split(/(\s+)/).forEach(w => { if (!w.trim()) return p.append(w); const s = el('span', '', w); s.style.animationDelay = Math.min(700 + n++ * 45, 5200) + 'ms'; p.append(s); }); }
      a.append(h, j); if (d.foto) a.append(f); a.append(p, el('p', 'kn-dari', t('Dari ', 'From ') + (d.dari || t('kamu', 'you'))));
      const v = d.video;
      if (v && (v.url || v.drive)) {
        const b = el('div', 'kn-video');
        if (v.url) { const x = el('video'); x.src = v.url; x.controls = true; x.playsInline = true; x.preload = 'metadata'; b.append(x); }
        else { const x = el('iframe'); x.src = `https://drive.google.com/file/d/${encodeURIComponent(v.drive)}/preview`; x.allow = 'autoplay; fullscreen'; x.allowFullscreen = true; x.title = 'Video'; b.append(x); }
        a.append(b);
      }
      const z = el('p', 'kn-akhir', 'Memories by Keetha'); a.append(z);
      if (o.kaki) z.append(o.kaki);
      wadah.replaceChildren(a); if (o.partikel !== 0) partikel(a, tp.partikel, tp.warna, o.partikel || (o.ringkas ? 14 : 30));
      return a;
    }
  };
})();
