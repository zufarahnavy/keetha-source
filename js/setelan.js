/* Menu Setelan di portal admin: harga & diskon, pembayaran, notifikasi, poin & hadiah, Memories, SEO. Tiap bagian disimpan sendiri. */
window.Setelan = (() => {
  const { $, $$, e, rp, tgl, wa, kerja } = Portal, P = Portal;
  const BAGIAN = [['harga', 'Harga dan diskon'], ['bayar', 'Pembayaran'], ['notif', 'Notifikasi'], ['poin', 'Poin dan hadiah'], ['memo', 'Memories'], ['seo', 'SEO dan domain']];
  let bagian = 'harga', D, tulis, wadah, hal = 'index.html', bhs = 'id', drafSeo = null;

  /* ---------- isian ---------- */
  const galat = k => `<span class="pesan-salah" data-s="${k}" hidden></span>`;
  const k = (nama, label, v, o = {}) => `<div class="k${o.penuh ? ' penuh' : ''}"><label for="s-${nama}">${label}</label><input id="s-${nama}" name="${nama}" type="${o.tipe || 'text'}" ${o.tipe === 'number' ? `inputmode="numeric" min="${o.min || 0}"${o.langkah ? ` step="${o.langkah}"` : ''}` : ''} ${o.isi ? `placeholder="${e(o.isi)}"` : ''} ${o.maks ? `maxlength="${o.maks}"` : ''} value="${e(v)}" autocomplete="off">${o.bantu ? `<span class="bantu">${o.bantu}</span>` : ''}${galat(nama)}</div>`;
  const ang = (n, l, v, bantu, o) => k(n, l, v, { tipe: 'number', bantu, ...o }), hari = (n, l, v, bantu) => k(n, l, v, { tipe: 'date', bantu });
  const area = (nama, label, v, bantu, o = {}) => `<div class="k${o.penuh === false ? '' : ' penuh'}"><label for="s-${nama}">${label}</label><textarea id="s-${nama}" name="${nama}" rows="${o.baris || 3}" ${o.maks ? `maxlength="${o.maks}"` : ''} ${o.isi ? `placeholder="${e(o.isi)}"` : ''} style="min-height:0">${e(v)}</textarea>${bantu ? `<span class="bantu">${bantu}</span>` : ''}${galat(nama)}</div>`;
  const saklar = (nama, label, on, bantu) => `<label class="saklar penuh"><span><b>${label}</b>${bantu ? `<small>${bantu}</small>` : ''}</span><input type="checkbox" role="switch" name="${nama}" ${on ? 'checked' : ''}><i aria-hidden="true"></i></label>${galat(nama)}`;
  const pilih = (nama, label, v, opsi, penuh = true) => `<fieldset class="k pilihan${penuh ? ' penuh' : ''}"><legend>${label}</legend><div>${opsi.map(([a, b, c]) => `<label><input type="radio" name="${nama}" value="${a}" ${a === v ? 'checked' : ''}><span><b>${b}</b>${c ? `<small>${c}</small>` : ''}</span></label>`).join('')}</div></fieldset>`;
  const rahasia = (nama, label, bantu) => { const ada = D.rahasia[nama]; return `<div class="k penuh" data-rahasia="${nama}"><label for="s-${nama}">${label}</label><div class="gabung"><input id="s-${nama}" type="password" autocomplete="new-password" placeholder="${ada ? 'Tersimpan: ' + e(ada) : 'Belum diisi'}"><button type="button" class="tbl garis" data-simpan-rahasia>Simpan kunci</button></div><span class="bantu">${bantu}${ada ? ' <button type="button" class="taut" data-hapus-rahasia>Hapus kunci</button>' : ''}</span></div>`; };
  const simpanBar = (x = '') => `<div class="penuh baris"><button class="tbl">Simpan</button>${x}</div>`;
  const f1 = (isi, sesudah = '') => `<form class="isian set" novalidate>${isi}</form>${sesudah}`;
  const nilai = f => { const o = {}; $$('[name]', f).forEach(i => { if (i.type === 'radio') { if (i.checked) o[i.name] = i.value; } else o[i.name] = i.type === 'checkbox' ? i.checked : i.value; }); return o; };

  /* ---------- 1. harga & diskon ---------- */
  const B = {};
  B.harga = {
    isi: s => { const d = s.diskonWeb; return f1(`<h2>Harga cokelat</h2>${Object.keys(s.harga).map(x => ang('h_' + x, `${P.PRODUK(x)} (Rp)`, s.harga[x])).join('')}
      <h2>Kartu Memories</h2>${ang('hargaKartu', 'Biaya per ucapan (Rp)', s.hargaKartu, 'Satu kartu dipakai untuk satu ucapan. Isi 0 kalau sedang digratiskan.')}
      <h2>Diskon pembelian lewat website</h2>${saklar('aktif', 'Aktifkan diskon website', d.aktif, 'Hanya untuk pesanan dari website. Pesanan yang kamu catat sendiri tidak ikut terpotong.')}
      ${pilih('jenis', 'Jenis potongan', d.jenis, [['persen', 'Persen'], ['rupiah', 'Rupiah']])}${ang('nilai', '<span data-satuan>Besar potongan</span>', d.nilai)}${ang('minBelanja', 'Minimal belanja cokelat (Rp)', d.minBelanja, 'Isi 0 kalau tanpa minimal.')}${ang('maks', 'Potongan paling besar (Rp)', d.maks, 'Isi 0 kalau tanpa batas.')}
      ${hari('mulai', 'Mulai tanggal', d.mulai, 'Kosongkan kalau berlaku terus.')}${hari('akhir', 'Sampai tanggal', d.akhir)}${saklar('kartu', 'Kartu Memories ikut didiskon', d.kartu)}<p class="info penuh" data-contoh></p>${simpanBar()}`); },
    hidup: f => { const n = nilai(f), c = +n.h_dark + +n.h_matcha, b = +n.hargaKartu, das = c + (n.kartu ? b : 0); let d = 0; if (n.aktif && c >= +n.minBelanja) { d = n.jenis === 'rupiah' ? +n.nilai : Math.round(das * Math.min(100, +n.nilai) / 100); if (+n.maks) d = Math.min(d, +n.maks); d = Math.min(d, das); } $('[data-satuan]', f).textContent = n.jenis === 'rupiah' ? 'Besar potongan (Rp)' : 'Besar potongan (%)'; f.elements.maks.closest('.k').hidden = n.jenis === 'rupiah'; $('[data-contoh]', f).innerHTML = `Contoh: 1 Dark, 1 Matcha, dan 1 kartu Memories seharga ${rp(c + b)}. ${d ? `Dipotong ${rp(d)}, pembeli membayar <b>${rp(c + b - d)}</b>.` : `Pembeli membayar <b>${rp(c + b)}</b>${n.aktif ? ', belum memenuhi syarat diskon' : ', diskon sedang tidak aktif'}.`}`; },
    kirim: f => { const n = nilai(f), harga = {}; Object.keys(D.setelan.harga).forEach(x => { harga[x] = n['h_' + x]; }); return { harga, hargaKartu: n.hargaKartu, diskonWeb: { aktif: n.aktif, jenis: n.jenis, nilai: n.nilai, minBelanja: n.minBelanja, maks: n.jenis === 'rupiah' ? 0 : n.maks, mulai: n.mulai, akhir: n.akhir, kartu: n.kartu } }; }
  };

  /* ---------- 2. pembayaran ---------- */
  B.bayar = {
    isi: s => { const b = s.bayar; return f1(`<h2>Cara bayar yang ditawarkan</h2>${saklar('qris', 'QRIS', b.qris, 'Pembeli melihat QR dengan nominal yang sudah terisi sesuai pesanannya.')}${saklar('tunai', 'Tunai di outlet', b.tunai, 'Pembeli mendapat kode pesanan untuk ditunjukkan saat datang.')}
      <h2>Sumber QRIS</h2>${pilih('qrisMode', 'QRIS dinamis dibuat dari', b.qrisMode, [['toko', 'QRIS toko', 'Tanpa biaya gateway. Kamu mencocokkan mutasi lalu menandai lunas.'], ['midtrans', 'Midtrans', 'Lunas otomatis. Butuh akun merchant Midtrans yang sudah aktif.']])}
      <div class="penuh isian" data-mode="toko"><div class="k"><div class="unggah"><label for="s-gambar"><b>Unggah gambar QRIS toko</b><span>Foto atau tangkapan layar QRIS milik Keetha. Gambarnya dibaca di HP atau laptop ini saja.</span></label><input type="file" id="s-gambar" accept="image/*"></div></div>${area('qrisIsi', 'Isi QRIS', b.qrisIsi, 'Terisi sendiri dari gambar. Dimulai dengan 000201.', { baris: 3 })}<p class="info" data-qris></p>
        <p class="bantu">Nominal disisipkan ke QRIS toko, uangnya tetap masuk ke rekening merchant yang sama. Sebelum dipakai pembeli, coba dulu bayar Rp 1.000 dari dua aplikasi berbeda, karena belum tentu semua aplikasi menerimanya.</p></div>
      <div class="penuh isian" data-mode="midtrans">${rahasia('MIDTRANS_KEY', 'Server Key Midtrans', 'Ambil di dashboard Midtrans, menu Settings lalu Access Keys. Disimpan di server, tidak pernah tampil utuh lagi.')}${saklar('produksi', 'Mode produksi', b.produksi, 'Matikan selama uji coba dengan kunci sandbox.')}<div class="baris"><button type="button" class="tbl garis" data-tes="midtrans">Tes Server Key</button></div><p class="bantu">Supaya status lunas masuk lebih cepat, tempel alamat ini di Payment Notification URL Midtrans: <code>${e(KEETHA.GAS_URL || 'alamat /exec Apps Script, tersedia setelah server terpasang')}</code></p></div>
      <h2>Aturan pesanan</h2>${ang('batasJam', 'Batas waktu bayar (jam)', b.batasJam, 'Lewat dari ini pesanan dibatalkan otomatis, kecuali pembeli sudah menekan Saya sudah bayar. Isi 0 kalau tanpa batas.')}<div class="k"></div>
      ${area('infoTunai', 'Info untuk yang bayar di outlet', b.infoTunai, 'Contoh: jam buka outlet.', { maks: 300, penuh: false })}${area('infoTunaiEn', 'Versi bahasa Inggris', b.infoTunaiEn, 'Boleh kosong.', { maks: 300, penuh: false })}${simpanBar()}`); },
    hidup: f => {
      const n = nilai(f), p = $('[data-qris]', f); $$('[data-mode]', f).forEach(x => { x.hidden = x.dataset.mode !== n.qrisMode; });
      const q = n.qrisIsi.trim() ? KL.periksaQris(n.qrisIsi) : null; p.className = 'info' + (q && q.salah ? ' gagal' : ''); p.innerHTML = !q ? 'QRIS toko belum diisi, jadi pilihan QRIS belum tampil di website.' : q.salah ? e(q.salah) : `Terbaca: <b>${e(q.nama)}</b>, ${e(q.kota)}. <button type="button" class="taut" data-coba-qris>Coba QR Rp 1.000</button>`;
    },
    siap: f => { $('#s-gambar', f).onchange = async ev => { const b = ev.target.files[0]; if (!b) return; try { f.elements.qrisIsi.value = await bacaQr(b); f.dispatchEvent(new Event('input')); P.toast('QRIS terbaca. Tekan Simpan.'); } catch (x) { P.toast('QR di gambar ini tidak terbaca. Coba gambar yang lebih tajam dan lurus.'); } ev.target.value = ''; }; },
    klik: (t, f) => { if (t.matches('[data-coba-qris]')) P.dialog(`<h2>QR uji Rp 1.000</h2><p class="redup">Pindai dengan aplikasi bank atau e-wallet. Pastikan nama merchant benar dan nominal terisi 1.000.</p><div class="qris-k" style="margin:18px auto 0"><div class="qr">${P.qr(KL.qrisNominal(f.elements.qrisIsi.value, 1000))}</div></div><div class="baris"><button class="tbl" data-tutup>Tutup</button></div>`); },
    kirim: f => { const n = nilai(f); return { bayar: { qris: n.qris, tunai: n.tunai, qrisMode: n.qrisMode, qrisIsi: n.qrisIsi, produksi: n.produksi, batasJam: n.batasJam, infoTunai: n.infoTunai, infoTunaiEn: n.infoTunaiEn } }; }
  };
  const muatSkrip = s => new Promise((ok, no) => { const x = document.createElement('script'); x.src = s; x.onload = ok; x.onerror = no; document.head.append(x); });
  async function bacaQr(berkas) {
    if (!window.jsQR) await muatSkrip('js/jsqr.js'); if (!window.qrcode) await muatSkrip('js/qrcode.js');
    const u = URL.createObjectURL(berkas), i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = u; });
    for (const maks of [1000, 1800, 600]) { const s = Math.min(1, maks / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = i.naturalWidth * s; c.height = i.naturalHeight * s; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, c.width, c.height); const h = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height); if (h && h.data) { URL.revokeObjectURL(u); return h.data; } }
    throw new Error('tidak terbaca');
  }

  /* ---------- 3. notifikasi ---------- */
  const ACARA = [['pesanan', 'Pesanan baru dari website'], ['bayar', 'Pembeli sudah membayar'], ['tukar', 'Penukaran poin'], ['ucapan', 'Ucapan Memories baru']];
  B.notif = {
    isi: s => { const n = s.notif; return f1(`<p class="penuh redup">Lonceng di portal ini selalu mencatat semuanya. Di sini kamu mengatur apa yang juga dikirim ke WhatsApp dan email.</p>
      <h2>WhatsApp lewat Fonnte</h2>${saklar('wa', 'Kirim ke WhatsApp admin', n.wa)}${rahasia('FONNTE_TOKEN', 'Token perangkat Fonnte', 'Ambil di dashboard Fonnte, menu Device. Nomor pengirimnya harus berstatus terhubung.')}
      ${area('nomor', 'Nomor admin yang dikabari', n.nomor.map(wa).join('\n'), 'Satu nomor per baris, paling banyak 5.', { baris: 3, isi: '0812-3456-7890' })}<div class="penuh"><button type="button" class="tbl garis" data-tes="wa">Kirim tes WhatsApp</button></div>
      <h2>Email</h2>${saklar('email', 'Kirim ke Gmail admin', n.email, 'Dikirim dari akun Google yang memasang server ini. Akun Gmail biasa dibatasi 100 penerima per hari.')}${area('surel', 'Alamat email yang dikabari', n.surel.join('\n'), 'Satu alamat per baris, paling banyak 5.', { baris: 2, isi: 'nama@gmail.com' })}<div class="penuh"><button type="button" class="tbl garis" data-tes="email">Kirim tes email</button></div>
      <h2>Kejadian yang dikirim</h2>${ACARA.map(([a, l]) => saklar('a_' + a, l, n.acara[a])).join('')}${saklar('pembeli', 'Kabari pembeli saat pembayarannya diterima', n.pembeli, 'WhatsApp otomatis berisi poin dan tautan pesanannya. Hanya untuk pesanan dari website.')}${simpanBar()}`,
      `<h2 style="margin:44px 0 8px">Riwayat kirim terakhir</h2>${D.antrian.length ? `<table class="tbl-t"><thead><tr><th>Waktu</th><th>Tujuan</th><th>Isi</th><th>Status</th></tr></thead><tbody>${D.antrian.map(x => `<tr><td data-l="Waktu" class="n">${jam(x.dibuat)}</td><td data-l="Tujuan"><span>${e(x.kanal === 'wa' ? wa(x.tujuan) : x.tujuan)}<small>${x.kanal === 'wa' ? 'WhatsApp' : 'Email'}</small></span></td><td data-l="Isi">${e(x.subjek || 'Kabar untuk pembeli')}</td><td data-l="Status"><span>${P.lencana(x.status)}${x.galat ? `<small>${e(x.galat)}</small>` : ''}</span></td></tr>`).join('')}</tbody></table>` : '<p class="redup">Belum ada kabar yang dikirim.</p>'}`); },
    kirim: f => { const n = nilai(f), acara = {}; ACARA.forEach(([a]) => { acara[a] = n['a_' + a]; }); return { notif: { wa: n.wa, email: n.email, pembeli: n.pembeli, nomor: n.nomor.split(/[\n,;]+/), surel: n.surel.split(/[\n,;]+/), acara } }; }
  };
  const jam = s => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(s));

  /* ---------- 4. poin & hadiah ---------- */
  const JENIS = [['kartu', 'Kartu Memories'], ['potongan', 'Potongan harga'], ['barang', 'Barang atau lainnya']];
  const kartuHadiah = (g, i) => { const id = 'g' + i, x = (n, l, v, tipe, b) => `<div class="k"><label for="${id}-${n}">${l}</label><input id="${id}-${n}" data-g="${n}" type="${tipe || 'text'}" ${tipe ? 'inputmode="numeric" min="0"' : ''} value="${e(v ?? '')}" ${b ? `placeholder="${b}"` : ''}></div>`; return `<li class="hd" data-id="${e(g.id || '')}"><div class="hd-a"><b>${e(g.nama || 'Hadiah baru')}</b><label class="saklar mini"><span class="kecil">Aktif</span><input type="checkbox" role="switch" data-g="aktif" ${g.aktif !== false ? 'checked' : ''} aria-label="Aktif: ${e(g.nama || 'hadiah baru')}"><i aria-hidden="true"></i></label><button type="button" class="taut" data-hapus>Hapus</button></div>
      <div class="hd-i">${x('nama', 'Nama hadiah', g.nama)}${x('namaEn', 'Nama bahasa Inggris', g.namaEn)}<div class="k"><label for="${id}-jenis">Jenis</label><select id="${id}-jenis" data-g="jenis">${JENIS.map(([a, l]) => `<option value="${a}" ${a === (g.jenis || 'barang') ? 'selected' : ''}>${l}</option>`).join('')}</select></div>${x('poin', 'Harga poin', g.poin, 'number')}${x('nilai', 'Nilai potongan (Rp)', g.nilai || '', 'number')}${x('stok', 'Stok', g.stok, 'number', 'Tanpa batas')}${x('berlaku', 'Kode berlaku (hari)', g.berlaku || '', 'number', 'Tanpa batas')}${x('cara', 'Cara klaim', g.cara, '', 'Contoh: tunjukkan kode di outlet')}${x('caraEn', 'Cara klaim, bahasa Inggris', g.caraEn)}</div></li>`; };
  B.poin = {
    isi: s => { const p = s.poin; return f1(`<h2>Program poin</h2>${saklar('aktif', 'Program poin aktif', p.aktif, 'Kalau dimatikan, belanja baru tidak menghasilkan poin dan penukaran ditutup. Poin yang sudah ada tetap tersimpan.')}${hari('mulai', 'Periode mulai', p.mulai, 'Kosongkan kalau berjalan terus.')}${hari('akhir', 'Periode berakhir', p.akhir, 'Di luar periode ini, belanja tidak menghasilkan poin.')}
      <h2>Pembagian poin</h2>${ang('rupiahPerPoin', 'Belanja untuk 1 poin (Rp)', p.rupiahPerPoin, '', { min: 100 })}${ang('minBelanja', 'Minimal belanja dapat poin (Rp)', p.minBelanja, 'Isi 0 kalau tanpa minimal.')}${ang('maksPerPesanan', 'Poin paling banyak per pesanan', p.maksPerPesanan, 'Isi 0 kalau tanpa batas.')}${ang('bonusDaftar', 'Bonus akun baru (poin)', p.bonusDaftar, 'Diberikan sekali saat pembayaran pertama lunas.')}${saklar('hitungKartu', 'Biaya kartu Memories ikut dihitung', p.hitungKartu)}
      <h2>Periode poin ganda</h2>${ang('kali', 'Poin dikali', p.kali, 'Isi 1 kalau tidak ada promo.', { min: 1, langkah: '0.5' })}<div class="k"></div>${hari('kaliMulai', 'Mulai', p.kaliMulai)}${hari('kaliAkhir', 'Sampai', p.kaliAkhir)}<p class="info penuh" data-contoh></p>
      <h2>Cara poin masuk dan masa berlakunya</h2>${pilih('cara', 'Poin dari pesanan lunas', p.cara, [['otomatis', 'Masuk otomatis', 'Langsung menambah saldo.'], ['klaim', 'Diklaim pembeli', 'Pembeli menekan tombol Klaim poin di akunnya.']])}${ang('batasKlaim', 'Batas waktu klaim (hari)', p.batasKlaim, 'Lewat dari ini poinnya hangus.', { min: 1 })}${ang('hangusBulan', 'Poin hangus setelah (bulan)', p.hangusBulan, 'Isi 0 kalau tidak pernah hangus. Berlaku untuk poin yang masuk setelah disimpan.')}
      <h2>Penukaran</h2>${ang('maksTukarBulan', 'Penukaran paling banyak per bulan', p.maksTukarBulan, 'Per pelanggan. Isi 0 kalau tanpa batas.')}<div class="k"></div>${ang('poinPerpanjang', 'Poin untuk memperpanjang ucapan', s.poinPerpanjang)}${ang('hariPerpanjang', 'Lama perpanjangan (hari)', s.hariPerpanjang, '', { min: 1 })}
      <h2>Hadiah yang bisa diklaim</h2><p class="penuh redup" style="margin-top:-10px">Kartu Memories langsung masuk ke akun. Potongan harga menjadi kode voucher untuk dipakai di keranjang. Barang diklaim dengan menunjukkan kode ke timmu.</p><ul class="penuh hds" id="hds">${s.hadiah.map(kartuHadiah).join('')}</ul><div class="penuh"><button type="button" class="tbl garis" data-tambah>Tambah hadiah</button></div>${simpanBar()}`); },
    hidup: f => {
      const n = nilai(f), h = D.hariIni, das = 235000 - (n.hitungKartu ? 0 : D.setelan.hargaKartu), aktif = n.aktif && (!n.mulai || h >= n.mulai) && (!n.akhir || h <= n.akhir) && das >= +n.minBelanja, ganda = +n.kali > 1 && (!n.kaliMulai || h >= n.kaliMulai) && (!n.kaliAkhir || h <= n.kaliAkhir);
      let x = aktif ? Math.floor(das / Math.max(1, +n.rupiahPerPoin)) : 0; if (ganda) x = Math.floor(x * n.kali); if (+n.maksPerPesanan) x = Math.min(x, +n.maksPerPesanan);
      $('[data-contoh]', f).innerHTML = `Contoh hari ini: belanja ${rp(235000)} (1 Dark, 1 Matcha, 1 kartu Memories) menghasilkan <b>${x} poin</b>${ganda && x ? `, sudah dikali ${n.kali}` : ''}.`; f.elements.batasKlaim.closest('.k').hidden = n.cara !== 'klaim';
      $$('.hd', f).forEach(li => { const j = $('[data-g=jenis]', li).value; $('[data-g=nilai]', li).closest('.k').hidden = j !== 'potongan'; $$('[data-g=berlaku],[data-g=cara],[data-g=caraEn]', li).forEach(i => { i.closest('.k').hidden = j === 'kartu'; }); $('.hd-a b', li).textContent = $('[data-g=nama]', li).value || 'Hadiah baru'; });
    },
    klik: (t, f) => { if (t.matches('[data-tambah]')) { $('#hds', f).insertAdjacentHTML('beforeend', kartuHadiah({ jenis: 'barang' }, Date.now())); f.dispatchEvent(new Event('input')); $('#hds li:last-child [data-g=nama]', f).focus(); } if (t.matches('[data-hapus]')) t.closest('.hd').remove(); },
    kirim: f => { const n = nilai(f), { poinPerpanjang, hariPerpanjang, ...poin } = n; return { poin, poinPerpanjang, hariPerpanjang, hadiah: $$('.hd', f).map(li => { const o = { id: li.dataset.id }; $$('[data-g]', li).forEach(i => { o[i.dataset.g] = i.type === 'checkbox' ? i.checked : i.value; }); return o; }) }; }
  };

  /* ---------- 5. Memories ---------- */
  B.memo = {
    isi: s => f1(`<h2>Masa berlaku ucapan</h2>${ang('masaBerlaku', 'Bisa dibuka selama (hari)', s.masaBerlaku, 'Dihitung dari tanggal ucapan bisa dibuka. Berlaku untuk ucapan baru.', { min: 1 })}${ang('masaTenggang', 'Masa tenggang (hari)', s.masaTenggang, 'Ucapan sudah tertutup, tapi masih bisa diperpanjang. Setelah itu foto dan videonya dihapus.')}<p class="penuh redup">Biaya per ucapan ada di bagian Harga dan diskon. Kartu QR-nya bisa dicetak di <a class="taut" href="kartu.html">halaman cetak kartu</a>.</p>${simpanBar()}`),
    kirim: f => nilai(f)
  };

  /* ---------- 6. SEO & domain ---------- */
  const NAMA_HAL = { 'index.html': 'Beranda', 'memories.html': 'Memories', 'jurnal-apa-itu-nama-chocolate.html': 'Jurnal: nama chocolate', 'jurnal-cara-menikmati.html': 'Jurnal: cara menikmati', 'jurnal-dari-buah-kakao.html': 'Jurnal: buah kakao', 'privasi.html': 'Kebijakan privasi' };
  const kunciHal = () => bhs + '/' + hal, bawaan = () => HALAMAN_SEO[kunciHal()] || { judul: '', desk: '' };
  B.seo = {
    isi: s => { const o = s.seo; drafSeo = JSON.parse(JSON.stringify(o.halaman || {})); return f1(`<p class="penuh redup">Isi ini membantu Google memahami halamanmu dan mengatur tampilannya di hasil pencarian. Kapan muncul dan di urutan berapa tetap ditentukan Google.</p>
      <h2>Alamat website</h2>${k('domain', 'Domain', o.domain, { isi: 'www.keethachocolate.id', bantu: 'Bisa .id, .co.id, atau .com. Boleh diganti kapan saja, semua tautan di website ikut berubah saat diterapkan.', penuh: true })}
      ${saklar('indeks', 'Izinkan muncul di Google', o.indeks, 'Matikan selama website belum siap dilihat umum.')}
      <h2>Judul dan deskripsi</h2><div class="k"><label for="s-hal">Halaman</label><select id="s-hal" data-bebas>${KL.HALAMAN.map(x => `<option value="${x}" ${x === hal ? 'selected' : ''}>${NAMA_HAL[x]}</option>`).join('')}</select></div><div class="k"><label for="s-bhs">Bahasa</label><select id="s-bhs" data-bebas><option value="id" ${bhs === 'id' ? 'selected' : ''}>Indonesia</option><option value="en" ${bhs === 'en' ? 'selected' : ''}>Inggris</option></select></div>
      <div class="k penuh"><label for="s-judul">Judul</label><input id="s-judul" data-bebas maxlength="120" autocomplete="off"><span class="bantu" data-n="judul"></span></div><div class="k penuh"><label for="s-desk">Deskripsi</label><textarea id="s-desk" data-bebas maxlength="320" rows="3" style="min-height:0"></textarea><span class="bantu" data-n="desk"></span></div>
      <div class="penuh pratinjau"><figure><figcaption>Kira-kira di Google</figcaption><div class="g-hasil"><small data-g-url></small><b data-g-judul></b><p data-g-desk></p></div></figure><figure><figcaption>Saat dibagikan di WhatsApp</figcaption><div class="w-hasil"><img src="img/og.jpg" alt="" width="1200" height="630"><div><b data-g-judul></b><p data-g-desk></p><small data-g-dom></small></div></div></figure></div>
      <h2>Verifikasi dan statistik</h2>${k('google', 'Kode Google Search Console', o.google, { bantu: 'Pilih metode Tag HTML, lalu tempel seluruh tag atau isinya saja.' })}${k('bing', 'Kode Bing Webmaster', o.bing, { bantu: 'Boleh kosong.' })}${k('ga4', 'ID Google Analytics', o.ga4, { isi: 'G-XXXXXXXXXX', bantu: 'Boleh kosong. Kalau diisi, sebutkan juga di kebijakan privasi.' })}
      <h2>Penerbitan lewat GitHub</h2>${k('repo', 'Repo', o.repo, { isi: 'nama-akun/nama-repo' })}${k('cabang', 'Cabang', o.cabang)}${rahasia('GITHUB_TOKEN', 'Token GitHub', 'Pakai fine-grained token untuk repo ini saja, izin Contents: Read and write.')}${saklar('cname', 'Pasang domain di GitHub Pages', o.cname, 'Menulis berkas CNAME. Nyalakan setelah DNS domainnya diarahkan, karena alamat github.io akan langsung dialihkan ke domain ini.')}
      <div class="penuh baris"><button class="tbl">Simpan</button><button type="button" class="tbl garis" data-terbit>Simpan dan terapkan ke website</button><button type="button" class="taut" data-zip>Unduh berkas siap unggah (.zip)</button></div><p class="penuh kecil redup">${o.terbit ? `Terakhir diterapkan ${tgl(o.terbit)}, ${jam(o.terbit).split(' ').pop()} WIB.` : 'Belum pernah diterapkan ke website.'} Menyimpan saja belum mengubah website. Setelah diterapkan, GitHub Pages butuh beberapa menit.</p>`,
      `<details class="langkah-seo"><summary>Langkah supaya terindeks Google</summary><ol><li>Beli domain, lalu arahkan DNS-nya. Untuk <b>www</b>, buat CNAME ke <code>nama-akun.github.io</code>. Untuk domain tanpa www, buat empat A record: <code>185.199.108.153</code>, <code>185.199.109.153</code>, <code>185.199.110.153</code>, <code>185.199.111.153</code>.</li><li>Isi domain di atas, nyalakan CNAME, lalu tekan Simpan dan terapkan.</li><li>Daftarkan domain di <a class="taut" href="https://search.google.com/search-console" target="_blank" rel="noopener">Google Search Console</a>, tempel kode verifikasinya di sini, lalu terapkan lagi.</li><li>Di Search Console buka menu Sitemap, lalu kirim <code>sitemap.xml</code>.</li><li>Buat Profil Bisnis Google untuk outlet Jember, dan isi alamat websitenya.</li></ol><p class="kecil redup">Untuk .co.id, registrar meminta NIB dan identitas penanggung jawab. Untuk .id dan .com biasanya tidak perlu dokumen usaha.</p></details>`); },
    siap: f => {
      const j = $('#s-judul', f), d = $('#s-desk', f), muat = () => { const x = drafSeo[kunciHal()] || {}; j.value = x.judul || bawaan().judul; d.value = x.desk || bawaan().desk; f.dispatchEvent(new Event('input')); };
      const catat = () => { const b = bawaan(), x = { judul: j.value.trim() === b.judul ? '' : j.value.trim(), desk: d.value.trim() === b.desk ? '' : d.value.trim() }; if (x.judul || x.desk) drafSeo[kunciHal()] = x; else delete drafSeo[kunciHal()]; };
      j.oninput = d.oninput = catat; $('#s-hal', f).onchange = ev => { hal = ev.target.value; muat(); }; $('#s-bhs', f).onchange = ev => { bhs = ev.target.value; muat(); }; muat();
    },
    hidup: f => {
      const j = $('#s-judul', f).value.trim() || bawaan().judul, d = $('#s-desk', f).value.trim() || bawaan().desk, dom = KL.domain(f.elements.domain.value) || 'domainmu.id', potong = (x, n) => x.length > n ? x.slice(0, n - 1).trim() + '…' : x;
      $$('[data-g-judul]', f).forEach(x => { x.textContent = potong(j, 62); }); $$('[data-g-desk]', f).forEach(x => { x.textContent = potong(d, 158); }); $('[data-g-dom]', f).textContent = dom.split('/')[0]; $('[data-g-url]', f).textContent = 'https://' + dom + (bhs === 'en' ? ' › en' : '') + (hal === 'index.html' ? '' : ' › ' + hal.replace('.html', ''));
      const ket = (n, a, b) => n < a ? `${n} huruf, masih pendek. Sebaiknya ${a} sampai ${b}.` : n > b ? `${n} huruf, bisa terpotong di Google. Sebaiknya ${a} sampai ${b}.` : `${n} huruf, panjangnya pas.`; $('[data-n=judul]', f).textContent = ket(j.length, 30, 62); $('[data-n=desk]', f).textContent = ket(d.length, 90, 158);
    },
    klik: (t, f) => {
      if (t.matches('[data-zip]')) kerja(t, async () => { const o = await simpan(f, true); if (!o.seo.domain) throw Object.assign(new Error('Isi domainnya dulu.'), { code: 'VALIDATION', fields: { domain: 'Isi domainnya dulu.' } }); if (P.bingkai) return P.toast('Setelan tersimpan. Pratinjau ini memblokir unduhan, di website aslinya ZIP langsung terunduh.'); await unduhZip(); P.toast('ZIP siap. Unggah isinya ke repo, timpa berkas lama.'); }, f);
      if (t.matches('[data-terbit]')) kerja(t, async () => { await simpan(f, true); const r = await tulis('admin.seo.terbit', {}); gambar(); P.toast(r.berubah ? `${r.berubah} berkas diperbarui. Website berubah dalam beberapa menit.` : 'Website sudah sesuai, tidak ada yang perlu diubah.'); }, f);
    },
    kirim: f => { const n = nilai(f); return { seo: { ...n, halaman: drafSeo } }; }
  };
  /* ZIP tanpa kompresi, dibuat di browser */
  function zip(berkas) {
    const T = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? n >>> 1 ^ 0xEDB88320 : n >>> 1; return n >>> 0; }), en = new TextEncoder(), isi = [], pusat = []; let pos = 0;
    Object.entries(berkas).forEach(([nama, teks]) => {
      const n = en.encode(nama), d = en.encode(teks); let c = ~0; for (const b of d) c = T[(c ^ b) & 255] ^ c >>> 8; c = ~c >>> 0;
      const kepala = (sig, x) => { const v = new DataView(new ArrayBuffer(x ? 46 : 30)); let p = 0; v.setUint32(0, sig, true); p = x ? 6 : 4; if (x) v.setUint16(4, 20, true); v.setUint16(p, 20, true); v.setUint16(p + 2, 0x800, true); v.setUint16(p + 8, 0x21, true); v.setUint32(p + 10, c, true); v.setUint32(p + 14, d.length, true); v.setUint32(p + 18, d.length, true); v.setUint16(p + 22, n.length, true); if (x) v.setUint32(42, pos, true); return new Uint8Array(v.buffer); };
      pusat.push(kepala(0x02014b50, 1), n); isi.push(kepala(0x04034b50), n, d); pos += 30 + n.length + d.length;
    });
    const uk = pusat.reduce((a, x) => a + x.length, 0), v = new DataView(new ArrayBuffer(22)), j = Object.keys(berkas).length; v.setUint32(0, 0x06054b50, true); v.setUint16(8, j, true); v.setUint16(10, j, true); v.setUint32(12, uk, true); v.setUint32(16, pos, true);
    return new Blob([...isi, ...pusat, v], { type: 'application/zip' });
  }
  async function unduhZip() {
    const seo = D.setelan.seo, o = {}; KL.env = KL.env || { now: () => Date.now() };
    await Promise.all(KL.BERKAS_SEO.map(async n => { const r = await fetch(n, { cache: 'no-store' }); if (!r.ok) throw Object.assign(new Error('Berkas ' + n + ' tidak bisa dibaca dari sini.'), { code: 'BERKAS' }); o[n] = KL.seoTerapkan(n, await r.text(), seo); }));
    Object.assign(o, KL.seoBerkas(seo)); P.unduh(zip(o), 'keetha-seo.zip');
  }

  /* ---------- kerangka menu ---------- */
  async function simpan(f, diam) { const o = B[bagian].kirim(f); await tulis('admin.setelan', o); if (!diam) { gambar(); P.toast('Setelan tersimpan.'); } return D.setelan; }
  function gambar() {
    const b = B[bagian]; wadah.innerHTML = `<div class="set-b"><nav class="set-nav" aria-label="Bagian setelan">${BAGIAN.map(([a, n]) => `<button type="button" data-bagian="${a}" ${a === bagian ? 'aria-current="true"' : ''}>${n}</button>`).join('')}</nav><div class="set-isi masuk-hal">${b.isi(D.setelan)}</div></div>`;
    const f = $('form', wadah), a = $('[aria-current]', wadah); a.parentElement.scrollLeft = a.offsetLeft - 20;
    if (b.hidup) f.addEventListener('input', () => b.hidup(f)); if (b.siap) b.siap(f); if (b.hidup) b.hidup(f);
    f.addEventListener('input', ev => { const s = ev.target.name && $(`[data-s="${ev.target.name}"]`, f); if (s) { s.hidden = true; ev.target.classList.remove('salah'); } });
    f.onsubmit = ev => { ev.preventDefault(); kerja(ev.submitter && ev.submitter.matches('.tbl') ? ev.submitter : $('.tbl:not([type=button])', f), () => simpan(f), f); };
    f.onclick = ev => {
      const t = ev.target.closest('button'); if (!t || t.type === 'submit') return; if (b.klik) b.klik(t, f);
      const r = t.closest('[data-rahasia]'); if (r) return kerja(t, async () => { const i = $('input', r), h = t.matches('[data-hapus-rahasia]'); if (!h && !i.value.trim()) { P.toast('Tempel kuncinya dulu.'); return i.focus(); } const draf = nilai(f), ds = drafSeo; await tulis('admin.rahasia', { nama: r.dataset.rahasia, nilai: h ? '__HAPUS__' : i.value.trim() }); gambar(); pulihkan(draf); if (bagian === 'seo') { drafSeo = ds; $('#s-hal').onchange({ target: { value: hal } }); } P.toast(h ? 'Kunci dihapus.' : 'Kunci tersimpan di server.'); });
      if (t.dataset.tes) kerja(t, async () => { const o = B[bagian].kirim(f); await tulis('admin.setelan', o); const x = await API.panggil('admin.tes', { kanal: t.dataset.tes }); P.toast(x.pesan); }, f);
    };
  }
  /* isian lain yang belum disimpan tidak hilang saat kunci disimpan */
  function pulihkan(d) { const f = $('form', wadah); $$('[name]', f).forEach(i => { if (!(i.name in d)) return; if (i.type === 'radio') i.checked = i.value === d[i.name]; else if (i.type === 'checkbox') i.checked = d[i.name]; else i.value = d[i.name]; }); f.dispatchEvent(new Event('input')); }
  return {
    buka(p, ambil, t) { wadah = p; D = ambil(); tulis = async (a, b) => { const r = await t(a, b); D = ambil(); return r; }; const siap = window.qrcode ? Promise.resolve() : muatSkrip('js/qrcode.js'); siap.catch(() => {}); gambar(); p.onclick = ev => { const b = ev.target.closest('[data-bagian]'); if (b) { bagian = b.dataset.bagian; gambar(); } }; }
  };
})();
