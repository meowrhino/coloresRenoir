// Como un chat: se abre por el final
scrollTo(0, document.body.scrollHeight);

// El nombre del borde (y la barra del navegador) toman el color que tienes en el centro
const nombre = document.querySelector('nav .nombre');
const tema = document.querySelector('meta[name="theme-color"]');
const ojo = new IntersectionObserver((entradas) => {
  for (const e of entradas) {
    if (!e.isIntersecting) continue;
    nombre.style.background = tema.content = e.target.style.background;
    nombre.classList.toggle('oscuro', e.target.classList.contains('oscuro'));
  }
}, { rootMargin: '-50% 0px -50% 0px' });
document.querySelectorAll('.burbuja[style]').forEach((b) => ojo.observe(b));

// Día y noche: el botón dice la otra cara; la elegida se guarda
const raiz = document.documentElement;
const boton = document.querySelector('#cara');
const otra = () => (raiz.dataset.cara === 'noche' ? 'dia' : 'noche');
const rotula = () => { boton.textContent = otra() === 'dia' ? 'día' : 'noche'; };
boton.hidden = false;
rotula();
boton.onclick = () => {
  raiz.dataset.cara = otra();
  try { localStorage.setItem('coloresRenoir:cara', raiz.dataset.cara); } catch {}
  rotula();
};
