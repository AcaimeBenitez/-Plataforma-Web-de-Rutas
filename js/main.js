import { iniciarAccesibilidad } from './accesibilidad.js';
import { iniciarMapa } from './mapa.js';
import { iniciarRutas } from './rutas.js';
import { iniciarUbicacion, iniciarAvisoConexion } from './ubicacion.js';

//  Menú desplegable 
const menu = document.getElementById('menu');
const burger = document.getElementById('burger');
const contenido = document.querySelector('.app');
const movil = window.matchMedia('(max-width: 900px)');

function abrirMenu(abrir) {
  menu.classList.toggle('open', abrir);
  burger.setAttribute('aria-expanded', String(abrir));
  // En móvil, con el menú abierto, lo que queda detrás no recibe el foco ni los clics
  contenido.inert = abrir && movil.matches;
}

burger.addEventListener('click', () => {
  abrirMenu(!menu.classList.contains('open'));
});

// Esc cierra el menú y devuelve el foco al botón
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('open')) {
    abrirMenu(false);
    burger.focus();
  }
});

// Al tocar fuera del menú, se cierra
document.addEventListener('click', (e) => {
  if (menu.classList.contains('open') && !menu.contains(e.target) && !burger.contains(e.target)) {
    abrirMenu(false);
  }
});

// Al cambiar entre móvil y escritorio, se cierra y no queda nada bloqueado
movil.addEventListener('change', () => abrirMenu(false));

// En escritorio, se cierra cuando el foco del teclado sale del menú
document.addEventListener('focusin', (e) => {
  if (!menu.contains(e.target) && e.target !== burger) abrirMenu(false);
});

// Al elegir un enlace del menú, se cierra
menu.addEventListener('click', (e) => {
  if (e.target.closest('a')) abrirMenu(false);
});

// Enlaces "Rutas" y "Mapa" del menú. En escritorio el panel y el mapa ya se ven a la vez,
// así que, además de desplazarse, se mueve el foco y se resalta la zona un momento.
const DESTINOS = { '#rutas': '#t-rutas', '#mapa': '#mapa' };

function irA(hash) {
  const destino = DESTINOS[hash] && document.querySelector(DESTINOS[hash]);
  if (!destino) return;
  destino.scrollIntoView({ block: 'start' });
  destino.focus({ preventScroll: true });
  destino.classList.add('resaltado');
  setTimeout(() => destino.classList.remove('resaltado'), 1500);
}

// Se gestiona el clic (no el cambio de dirección) para que funcione también al pulsar dos veces el mismo enlace
document.addEventListener('click', (e) => {
  const enlace = e.target.closest('a[href^="#"]');
  const hash = enlace?.getAttribute('href');
  if (!DESTINOS[hash] || !document.getElementById('mapa-lienzo')) return;
  e.preventDefault();
  history.replaceState(null, '', hash);
  irA(hash);
});

iniciarAccesibilidad();
// legal.html usa este mismo archivo, pero no tiene mapa ni rutas
if (document.getElementById('mapa-lienzo')) {
  // Si el mapa no carga, mapa vale null y la lista de rutas funciona igualmente
  const mapa = iniciarMapa();
  // La ubicación se prepara antes para que reciba los avisos de las rutas
  iniciarUbicacion(mapa);
  iniciarAvisoConexion();
  // Al llegar desde otra página con #rutas o #mapa, se espera a que se dibujen las tarjetas
  // para desplazarse (si no, el navegador salta a un punto donde aún no hay contenido)
  iniciarRutas(mapa).finally(() => irA(location.hash));
}