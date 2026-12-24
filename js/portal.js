/* Alat bersama akun pembeli & portal admin. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const P = window.Portal = {
    $, $$, B: 'id', t: (id, en) => P.B === 'en' ? en : id,
    e: s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    rp: n => 'Rp ' + Number(n || 0).toLocaleString('id-ID'),
    tgl: (s, pendek) => s ? new Intl.DateTimeFormat(P.B === 'en' ? 'en-GB' : 'id-ID', { day: 'numeric', month: pendek ? 'short' : 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(s.length === 10 ? s + 'T12:00:00Z' : s)) : '',
    wa: s => String(s).replace(/^62/, '0').replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3'),
    linkWa: (no, teks) => `https://wa.me/${no}?text=${encodeURIComponent(teks)}`,
    situs: () => (KEETHA.SITE_URL || new URL('./', location.href.split('#')[0]).href).replace(/\/$/, ''),
    STATUS: { aktif: ['Aktif', 'Active'], terjadwal: ['Terjadwal', 'Scheduled'], tenggang: ['Masa tenggang', 'Grace period'], berakhir: ['Berakhir', 'Expired'], ditutup: ['Ditutup', 'Closed'], baru: ['Menunggu bayar', 'Awaiting payment'], lunas: ['Lunas', 'Paid'], batal: ['Batal', 'Cancelled'], menunggu: ['Menunggu', 'Pending'], cek: ['Perlu dicek', 'Checking'], habis: ['Lewat batas bayar', 'Payment time passed'], siap: ['Siap dipakai', 'Ready to use'], dipakai: ['Sudah dipakai', 'Used'], kedaluwarsa: ['Kedaluwarsa', 'Expired'], antri: ['Antre', 'Queued'], proses: ['Dikirim', 'Sending'], terkirim: ['Terkirim', 'Sent'], gagal: ['Gagal', 'Failed'], contoh: ['Contoh, tidak dikirim', 'Sample, not sent'], selesai: ['Selesai', 'Done'], ditolak: ['Dikembalikan', 'Returned'] },
    lencana: s => `<span class="lencana l-${s}">${(P.STATUS[s] || [s, s])[P.B === 'en' ? 1 : 0]}</span>`,
    PRODUK: k => (KEETHA.PRODUK[k] || { nama: k }).nama,
    item: (p, kartu = 1) => Object.entries(p.item).map(([k, n]) => `${P.PRODUK(k).replace(' Chocolate', '')} × ${n}`).concat(kartu && p.kartu ? `${P.t('Kartu Memories', 'Memories card')} × ${p.kartu}` : []).join(', '),
    /* pesan galat dalam bahasa pengguna */
    galat(e) {
      if (P.B === 'id' && e.code !== 'JARINGAN') return e.message;
      return { JARINGAN: P.t('Koneksi terputus. Isianmu tidak hilang, coba lagi.', 'Connection lost. Nothing you typed is gone, please try again.'), SALAH: 'The number or PIN does not match.', TERKUNCI: 'Too many attempts. Please try again in 15 minutes.', KUOTA: 'You have no Memories cards left. Order a new card to write another message.', POIN: 'You do not have enough points yet.', BERAKHIR: 'This message has expired. Extend it first.', HABIS: 'This reward is out of stock.', BATAS: 'You have reached this month’s redemption limit.', GERBANG: 'The QR code could not be created. Try again, or pay cash at the outlet.', TIDAK_ADA: 'Not found.', AUTH_REQUIRED: 'Your session has ended. Please sign in again.', VALIDATION: 'Please check the highlighted fields.' }[e.code] || 'Something went wrong. Please try again.';
    },
    toast(teks) {
      let w = $('#toast-p'); if (!w) { w = document.createElement('div'); w.id = 'toast-p'; w.className = 'toast'; w.style.padding = '13px 22px'; w.setAttribute('role', 'status'); document.body.append(w); }
      const d = $('dialog[open]'); (d || document.body).append(w); void w.offsetWidth;
      w.textContent = teks; w.style.whiteSpace = 'normal'; w.classList.add('ada'); clearTimeout(P._t); P._t = setTimeout(() => w.classList.remove('ada'), 4200);
    },
    /* tombol berputar, klik kedua diabaikan, galat per kolom ditandai */
    async kerja(b, fn, form) {
      if (b.dataset.sibuk) return; b.dataset.sibuk = 1; const asli = b.innerHTML, lebar = b.offsetWidth; b.style.minWidth = lebar + 'px'; b.innerHTML = '<span class="putar"></span>'; b.setAttribute('aria-busy', 'true');
      if (form) $$('.pesan-salah', form).forEach(x => { x.hidden = true; });
      if (form) $$('.salah', form).forEach(x => x.classList.remove('salah'));
      try { return await fn(); }
      catch (e) {
        if (e.code === 'AUTH_REQUIRED' && P.keluar) return P.keluar(P.galat(e));
        let pertama; if (form && e.fields) Object.keys(e.fields).forEach(k => { const i = form.elements[k], s = $(`[data-s="${k}"]`, form); if (i && i.classList) i.classList.add('salah'); if (s) { s.textContent = P.B === 'en' ? P.isianEn[k] || 'Please check this field.' : e.fields[k]; s.hidden = false; } pertama ||= i && i.focus ? i : null; });
        if (pertama) pertama.focus(); P.toast(P.galat(e));
        if (!e.code) console.error(e);
      } finally { delete b.dataset.sibuk; if (b.isConnected) { b.innerHTML = asli; b.style.minWidth = ''; b.removeAttribute('aria-busy'); } }
    },
    isianEn: { pin: 'Use 6 digits that are hard to guess.', untuk: 'Please add the recipient’s name.', waPenerima: 'This WhatsApp number does not look right.', dari: 'Please add your name.', pesan: 'Please write a message.', mulai: 'At most one year from today.', baru: 'Use 6 digits that are hard to guess.', lama: 'Your current PIN does not match.', video: 'This file is not a video.' },
    dialog(html, kelas = '') {
      const d = document.createElement('dialog'); d.className = 'dlg ' + kelas; d.innerHTML = html; document.body.append(d); d.showModal();
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-tutup]')) d.close(); }); d.addEventListener('close', () => d.remove()); return d;
    },
    tanya: (judul, isi, ya, bahaya) => new Promise(ok => { const d = P.dialog(`<h2>${judul}</h2><p class="redup">${isi}</p><div class="baris"><button class="tbl" data-ya>${ya}</button><button class="taut" data-tutup>${P.t('Batal', 'Cancel')}</button></div>`); $('[data-ya]', d).onclick = () => { ok(true); d.close(); }; d.addEventListener('close', () => ok(false)); }),
    tab: (daftar, aktif) => `<div class="tab" role="tablist">${daftar.map(([k, n, j]) => `<button role="tab" data-tab="${k}" aria-selected="${k === aktif}">${n}${j ? `<b>${j}</b>` : ''}</button>`).join('')}<i></i></div>`,
    geserTab(r = document) { const a = $('.tab [aria-selected=true]', r), i = $('.tab i', r); if (a && i) i.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth / 100})`; },
    /* angka menghitung naik saat pertama tampil */
    hitung(el, ke) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = ke; return; } const m = performance.now(), f = n => { const p = Math.min(1, (n - m) / 1100); el.textContent = Math.round(ke * (1 - (1 - p) ** 4)); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); },
    kecilkan: berkas => new Promise((ok, no) => {
      const u = URL.createObjectURL(berkas), i = new Image();
      i.onload = () => { const s = Math.min(1, 1400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * s); c.height = Math.round(i.naturalHeight * s); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .82)); };
      i.onerror = () => { URL.revokeObjectURL(u); no(); }; i.src = u;
    }),
    qr(teks) { const q = qrcode(0, 'M'); q.addData(teks); q.make(); const n = q.getModuleCount(), g = 4; let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + g} ${y + g}h1v1h-1z`; return `<svg viewBox="0 0 ${n + g * 2} ${n + g * 2}" shape-rendering="crispEdges" role="img" aria-label="${P.t('Kode QR', 'QR code')}"><path fill="#fff" d="M0 0h${n + g * 2}v${n + g * 2}H0z"/><path fill="#000" d="${d}"/></svg>`; },
    /* pratinjau di dalam bingkai (termasuk pratinjau Claude) memblokir unduhan */
    bingkai: (() => { try { return self !== top; } catch (x) { return true; } })(),
    unduh(isi, nama) { const a = document.createElement('a'), u = URL.createObjectURL(isi); a.href = u; a.download = nama; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); },
    base64: b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(b); }),
    simpanan: (k, v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k)); v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  };
  addEventListener('resize', () => P.geserTab());
  if (document.fonts) document.fonts.ready.then(() => P.geserTab());
})();
