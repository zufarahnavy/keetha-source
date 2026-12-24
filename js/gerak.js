/* Motion website Keetha. Tanpa library: hanya transform & opacity, satu loop kursor, berhenti saat diam.
   HP hemat data / memori kecil dan "kurangi gerak" otomatis mendapat versi ringan. */
(() => {
  const D = document, H = D.documentElement, $ = (s, r = D) => r.querySelector(s), $$ = (s, r = D) => [...r.querySelectorAll(s)];
  const diam = matchMedia('(prefers-reduced-motion: reduce)').matches, kursorHalus = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const ringan = diam || (navigator.deviceMemory || 8) <= 2 || (navigator.connection && navigator.connection.saveData);
  if (ringan) H.classList.add('ringan');
  const G = window.Gerak = {};

  /* ---------- judul muncul per kata ---------- */
  if (!diam) $$('main h1, main h2').forEach(h => {
    if (h.closest('[data-polos],.portal,.hal-kn') || h.children.length) return;
    let n = 0; const f = D.createDocumentFragment();
    h.textContent.split(/(\s+)/).forEach(k => { if (!k.trim()) return f.append(k); const a = D.createElement('span'), b = D.createElement('span'); a.className = 'kt'; b.textContent = k; b.style.setProperty('--n', n++); a.append(b); f.append(a); });
    h.replaceChildren(f); h.classList.remove('muncul'); h.classList.add('kata');
  });
  const lihat = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('tampak'); lihat.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px', threshold: .15 });
  $$('.kata,.pantau').forEach(e => lihat.observe(e));

  /* ---------- topbar: menciut, sembunyi saat turun, garis kemajuan, penanda menu ---------- */
  const atas = $('.atas'), nav = $('.nav', atas || D), penanda = $('.penanda');
  if (atas && !D.body.classList.contains('portal')) {
    const garis = D.createElement('i'); garis.className = 'maju'; garis.setAttribute('aria-hidden', 'true'); atas.append(garis);
    let y0 = scrollY, jadwal = 0;
    const gulir = () => {
      jadwal = 0; const y = scrollY, maks = H.scrollHeight - innerHeight;
      garis.style.transform = `scaleX(${maks > 0 ? Math.min(1, y / maks) : 0})`;
      atas.classList.toggle('ciut', y > 40);
      if (Math.abs(y - y0) > 7) { atas.classList.toggle('sembunyi', y > y0 && y > 520 && !atas.classList.contains('menu-buka') && !atas.contains(D.activeElement)); y0 = y; }
    };
    addEventListener('scroll', () => { jadwal ||= requestAnimationFrame(gulir); }, { passive: true }); gulir();
    if (nav && penanda) {
      const tautan = $$('a', nav); let aktif = $('[aria-current]', nav);
      const geser = a => { if (!a) { penanda.style.opacity = 0; return; } penanda.style.opacity = 1; penanda.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth / 100})`; };
      tautan.forEach(a => { a.addEventListener('pointerenter', () => geser(a)); a.addEventListener('focus', () => geser(a)); });
      nav.addEventListener('pointerleave', () => geser(aktif)); (D.fonts ? D.fonts.ready : Promise.resolve()).then(() => geser(aktif)); addEventListener('resize', () => geser(aktif));
      /* bagian yang sedang dibaca */
      const peta = new Map(tautan.map(a => [a.hash && !a.getAttribute('href').includes('.html') && $(a.hash), a]).filter(x => x[0]));
      if (peta.size) { const o = new IntersectionObserver(es => es.forEach(e => { const a = peta.get(e.target); if (e.isIntersecting) aktif = a; else if (aktif === a) aktif = null; if (!nav.matches(':hover')) geser(aktif); }), { rootMargin: '-45% 0px -50% 0px' }); peta.forEach((a, s) => o.observe(s)); }
    }
  }

  /* ---------- kartu miring 3D mengikuti kursor ---------- */
  G.pindai = (r = D) => {
    if (diam || !kursorHalus) return;
    $$('[data-miring]', r).forEach(k => {
      if (k._m) return; k._m = 1; const s = +k.dataset.miring || 8;
      k.addEventListener('pointermove', e => { const b = k.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5; k.style.transition = 'transform .12s linear'; k.style.transform = `perspective(900px) rotateX(${(-y * s).toFixed(2)}deg) rotateY(${(x * s).toFixed(2)}deg)`; k.style.setProperty('--kx', (x + .5) * 100 + '%'); k.style.setProperty('--ky', (y + .5) * 100 + '%'); });
      k.addEventListener('pointerleave', () => { k.style.transition = 'transform .7s cubic-bezier(.22,.7,.2,1)'; k.style.transform = ''; });
    });
  };
  G.pindai();

  /* ---------- hero: lapisan kotak mengikuti kursor, kartu rasa bergantian naik ---------- */
  const hero = $('.hero');
  if (hero) {
    const kr = $$('.kr', hero); let i = 0, tahan = false, jam;
    const naik = n => { i = n; kr.forEach((k, j) => k.classList.toggle('naik', j === n)); };
    const putar = () => { clearInterval(jam); if (!diam) jam = setInterval(() => { if (!tahan && !D.hidden) naik((i + 1) % kr.length); }, 2600); };
    kr.forEach((k, j) => { k.addEventListener('pointerenter', () => { tahan = true; naik(j); }); k.addEventListener('pointerleave', () => { tahan = false; }); k.addEventListener('focus', () => { tahan = true; naik(j); }); k.addEventListener('blur', () => { tahan = false; });
      k.addEventListener('click', () => { const p = $(k.hash); if (p) { p.classList.remove('sorot'); void p.offsetWidth; setTimeout(() => p.classList.add('sorot'), 550); } }); });
    new IntersectionObserver(e => { if (e[0].isIntersecting) putar(); else clearInterval(jam); }).observe(hero); setTimeout(() => naik(1), diam ? 0 : 2300);
    if (!ringan && kursorHalus) {
      const w = $('.hero-foto', hero); let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
      const f = () => { x += (tx - x) * .08; y += (ty - y) * .08; w.style.setProperty('--mx', x.toFixed(3)); w.style.setProperty('--my', y.toFixed(3)); raf = Math.abs(tx - x) + Math.abs(ty - y) > .003 ? requestAnimationFrame(f) : 0; };
      hero.addEventListener('pointermove', e => { const b = hero.getBoundingClientRect(); tx = (e.clientX - b.left) / b.width - .5; ty = (e.clientY - b.top) / b.height - .5; raf ||= requestAnimationFrame(f); });
      hero.addEventListener('pointerleave', () => { tx = ty = 0; raf ||= requestAnimationFrame(f); });
    }
  }

  /* ---------- pita berjalan: melaju mengikuti kecepatan gulir ---------- */
  const lari = $('.lari > div');
  if (lari && !ringan) { let y = scrollY, v = 0, raf = 0; const f = () => { v *= .92; const a = lari.getAnimations()[0]; if (a) a.playbackRate = 1 + Math.min(5, Math.abs(v) / 9); raf = Math.abs(v) > .4 ? requestAnimationFrame(f) : 0; }; addEventListener('scroll', () => { v += (scrollY - y) * .16; y = scrollY; raf ||= requestAnimationFrame(f); }, { passive: true }); }

  /* ---------- cokelat terbang ke keranjang ---------- */
  D.addEventListener('click', e => {
    const b = e.target.closest('[data-tambah]'), tas = $('.buka-laci'); if (!b || !tas) return;
    atas.classList.remove('sembunyi'); if (diam) return;
    const g = $('.bingkai img', b.closest('li') || D); if (!g) return; const a = g.getBoundingClientRect(), z = tas.getBoundingClientRect(), c = g.cloneNode(); c.removeAttribute('srcset'); c.className = 'terbang'; c.alt = '';
    const u = 96; c.style.cssText = `left:${a.left + a.width / 2 - u / 2}px;top:${Math.min(innerHeight - 160, Math.max(90, a.top + a.height / 2 - u / 2))}px;width:${u}px;height:${u}px`; D.body.append(c);
    const p = c.getBoundingClientRect(), dx = z.left + z.width / 2 - p.left - u / 2, dy = z.top + z.height / 2 - p.top - u / 2;
    c.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'translateY(-26px) scale(1)', opacity: 1, offset: .25 }, { transform: `translate(${dx}px,${dy}px) scale(.16) rotate(40deg)`, opacity: .9 }], { duration: 820, easing: 'cubic-bezier(.5,0,.2,1)' }).onfinish = () => { c.remove(); tas.classList.remove('loncat'); void tas.offsetWidth; tas.classList.add('loncat'); };
  });

  /* ---------- kursor: cincin emas + serbuk kakao ---------- */
  if (!kursorHalus || diam) return;
  const cincin = D.createElement('div'); cincin.className = 'kursor'; cincin.setAttribute('aria-hidden', 'true'); cincin.innerHTML = '<i></i><b></b>'; D.body.append(cincin);
  const teks = $('b', cincin); let x = 0, y = 0, tx = -100, ty = -100, s = 1, ts = 1, raf = 0, tampil = false, magnet = null;
  let cv, c, W, Ht, serbuk = []; const d = Math.min(devicePixelRatio || 1, 1.5), warna = ['#e0b768', '#c08a3e', '#7a3f22', '#efcf94'];
  if (!ringan) { cv = D.createElement('canvas'); cv.className = 'serbuk'; cv.setAttribute('aria-hidden', 'true'); c = cv.getContext('2d'); D.body.append(cv); const u = () => { W = innerWidth; Ht = innerHeight; cv.width = W * d; cv.height = Ht * d; }; u(); addEventListener('resize', u); }
  const tabur = (px, py, n, k = 1) => { for (let i = 0; i < n && serbuk.length < 70; i++) serbuk.push({ x: px + (Math.random() - .5) * 12, y: py + (Math.random() - .5) * 12, vx: (Math.random() - .5) * 46 * k, vy: (Math.random() - .65) * 46 * k, r: .8 + Math.random() * 1.9, u: 1, l: .7 + Math.random() * .8, w: warna[Math.random() * 4 | 0] }); };
  let lama = 0;
  const loop = ms => {
    const dt = Math.min(.05, (ms - lama) / 1000 || .016); lama = ms; const k = 1 - Math.pow(.0009, dt);
    x += (tx - x) * k; y += (ty - y) * k; s += (ts - s) * k; cincin.style.transform = `translate(${x}px,${y}px) scale(${s.toFixed(3)})`;
    if (c) { c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, Ht); serbuk = serbuk.filter(p => (p.u -= dt / p.l) > 0); for (const p of serbuk) { p.vy += 60 * dt; p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = p.u * .85; c.fillStyle = p.w; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); } }
    raf = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(ts - s) * 40 > .3 || serbuk.length ? requestAnimationFrame(loop) : 0; if (!raf) lama = 0;
  };
  const jalan = () => { if (!raf) { lama = 0; raf = requestAnimationFrame(loop); } };
  let px = 0, py = 0;
  const nilai = t => {
    const el = t && t.closest ? t : null, kt = el && el.closest('[data-kursor]'), kl = el && el.closest('a,button,summary,label,[role=radio]'), isi = el && el.closest('input,textarea,select,iframe,video');
    cincin.classList.toggle('isian-k', !!isi); cincin.classList.toggle('label', !!kt); cincin.classList.toggle('tunjuk', !kt && !!kl); if (kt && teks.textContent !== kt.dataset.kursor) teks.textContent = kt.dataset.kursor; ts = kt ? 2.5 : kl ? 1.55 : 1; return [el, isi];
  };
  let jg = 0; addEventListener('scroll', () => { if (tampil) jg ||= requestAnimationFrame(() => { jg = 0; nilai(D.elementFromPoint(tx, ty)); jalan(); }); }, { passive: true });
  D.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; tx = e.clientX; ty = e.clientY; if (!tampil) { tampil = true; x = tx; y = ty; cincin.classList.add('ada'); }
    const [el, isi] = nilai(e.target);
    /* tombol sedikit tertarik ke kursor */
    const m = el && el.closest('main .tbl, .atas .tbl'); if (magnet && magnet !== m) { magnet.style.translate = ''; magnet = null; }
    if (m && !m.disabled) { magnet = m; const b = m.getBoundingClientRect(); m.style.translate = `${((tx - b.left - b.width / 2) * .16).toFixed(1)}px ${((ty - b.top - b.height / 2) * .22).toFixed(1)}px`; }
    if (c && !isi && Math.hypot(tx - px, ty - py) > 16) { tabur(tx, ty, 1); px = tx; py = ty; }
    jalan();
  }, { passive: true });
  D.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && c) { tabur(e.clientX, e.clientY, 16, 2.6); jalan(); } cincin.classList.add('tekan'); });
  D.addEventListener('pointerup', () => cincin.classList.remove('tekan'));
  H.addEventListener('pointerleave', () => { tampil = false; cincin.classList.remove('ada'); if (magnet) magnet.style.translate = ''; });
})();
