/* Halaman penerima: satu QR untuk semua kartu, dibuka dengan nomor WhatsApp. */
(() => {
  const $ = s => document.querySelector(s), doc = document.documentElement;
  let B; try { B = localStorage.getItem('keetha-bahasa'); } catch (e) {}
  if (B !== 'id' && B !== 'en') B = /^(id|ms|jv|su)/i.test(navigator.language || 'id') ? 'id' : 'en';
  const t = (id, en) => B === 'en' ? en : id;
  const tgl = s => new Intl.DateTimeFormat(B === 'en' ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(s + 'T00:00:00Z'));
  const kartu = $('#kartu'), tutup = $('#buka'), isi = $('#isi');
  let layar = 'form', nomor = '', izin = false, daftar = [], info = {}, terbuka = null;
  const el = (tag, c, teks) => { const e = document.createElement(tag); if (c) e.className = c; if (teks != null) e.textContent = teks; return e; };
  const isiKartu = (...x) => { const l = el('img'); l.src = 'img/k.webp'; l.alt = 'Keetha'; l.width = 58; l.height = 58; const b = el('div', 'kartu-isi'); b.append(...x); kartu.replaceChildren(l, b); };
  const tombol = (teks, fn, c = 'tbl') => { const b = el('button', c, teks); b.type = 'button'; b.onclick = fn; return b; };

  const LAYAR = {
    form(salah) {
      const f = el('form', 'isian'), k = el('div', 'k'), l = el('label', '', t('Nomor WhatsApp kamu', 'Your WhatsApp number')), i = el('input'), g = el('span', 'pesan-salah', salah || ''), b = el('button', 'tbl', t('Lihat ucapan', 'See my message'));
      l.htmlFor = i.id = 'wa'; i.type = 'tel'; i.inputMode = 'tel'; i.autocomplete = 'tel'; i.placeholder = '08…'; i.value = nomor; g.hidden = !salah; g.id = 'wa-salah'; i.setAttribute('aria-describedby', 'wa-salah'); g.setAttribute('role', 'alert');
      k.append(l, i, g);
      const cl = el('label', 'cek'), c0 = el('input'); c0.type = 'checkbox'; c0.name = 'izin'; c0.checked = izin; c0.onchange = () => { izin = c0.checked; }; cl.append(c0, el('span', '', t('Kirimi saya info promo Keetha lewat WhatsApp (opsional)', 'Send me Keetha offers on WhatsApp (optional)'))); f.append(k, cl, b); f.noValidate = true; f.onsubmit = e => { e.preventDefault(); cari(i.value, b); };
      const x = [el('h1', '', t('Ada yang menitipkan ucapan untukmu', 'Someone left a message for you')), el('p', '', t('Masukkan nomor WhatsApp kamu untuk membukanya.', 'Enter your WhatsApp number to open it.')), f];
      if (API.contoh) { const c = el('p', 'contoh', t('Mode contoh. Coba nomor ', 'Demo mode. Try ')); c.append(tombol('0812-0000-0002', () => { i.value = '0812-0000-0002'; f.requestSubmit(); }, 'taut')); x.push(c); }
      isiKartu(...x);
    },
    daftar() {
      const u = el('ul', 'pilih');
      daftar.forEach(d => { const li = el('li'), b = tombol('', () => bukaUcapan(d.id, b), ''); b.append(el('b', '', t('Dari ', 'From ') + d.dari), el('span', '', Ucapan.nama(d.template) + ', ' + t('sampai ', 'until ') + tgl(d.akhir))); li.append(b); u.append(li); });
      isiKartu(el('h1', '', t(`${daftar.length} ucapan untukmu`, `${daftar.length} messages for you`)), u, tombol(t('Ganti nomor', 'Use another number'), () => ke('form'), 'taut'));
    },
    kosong() {
      const [j, p] = info.terjadwal ? [t('Sebentar lagi', 'Almost time'), t(`Ada ucapan yang disiapkan untukmu. Bisa dibuka mulai ${tgl(info.terjadwal)}.`, `A message is being kept for you. You can open it from ${tgl(info.terjadwal)}.`)]
        : info.berakhir ? [t('Masa berlakunya habis', 'This message has expired'), t('Ucapan untuk nomor ini sudah melewati masa berlaku. Minta pengirimnya memperpanjang.', 'The message for this number is past its validity. Ask the sender to extend it.')]
        : [t('Belum ada ucapan', 'No message yet'), t('Pastikan nomornya sama dengan yang ditulis pengirim, lalu coba lagi.', 'Make sure the number matches the one the sender entered, then try again.')];
      isiKartu(el('h1', '', j), el('p', '', p), tombol(t('Coba nomor lain', 'Try another number'), () => ke('form')));
    }
  };
  const ke = (l, x) => { layar = l; LAYAR[l](x); if (l !== 'form') { const h = kartu.querySelector('h1'); h.tabIndex = -1; h.focus({ preventScroll: true }); } };
  const pesan = e => ({ JARINGAN: t('Koneksi terputus. Periksa internetmu lalu coba lagi.', 'Connection lost. Check your internet and try again.'), TERKUNCI: t('Terlalu banyak percobaan. Coba lagi beberapa menit lagi.', 'Too many attempts. Please try again in a few minutes.'), VALIDATION: t('Nomor WhatsApp belum benar.', 'This WhatsApp number does not look right.'), BERAKHIR: t('Masa berlaku ucapan ini sudah berakhir.', 'This message has expired.') }[e.code] || t('Belum bisa dibuka. Coba lagi.', 'Could not open it. Please try again.'));
  const muat = (b, teks) => { b.dataset.asli ||= b.innerHTML; b.disabled = !!teks; b.innerHTML = teks ? '<span class="putar"></span>' + teks : b.dataset.asli; };

  async function cari(v, b) {
    nomor = v; if (v.replace(/\D/g, '').length < 9) { ke('form', pesan({ code: 'VALIDATION' })); $('#wa').focus(); return; }
    muat(b, t('Mencari…', 'Looking…'));
    try { info = await API.panggil('kenangan.cari', { wa: v }); daftar = info.ucapan; if (daftar.length === 1) await bukaUcapan(daftar[0].id, b); else ke(daftar.length ? 'daftar' : 'kosong'); }
    catch (e) { ke('form', pesan(e)); }
  }
  async function bukaUcapan(id, b) {
    if (layar !== 'form') muat(b, t('Membuka…', 'Opening…'));
    try { terbuka = await API.panggil('kenangan.buka', { wa: nomor, id, izin }); tampil(); tutup.classList.add('selesai'); isi.inert = false; document.body.classList.add('terbuka'); scrollTo(0, 0); }
    catch (e) { ke('form', pesan(e)); }
  }
  function tampil() {
    const k = el('span'); k.style.display = 'block';
    if (daftar.length > 1) k.append(tombol(t('Lihat ucapan lain', 'See other messages'), () => { tutup.classList.remove('selesai'); isi.inert = true; document.body.classList.remove('terbuka'); ke('daftar'); setTimeout(() => isi.replaceChildren(), 900); }, 'taut'));
    const a = el('a', '', t('Kirim ucapan untuk orang lain', 'Send a message to someone else')); a.href = t('memories.html', 'en/memories.html'); k.append(a);
    const br = el('span', '', t(`Bisa dibuka sampai ${tgl(terbuka.akhir)}`, `Available until ${tgl(terbuka.akhir)}`)); br.style.display = 'block'; k.prepend(br);
    Ucapan.isi(isi, { ...terbuka, foto: terbuka.foto }, { kaki: k });
  }
  const bahasa = b => {
    B = b; doc.lang = b; document.title = t('Ada ucapan untukmu', 'A message for you') + ' | Memories by Keetha';
    document.querySelectorAll('[data-b]').forEach(x => x.setAttribute('aria-pressed', x.dataset.b === b));
    if (terbuka && tutup.matches('.selesai')) tampil(); else LAYAR[layar]();
  };
  document.querySelectorAll('[data-b]').forEach(x => { x.onclick = () => { try { localStorage.setItem('keetha-bahasa', x.dataset.b); } catch (e) {} bahasa(x.dataset.b); }; });
  bahasa(B); API.hangatkan();
})();
