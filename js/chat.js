// Como un chat: se abre por el final
scrollTo(0, document.body.scrollHeight);

// El nombre de arriba (y la barra del navegador) toman el color que tienes en el centro
const nombre = document.querySelector('nav .nombre');
const tema = document.querySelector('meta[name="theme-color"]');
const ojo = new IntersectionObserver((entradas) => {
  for (const e of entradas) {
    if (!e.isIntersecting) continue;
    nombre.style.color = e.target.style.background;
    tema.content = e.target.style.background;
  }
}, { rootMargin: '-50% 0px -50% 0px' });
document.querySelectorAll('.burbuja[style]').forEach((b) => ojo.observe(b));
