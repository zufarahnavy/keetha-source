/* Halaman pembayaran satu pesanan: QRIS dengan nominal terisi, atau tunai di outlet. Dibuka lewat tautan #KODE.KUNCI */
(() => {
  const { $, $$, e, rp, t, lencana, kerja } = Portal, P = Portal, isi = $('#isi');
  try { P.B = localStorage.getItem('keetha-bahasa') === 'en' ? 'en' : 'id'; } catch (x) {}
  let D = null, id = '', kunci = '', jam, detik, jejak = '';
  const kredensial = () => ({ id, kunci });
  const waktu = s => new Intl.DateTimeFormat(P.B === 'en' ? 'en-GB' : 'id-ID', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(s)).replace(/ pukul /, ', ') + ' WIB';
  const beranda = () => t('index.html', 'en/index.html');
  const pesanWa = () => D ? [t(`Halo Keetha, saya ${D.nama}. Ini soal pesanan ${D.id}.`, `Hello Keetha, this is ${D.nama}, about order ${D.id}.`), P.item(D), `Total: ${rp(D.total)}`].join('\n') : t('Halo Keetha, saya butuh bantuan soal pesanan saya.', 'Hello Keetha, I need help with my order.');
  const tautWa = (teks, c = 'taut') => `<a class="${c}" href="${e(P.linkWa(KEETHA.WA, pesanWa()))}" target="_blank" rel="noopener">${teks}</a>`;
  const kerangka = () => {
    document.documentElement.lang = P.B; document.title = t('Pembayaran', 'Payment') + ' | Keetha Chocolate'; $('#ke-web').textContent = t('Ke website', 'Back to website'); $('#ke-web').href = beranda(); $('#logo').href = beranda();
    $$('[data-b]').forEach(b => b.setAttribute('aria-pressed', b.dataset.b === P.B)); $('#ulang').hidden = true; $('#pita').hidden = !API.contoh;
    if (API.contoh) $('#pita-teks').innerHTML = t('Mode contoh. Pesanan ini belum sampai ke Keetha.', 'Demo mode. This order has not reached Keetha.') + ` ${tautWa(t('Pesan sungguhan lewat WhatsApp', 'Place a real order on WhatsApp'))}`;
  };
  const kosong = (j, p, x = '') => { isi.className = 'p-isi'; isi.innerHTML = `<div class="kosong-p"><b>${j}</b>${p}<div class="baris" style="justify-content:center;margin-top:20px">${x || `<a class="tbl" href="${beranda()}#cokelat">${t('Lihat pilihan cokelat', 'See the chocolates')}</a>${tautWa(t('Tanya lewat WhatsApp', 'Ask on WhatsApp'))}`}</div></div>`; };

  function ringkasan() {
    const b = [[t('Subtotal', 'Subtotal'), D.subtotal, 0]]; if (D.diskon) b.push([t('Potongan website', 'Website discount'), D.diskon, 1]); if (D.potongan) b.push([`Voucher ${e(D.voucher)}`, D.potongan, 1]);
    return `<aside class="struk"><div class="baris" style="justify-content:space-between"><b class="n">${e(D.id)}</b>${lencana(D.status === 'baru' ? D.klaimBayar ? 'cek' : D.habis ? 'batal' : 'baru' : D.status)}</div>
      <ul>${Object.entries(D.item).map(([k, n]) => `<li><span>${e(P.PRODUK(k))}</span><span>${n} ${t('kotak', n > 1 ? 'boxes' : 'box')}</span></li>`).join('')}${D.kartu ? `<li><span>${t('Kartu Memories', 'Memories card')}</span><span>${D.kartu} ${t('ucapan', D.kartu > 1 ? 'messages' : 'message')}</span></li>` : ''}</ul>
      <div class="rinci">${b.length > 1 ? b.map(([n, v, m]) => `<p><span>${n}</span><span>${m ? '−' : ''}${rp(v)}</span></p>`).join('') : ''}<p class="t"><span>Total</span><span>${rp(D.total)}</span></p></div>
      <p class="kecil redup">${e(D.nama)}, ${P.wa('62' + D.wa.replace(/^0/, ''))}<br>${e(D.ambil)}${D.catatan ? `<br>${e(D.catatan)}` : ''}</p>${/tanya|ask/i.test(D.ambil) ? `<p class="kecil redup">${t('Ongkos kirim belum termasuk. Tim Keetha mengabarimu lewat WhatsApp.', 'Delivery is not included. The Keetha team will tell you the cost on WhatsApp.')}</p>` : ''}</aside>`;
  }
  const ganti = () => { const lain = D.metode === 'qris' ? 'tunai' : 'qris'; return D.metodeAda[lain] && !D.klaimBayar ? `<button class="taut" data-a="ganti" data-m="${lain}">${lain === 'tunai' ? t('Ganti ke tunai di outlet', 'Pay cash at the outlet instead') : t('Ganti ke QRIS', 'Pay with QRIS instead')}</button>` : ''; };

  function layar() {
    if (D.status === 'lunas') {
      const akun = D.akun === 'buat' ? `<form class="isian" novalidate style="max-width:340px;margin-top:24px"><p>${t('Buat PIN untuk masuk ke akunmu. Nomor akunnya', 'Create a PIN for your account. Your account number is')} <b>${P.wa('62' + D.wa.replace(/^0/, ''))}</b>.</p><input type="text" autocomplete="username" value="${e(D.wa)}" hidden>
          <div class="k"><label for="pin">${t('PIN baru, 6 angka', 'New PIN, 6 digits')}</label><input id="pin" name="pin" class="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"><span class="pesan-salah" data-s="pin" hidden></span></div><div><button class="tbl">${D.kartu ? t('Simpan dan tulis ucapan', 'Save and write my message') : t('Simpan dan masuk', 'Save and sign in')}</button></div></form>`
        : `<div class="baris" style="margin-top:24px"><a class="tbl" href="akun.html">${D.kartu ? t('Tulis ucapan Memories', 'Write a Memories message') : t('Buka akun saya', 'Open my account')}</a>${tautWa(t('Tanya lewat WhatsApp', 'Ask on WhatsApp'))}</div>`;
      return `<h1>${t('Pembayaran diterima', 'Payment received')}</h1><p class="antar-b">${t(`Terima kasih, ${e(D.nama)}. Pesananmu sedang disiapkan.`, `Thank you, ${e(D.nama)}. We are preparing your order.`)}${D.poin ? ' ' + (D.klaimPoin ? t(`Ada ${D.poin} poin yang bisa kamu klaim di akun.`, `You have ${D.poin} points to claim in your account.`) : t(`${D.poin} poin sudah masuk ke akunmu.`, `${D.poin} points were added to your account.`)) : ''}</p>${akun}`;
    }
    if (D.status === 'batal' || D.habis) return `<h1>${D.status === 'batal' ? t('Pesanan ini dibatalkan', 'This order was cancelled') : t('Batas waktu bayar sudah lewat', 'The payment time has passed')}</h1><p class="antar-b">${t('Belum ada yang perlu kamu bayar. Kalau masih ingin cokelatnya, buat pesanan baru. Kalau kamu sudah telanjur membayar, kabari kami.', 'There is nothing to pay. If you still want the chocolate, place a new order. If you have already paid, please tell us.')}</p><div class="baris" style="margin-top:24px"><a class="tbl" href="${beranda()}#cokelat">${t('Pesan lagi', 'Order again')}</a>${tautWa(t('Saya sudah membayar', 'I have already paid'))}</div>`;
    const batas = D.kadaluarsa && !D.klaimBayar ? `<p class="batas">${t('Bayar sebelum', 'Pay before')} <b>${waktu(D.kadaluarsa)}</b><span id="mundur"></span></p>` : '';
    if (D.klaimBayar) return `<h1>${t('Pembayaranmu sedang dicek', 'We are checking your payment')}</h1><p class="antar-b">${t('Kami sudah mengabari tim Keetha. Halaman ini berubah sendiri begitu pembayarannya cocok.', 'The Keetha team has been notified. This page updates by itself once the payment is matched.')}</p><p class="tunggu"><span class="putar"></span>${t('Menunggu konfirmasi', 'Waiting for confirmation')}</p><div class="baris" style="margin-top:22px">${D.adaBukti ? '' : `<button class="tbl garis" data-a="bayar">${t('Kirim bukti pembayaran', 'Send proof of payment')}</button>`}${tautWa(t('Tanya lewat WhatsApp', 'Ask on WhatsApp'))}</div>`;
    if (!D.total) return `<h1>${t('Tidak ada yang perlu dibayar', 'There is nothing to pay')}</h1><p class="antar-b">${t('Voucher menutup seluruh pesananmu. Tim Keetha akan mengonfirmasinya.', 'Your voucher covers the whole order. The Keetha team will confirm it.')}</p><div class="baris" style="margin-top:22px">${tautWa(t('Hubungi Keetha', 'Contact Keetha'), 'tbl')}</div>`;
    if (D.metode === 'qris' && D.qris) return `<h1>${t('Bayar', 'Pay')} ${rp(D.total)}</h1>${batas}<div class="qris"><div class="qris-k">${D.qris.isi ? `<div class="qr${API.contoh ? ' contoh-qr' : ''}" id="qr">${P.qr(D.qris.isi)}${API.contoh ? `<b>${t('CONTOH', 'SAMPLE')}</b>` : ''}</div>` : `<img class="qr" src="${e(D.qris.gambar)}" alt="${t('Kode QRIS', 'QRIS code')}" width="260" height="260">`}<p><b>QRIS</b> ${e(D.qris.nama || 'Keetha Chocolate')}</p></div>
        <ol><li>${t('Buka aplikasi bank atau e-wallet, lalu pilih bayar QRIS.', 'Open your Indonesian banking or e-wallet app and choose QRIS.')}</li><li>${t('Pindai kodenya. Membayar dari HP yang sama? Simpan gambarnya, lalu unggah dari galeri di aplikasimu.', 'Scan the code. Paying on this same phone? Save the image, then upload it from your gallery in the app.')}</li><li>${t(`Pastikan nominalnya <b>${rp(D.total)}</b> dan nama penerimanya benar sebelum membayar.`, `Check that the amount is <b>${rp(D.total)}</b> and the merchant name is right before paying.`)}</li></ol></div>
      <div class="baris">${D.qris.otomatis ? `<p class="tunggu" style="margin:0"><span class="putar"></span>${t('Menunggu pembayaran. Halaman ini berubah sendiri.', 'Waiting for payment. This page updates by itself.')}</p>` : `<button class="tbl" data-a="bayar">${t('Saya sudah bayar', 'I have paid')}</button>`}${D.qris.isi ? `<button class="tbl garis" data-a="simpan">${t('Simpan gambar QR', 'Save QR image')}</button>` : `<a class="tbl garis" href="${e(D.qris.gambar)}" target="_blank" rel="noopener">${t('Buka gambar QR', 'Open QR image')}</a>`}</div><div class="baris" style="margin-top:14px">${ganti()}${tautWa(t('Butuh bantuan?', 'Need help?'))}</div>`;
    if (D.metode === 'tunai') return `<h1>${t('Bayar', 'Pay')} ${rp(D.total)} ${t('di outlet', 'at the outlet')}</h1>${batas}<p class="antar-b">${t('Tunjukkan kode pesanan ini ke tim Keetha saat datang.', 'Show this order code to the Keetha team when you arrive.')}</p><p class="kode-b">${e(D.id)}</p>
      <p><b>Keetha Chocolate</b><br>Perumahan Gunung Batu E11, Sumbersari, Jember, Jawa Timur 68121</p>${(P.B === 'en' && D.info.en || D.info.id) ? `<p class="info" style="margin-top:16px">${e(P.B === 'en' && D.info.en || D.info.id).replace(/\n/g, '<br>')}</p>` : ''}
      <div class="baris" style="margin-top:22px"><a class="tbl" href="https://www.google.com/maps/search/?api=1&query=Keetha%20Chocolate%20Jember" target="_blank" rel="noopener">${t('Buka petunjuk arah', 'Get directions')}</a>${ganti()}${tautWa(t('Tanya lewat WhatsApp', 'Ask on WhatsApp'))}</div>`;
    return `<h1>${t('Pesananmu sudah kami catat', 'We have your order')}</h1><p class="antar-b">${t('Pembayaran online sedang tidak tersedia. Tim Keetha akan mengabarimu cara membayarnya.', 'Online payment is not available right now. The Keetha team will tell you how to pay.')}</p><div class="baris" style="margin-top:22px">${tautWa(t('Hubungi Keetha', 'Contact Keetha'), 'tbl')}${ganti()}</div>`;
  }
  function gambar(paksa) {
    const kini = JSON.stringify([D, P.B]); if (kini === jejak && !paksa) return; const baru = !jejak || JSON.parse(jejak)[0].status !== D.status; jejak = kini;
    kerangka(); isi.className = 'p-isi'; isi.innerHTML = `<div class="bayar${baru ? ' masuk-hal' : ''}"><section>${layar()}${API.contoh && D.status === 'baru' && !D.habis ? `<p class="info" style="margin-top:28px">${t('Untuk mencoba: buka portal admin, pesanan ini muncul di sana bersama notifikasinya. Setelah ditandai lunas, halaman ini ikut berubah.', 'To try it out: open the admin portal, where this order appears with its notification. Once marked as paid, this page updates.')} <a class="taut" href="admin.html" target="_blank">${t('Buka portal admin', 'Open the admin portal')}</a></p>` : ''}</section>${ringkasan()}</div>`;
    hitungMundur(); const f = $('form', isi);
    if (f) f.onsubmit = ev => { ev.preventDefault(); kerja($('.tbl', f), async () => { const r = await API.panggil('bayar.pin', { ...kredensial(), pin: f.pin.value }); try { localStorage.setItem('keetha-akun', r.token); sessionStorage.removeItem('keetha-akun-3'); } catch (x) {} location.href = 'akun.html'; }, f); };
  }
  function hitungMundur() {
    clearInterval(detik); const el = $('#mundur'); if (!el) return;
    const f = () => { const s = Math.floor((new Date(D.kadaluarsa) - Date.now()) / 1000); if (s <= 0) { clearInterval(detik); return segar(); } const j = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); el.textContent = ' (' + (j ? t(`${j} jam ${m} menit lagi`, `${j} h ${m} min left`) : t(`${m} menit ${s % 60} detik lagi`, `${m} min ${s % 60} s left`)) + ')'; }; f(); detik = setInterval(f, 1000);
  }
  /* halaman menyegarkan diri selama terlihat, sampai lunas atau batal */
  const jadwal = () => { clearTimeout(jam); if (!D || D.status !== 'baru' || D.habis) return; jam = setTimeout(() => document.hidden ? jadwal() : segar(), API.contoh ? 4000 : D.qris && D.qris.otomatis ? 6000 : 25000); };
  async function segar() {
    try { D = await API.panggil('bayar.lihat', kredensial()); gambar(); }
    catch (x) { if (D) return jadwal(); jejak = ''; if (x.code === 'TIDAK_ADA') return kosong(t('Pesanan tidak ditemukan', 'Order not found'), t('Pastikan tautannya lengkap, sama seperti yang kamu terima.', 'Please check that the link is complete.')); return kosong(t('Belum bisa memuat', 'Could not load'), e(P.galat(x)), `<button class="tbl" onclick="location.reload()">${t('Coba lagi', 'Try again')}</button>${tautWa(t('Hubungi Keetha', 'Contact Keetha'))}`); }
    jadwal();
  }
  addEventListener('visibilitychange', () => { if (!document.hidden && D && D.status === 'baru') segar(); });

  /* gambar QR untuk diunggah ke aplikasi bank dari galeri */
  async function simpanGambar() {
    const c = document.createElement('canvas'), W = c.width = 900, H = c.height = 1180, g = c.getContext('2d'); await document.fonts.ready; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#4a1520'; g.textAlign = 'center';
    g.font = '600 44px Manrope, sans-serif'; g.fillText('QRIS', W / 2, 78); g.font = '500 34px Manrope, sans-serif'; g.fillText(D.qris.nama || 'Keetha Chocolate', W / 2, 128);
    const q = qrcode(0, 'M'); q.addData(D.qris.isi); q.make(); const n = q.getModuleCount(), u = Math.floor(740 / n), x0 = (W - u * n) / 2, y0 = 170; g.fillStyle = '#000'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect(x0 + x * u, y0 + y * u, u, u);
    g.fillStyle = '#4a1520'; g.font = '700 62px Manrope, sans-serif'; g.fillText(rp(D.total), W / 2, 1030); g.font = '500 32px Manrope, sans-serif'; g.fillText(D.id + (API.contoh ? t(' (contoh)', ' (sample)') : ''), W / 2, 1090);
    /* browser bawaan Instagram dan sejenisnya sering menolak unduhan, jadi gambarnya juga ditampilkan */
    c.toBlob(b => { if (!P.bingkai) P.unduh(b, `QRIS-Keetha-${D.id}.png`); }, 'image/png');
    P.dialog(`<h2>${t('Gambar QR', 'QR image')}</h2><p class="redup">${t('Kalau tidak tersimpan otomatis, tekan lama gambar ini lalu pilih simpan.', 'If it was not saved automatically, press and hold the image, then choose save.')}</p><img src="${c.toDataURL('image/png')}" alt="${t('Kode QRIS pesanan', 'QRIS code for order')} ${e(D.id)}" width="900" height="1180" style="width:min(100%,270px);margin:16px auto 0;border:1px solid var(--garis);border-radius:10px"><div class="baris" style="justify-content:center"><button class="tbl" data-tutup>${t('Selesai', 'Done')}</button></div>`);
  }
  function dialogBayar() {
    let bukti = ''; const d = P.dialog(`<h2>${t('Konfirmasi pembayaran', 'Confirm your payment')}</h2><p class="redup">${t('Lampirkan tangkapan layar bukti bayar supaya lebih cepat dicek. Boleh dilewati.', 'Attach a screenshot of the receipt so we can check it faster. You can skip this.')}</p><form class="isian" novalidate style="margin-top:18px"><div class="unggah"><label for="bukti"><b id="n-bukti">${t('Pilih gambar bukti', 'Choose the receipt image')}</b><span>${t('JPG atau PNG', 'JPG or PNG')}</span></label><input type="file" id="bukti" accept="image/*"></div><span class="pesan-salah" id="s-bukti" hidden></span><div class="baris" style="margin-top:0"><button class="tbl">${t('Kirim konfirmasi', 'Send confirmation')}</button><button type="button" class="taut" data-tutup>${t('Batal', 'Cancel')}</button></div></form>`), f = $('form', d);
    $('#bukti', d).onchange = async ev => { const b = ev.target.files[0], s = $('#s-bukti', d); s.hidden = true; if (!b) return; try { bukti = await P.kecilkan(b); $('#n-bukti', d).textContent = b.name; } catch (x) { s.textContent = t('Gambar ini tidak bisa dibaca.', 'This image cannot be read.'); s.hidden = false; } };
    f.onsubmit = ev => { ev.preventDefault(); kerja($('.tbl', f), async () => { D = await API.panggil('bayar.klaim', { ...kredensial(), bukti: bukti.split(',')[1] || '' }); d.close(); gambar(); jadwal(); API.panggil('notif.kuras').catch(() => {}); scrollTo(0, 0); }, f); };
  }
  isi.addEventListener('click', ev => {
    const b = ev.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'ganti') kerja(b, async () => { D = await API.panggil('bayar.metode', { ...kredensial(), metode: b.dataset.m }); gambar(); jadwal(); });
    if (b.dataset.a === 'simpan') kerja(b, simpanGambar); if (b.dataset.a === 'bayar') dialogBayar();
  });
  $$('[data-b]').forEach(b => { b.onclick = () => { P.B = b.dataset.b; try { localStorage.setItem('keetha-bahasa', P.B); } catch (x) {} D ? gambar(true) : mulai(); }; });

  function mulai() {
    const m = /^#([\w-]+)\.([A-Z0-9]+)$/i.exec(location.hash); let a = null; try { a = JSON.parse(localStorage.getItem('keetha-pesanan')); } catch (x) {}
    if (m) { id = m[1]; kunci = m[2]; try { localStorage.setItem('keetha-pesanan', JSON.stringify([id, kunci])); } catch (x) {} } else if (a) { [id, kunci] = a; }
    kerangka(); if (!id) return kosong(t('Belum ada pesanan', 'No order yet'), t('Halaman ini terbuka setelah kamu membuat pesanan.', 'This page opens after you place an order.'));
    isi.className = 'p-isi'; isi.innerHTML = '<div class="rangka"></div>'; segar().then(() => { if (D && D.status === 'baru') API.panggil('notif.kuras').catch(() => {}); });
  }
  addEventListener('hashchange', () => { D = null; jejak = ''; mulai(); }); mulai();
})();
