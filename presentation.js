const slides = [...document.querySelectorAll('.slide')];
const field = document.querySelector('.field');
const ticks = document.querySelector('.ticks');
const where = document.querySelector('.where');
const prev = document.querySelector('.prev');
const next = document.querySelector('.next');
const audio = document.querySelector('audio');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let at = -1;

slides.forEach((s, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('aria-label', `${i + 1}. ${s.dataset.name}`);
  b.title = s.dataset.name;
  b.innerHTML = `<i style="--p:${s.dataset.ai}"></i>`;
  b.addEventListener('click', () => go(i));
  ticks.append(b);
});

function go(i) {
  i = Math.max(0, Math.min(slides.length - 1, i));
  if (i === at) return;
  at = i;
  slides.forEach((s, k) => {
    s.classList.toggle('on', k === i);
    s.inert = k !== i;
    s.querySelectorAll('video').forEach((v) => {
      if (k === i && v.loop && !calm) v.play().catch(() => {});
      else v.pause();
    });
    ticks.children[k].toggleAttribute('aria-current', k === i);
  });
  audio.pause();
  field.style.setProperty('--shift', `${slides[i].dataset.ai}%`);
  where.textContent = slides[i].dataset.name;
  prev.disabled = i === 0;
  next.disabled = i === slides.length - 1;
  history.replaceState(null, '', `#${i + 1}`);
}

prev.addEventListener('click', () => go(at - 1));
next.addEventListener('click', () => go(at + 1));
addEventListener('hashchange', () => go((parseInt(location.hash.slice(1), 10) || 1) - 1));

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('video')) return;
  const onControl = e.target.matches('button, a');
  if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !onControl)) { e.preventDefault(); go(at + 1); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(at - 1); }
  else if (e.key === 'Home') go(0);
  else if (e.key === 'End') go(slides.length - 1);
});

// Molette : un geste = un écran, même avec l'inertie d'un pavé tactile
let last = 0;
let locked = 0;
addEventListener('wheel', (e) => {
  const now = Date.now();
  const fresh = now - last > 180;
  last = now;
  if (e.ctrlKey || now < locked || !fresh || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 4) return;
  locked = now + 700;
  go(at + ((Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) > 0 ? 1 : -1));
}, { passive: true });

let touch = null;
addEventListener('touchstart', (e) => { touch = e.target.closest('.trio, .bar') ? null : e.touches[0]; }, { passive: true });
addEventListener('touchend', (e) => {
  if (!touch) return;
  const dx = e.changedTouches[0].clientX - touch.clientX;
  const dy = e.changedTouches[0].clientY - touch.clientY;
  const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
  if (Math.abs(d) > 45) go(at + (d < 0 ? 1 : -1));
}, { passive: true });

// Voix : la forme d'onde avance avec la lecture
const listen = document.querySelector('.listen');
const bars = [...document.querySelectorAll('.wave i')];
listen.addEventListener('click', () => (audio.paused ? audio.play() : audio.pause()));
audio.addEventListener('play', () => { listen.textContent = 'Arrêter'; });
audio.addEventListener('pause', () => { listen.textContent = 'Écouter la voix'; });
audio.addEventListener('timeupdate', () => {
  const n = (audio.currentTime / audio.duration) * bars.length;
  bars.forEach((b, i) => b.classList.toggle('past', !audio.ended && i < n));
});

const films = [...document.querySelectorAll('.trio video')];
films.forEach((v) => v.addEventListener('play', () => films.forEach((o) => o !== v && o.pause())));

go((parseInt(location.hash.slice(1), 10) || 1) - 1);
