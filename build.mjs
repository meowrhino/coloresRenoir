// data/chat.json → dist/ (index.html con todo dentro, css, js, og.png)
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import sharp from 'sharp';

const { title, url, messages } = JSON.parse(readFileSync('data/chat.json', 'utf8'));

// Validar antes de pintar: para con un mensaje claro
const errores = [];
messages.forEach((m, i) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.date)) errores.push(`mensaje ${i + 1}: la fecha "${m.date}" tiene que ser AAAA-MM-DD`);
  if (!/^\d{2}:\d{2}$/.test(m.time)) errores.push(`mensaje ${i + 1}: la hora "${m.time}" tiene que ser HH:MM`);
  for (const c of m.colors) if (!/^[0-9A-F]{6}$/.test(c)) errores.push(`mensaje ${i + 1}: "${c}" no es un código de 6 (0-9, A-F)`);
});
if (errores.length) {
  console.error('No se ha hecho la web:\n- ' + errores.join('\n- '));
  process.exit(1);
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// letra negra sobre los colores claros, blanca sobre los oscuros
const claro = (hex) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18;
};
const dia = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });

const colores = messages.flatMap((m) => m.colors);
let html = '';
let antes = {};
for (const m of messages) {
  if (m.date !== antes.date) html += `<p class="dia">${dia(m.date)}</p>\n`;
  const nuevo = m.from !== antes.from || m.date !== antes.date;
  const lado = m.from === 'manu' ? ' yo' : '';
  html += `<div class="msg${lado}">` + (nuevo && !lado ? `<p class="quien">${esc(m.from)}</p>` : '');
  if (!m.colors.length) {
    html += `<p class="burbuja perdida">imagen omitida<time>${m.time}</time></p>`;
  } else {
    m.colors.forEach((c, i) => {
      const hora = i === m.colors.length - 1 ? `<time>${m.time}</time>` : '';
      html += `<p class="burbuja${claro(c) ? '' : ' oscuro'}" style="background:#${c}">#${c.toLowerCase()}${hora}</p>`;
    });
  }
  html += '</div>\n';
  antes = m;
}

const ultimo = colores.at(-1);
const pagina = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · ${colores.length} colores</title>
<meta name="description" content="el grupo donde nos pasamos los códigos del cine renoir. cada código es un color: ${colores.length} hasta hoy.">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#${ultimo}">
<meta property="og:title" content="${esc(title)} · ${colores.length} colores">
<meta property="og:description" content="cada código del renoir es un color">
<link rel="canonical" href="${url}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'><rect width='1' height='1' fill='%23${ultimo}'/></svg>">
<script>try{var c=localStorage.getItem('coloresRenoir:cara')}catch(e){}document.documentElement.dataset.cara=c||(matchMedia('(prefers-color-scheme: dark)').matches?'noche':'dia')</script>
<link rel="stylesheet" href="css/style.css">
</head>
<body>
<nav>
<p class="izq"><span class="nombre${claro(ultimo) ? '' : ' oscuro'}" style="background:#${ultimo}">${esc(title)}_</span> ${colores.length} colores</p>
<p class="der"><a href="https://meowrhino.studio">meowrhino</a> <button id="cara" type="button" hidden></button></p>
</nav>
<main>
<p class="aviso">aquí nos pasamos los códigos que te dan al comprar una entrada en el renoir. son de seis letras, del 0 al 9 y de la a a la f: son colores.</p>
${html}</main>
<script src="js/chat.js"></script>
</body>
</html>
`;

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', pagina);
cpSync('css', 'dist/css', { recursive: true });
cpSync('js', 'dist/js', { recursive: true });

// og:image 1200×630: una franja por color, en orden
const W = 1200, H = 630, px = Buffer.alloc(W * H * 3);
for (let x = 0; x < W; x++) {
  const c = colores[Math.floor((x / W) * colores.length)];
  for (let y = 0; y < H; y++) px.write(c, (y * W + x) * 3, 'hex');
}
await sharp(px, { raw: { width: W, height: H, channels: 3 } }).png().toFile('dist/og.png');

console.log(`dist/ hecho: ${messages.length} mensajes, ${colores.length} colores`);
