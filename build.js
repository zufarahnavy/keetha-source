/**
 * Menyusun styles.css = @font-face + design system + Tailwind terkompilasi.
 * Tailwind sengaja diletakkan TERAKHIR supaya utility class selalu menang
 * atas component class (mis. `hidden` harus mengalahkan `.btn`).
 *
 * Jalankan lewat:  npm run build
 */
const fs = require('fs');

const FONTFACE = `/* ===== Self-hosted fonts (tanpa Google Fonts — lebih cepat & privat) ===== */
@font-face{font-family:'Plus Jakarta Sans';src:url('assets/fonts/plus-jakarta-sans-wght.woff2') format('woff2-variations');
  font-weight:200 800;font-style:normal;font-display:swap;}
@font-face{font-family:'Cormorant Garamond';src:url('assets/fonts/cormorant-garamond-wght.woff2') format('woff2-variations');
  font-weight:300 700;font-style:normal;font-display:swap;}
@font-face{font-family:'Cormorant Garamond';src:url('assets/fonts/cormorant-garamond-wght-italic.woff2') format('woff2-variations');
  font-weight:300 700;font-style:italic;font-display:swap;}
@font-face{font-family:'Cinzel';src:url('assets/fonts/cinzel-400.woff2') format('woff2');
  font-weight:400;font-style:normal;font-display:swap;}
@font-face{font-family:'Cinzel';src:url('assets/fonts/cinzel-600.woff2') format('woff2');
  font-weight:500 700;font-style:normal;font-display:swap;}

`;

const ds = fs.readFileSync('src/keetha.css', 'utf8').trim();
const tw = fs.readFileSync('tw.css', 'utf8').trim();

const out =
  FONTFACE +
  '/* ===== Keetha design system ===== */\n' + ds + '\n\n' +
  '/* ===== Tailwind utilities (compiled; loaded last so utilities win) ===== */\n' + tw + '\n';

fs.writeFileSync('styles.css', out);
console.log(`styles.css rebuilt — ${Math.round(out.length / 1024)} KB`);
