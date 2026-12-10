// Lee el export de WhatsApp (_chat.txt + capturas) y escribe data/chat.json:
// solo fecha, hora, un nombre inventado y los códigos (que son colores).
// Los nombres de verdad no salen de aquí.
//   node tools/importar.mjs "/ruta/al/WhatsApp Chat - renoir"
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const carpeta = process.argv[2];
if (!carpeta || !existsSync(join(carpeta, '_chat.txt'))) {
  console.error('Falta la carpeta del export: node tools/importar.mjs "<carpeta con _chat.txt>"');
  process.exit(1);
}

// manu se queda como "manu" (sale a la derecha, como en tu WhatsApp)
const YO = 'manu';
const INVENTADOS = ['lola', 'bruno', 'iris', 'nil', 'olga', 'teo', 'greta', 'pau', 'vera', 'hugo',
  'noa', 'quim', 'irene', 'max', 'clara', 'leo', 'ada', 'biel', 'júlia', 'oriol', 'sara', 'jan',
  'rita', 'pol', 'aina', 'gael', 'mia', 'roc', 'emma', 'dani', 'nora', 'ivan', 'tina', 'arlet'];

// 1. OCR de las capturas (Vision de macOS). Se guarda en .cache/ocr.json (fuera de git):
// la segunda vez solo lee las fotos nuevas, y se puede buscar en él qué ha leído
const cache = new URL('../.cache/ocr.json', import.meta.url);
const ocr = existsSync(cache) ? JSON.parse(readFileSync(cache, 'utf8')) : {};
const nuevas = readdirSync(carpeta).filter((f) => /\.(jpe?g|png)$/i.test(f) && !(f in ocr));
if (nuevas.length) {
  const salida = execFileSync('swift', [new URL('./ocr.swift', import.meta.url).pathname, ...nuevas.map((f) => join(carpeta, f))],
    { encoding: 'utf8', maxBuffer: 1 << 26 });
  for (const linea of salida.trim().split('\n')) {
    const [archivo, texto = ''] = linea.split('\t');
    if (texto !== 'ERROR') ocr[archivo] = texto;
  }
  mkdirSync(new URL('../.cache/', import.meta.url), { recursive: true });
  writeFileSync(cache, JSON.stringify(ocr, null, 1));
}

// El OCR confunde letras: cirílicas que parecen latinas, y la O por el 0 (en hex no hay O)
const CIRILICAS = { 'А': 'A', 'В': 'B', 'С': 'C', 'Е': 'E', 'З': '3', 'О': 'O', 'Б': '6' };
export function codigos(texto, esOcr) {
  if (esOcr) texto = texto.replace(/[АВСЕЗОБ]/g, (c) => CIRILICAS[c]);
  // el localizador de la reserva también tiene 6 caracteres, pero no es un código del cine
  texto = texto.replace(/localizador:?\s*\S+/gi, '');
  const vistos = [];
  // 6 caracteres sueltos (ni pegados a otra letra ni a "_", que es el nombre de un archivo)
  for (const [, t] of texto.matchAll(/(?<![\p{L}\p{N}_])([0-9A-FO]{6})(?![\p{L}\p{N}_])/gu)) {
    if (!esOcr && t.includes('O')) continue;
    const c = t.replaceAll('O', '0');
    if (!vistos.includes(c)) vistos.push(c);
  }
  return vistos;
}

// 2. El chat: cada mensaje empieza por [d/m/aa, h:mm:ss] autor: texto
const LIMPIA = /[‎‏‪-‮]/g;
const lineas = readFileSync(join(carpeta, '_chat.txt'), 'utf8').replace(LIMPIA, '').split(/\r?\n/);
const crudos = [];
for (const l of lineas) {
  const m = l.match(/^\[(\d+)\/(\d+)\/(\d+), (\d+):(\d+):(\d+)\] ([^:]+): ?(.*)$/);
  if (m) crudos.push({ d: m.slice(1, 7), autor: m[7].replace(/^~\s*/, '').trim(), texto: m[8] });
  else if (crudos.length) crudos.at(-1).texto += '\n' + l;
}

// El export puede venir con trozos repetidos (dos exports pegados): fuera los duplicados
const unicos = new Map();
for (const c of crudos) unicos.set(c.d.join() + c.autor + c.texto, c);

const nombres = new Map([[YO, YO]]);
const reales = new Set([...unicos.values()].map((c) => c.autor.toLowerCase()));
const libres = INVENTADOS.filter((n) => ![...reales].some((r) => r.includes(n)));
const nombre = (autor) => {
  if (!nombres.has(autor)) nombres.set(autor, libres[(nombres.size - 1) % libres.length]);
  return nombres.get(autor);
};

const messages = [];
const dudas = [];
for (const { d: [dia, mes, anyo, h, min], autor, texto } of unicos.values()) {
  const adjunto = texto.match(/<adjunto: ([^>]+)>/)?.[1];
  const colors = [...codigos(texto.replace(/<adjunto: [^>]+>/, ''), false)];
  if (adjunto && ocr[adjunto] !== undefined) {
    for (const c of codigos(ocr[adjunto], true)) if (!colors.includes(c)) colors.push(c);
    if (!codigos(ocr[adjunto], true).length) dudas.push(`${adjunto}: no he encontrado ningún código`);
  }
  // shortcut: una "imagen omitida" con poco texto la tomamos por una captura de códigos perdida;
  // si alguien tiene esas fotos, exportar de nuevo "con archivos" las recupera
  const perdida = /imagen omitida/.test(texto) && texto.length < 80;
  if (!colors.length && !perdida) continue;
  messages.push({
    date: `20${anyo.padStart(2, '0')}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`,
    time: `${h.padStart(2, '0')}:${min}`,
    from: nombre(autor),
    colors,
  });
}
messages.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

// title y url se quedan como estaban; solo cambian los mensajes
const destino = new URL('../data/chat.json', import.meta.url);
const antes = existsSync(destino) ? JSON.parse(readFileSync(destino, 'utf8')) : { title: 'renoir' };
writeFileSync(destino, JSON.stringify({ ...antes, messages }, null, 2) + '\n');
const n = messages.reduce((s, m) => s + m.colors.length, 0);
console.log(`${messages.length} mensajes, ${n} colores, ${messages.filter((m) => !m.colors.length).length} capturas perdidas`);
for (const d of dudas) console.log('ojo:', d);
