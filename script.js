document.documentElement.classList.add('js');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Boucles muettes : jouent seulement quand elles sont à l'écran
const seen = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
  if (isIntersecting && !calm) target.play().catch(() => {});
  else target.pause();
}), { threshold: 0.2 });
document.querySelectorAll('video.auto').forEach((v) => seen.observe(v));

// Logo : les quatre formes montent une par une
const stage = document.querySelector('.logo-stage');
if (stage) {
  const run = () => { stage.classList.remove('go'); void stage.offsetWidth; stage.classList.add('go'); };
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { run(); o.disconnect(); } }, { threshold: 0.5 }).observe(stage);
  document.querySelector('.replay').addEventListener('click', run);
}

// Photo vers film
document.querySelectorAll('.live').forEach((f) => {
  const v = f.querySelector('video');
  const b = f.querySelector('button');
  const show = (on) => { b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? 'Revenir à la photo' : 'Animer la photo'; };
  const toggle = () => {
    if (v.paused) v.play().then(() => show(true)).catch(() => {});
    else { v.pause(); v.load(); show(false); }
  };
  b.addEventListener('click', toggle);
  v.addEventListener('click', toggle);
});

// Carrousels : flèches, traits, souris, clavier et doigt
const arrow = (d, label) => `<button class="btn arrow" type="button" aria-label="${label}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg></button>`;
document.querySelectorAll('.car').forEach((car) => {
  const track = car.querySelector('.track');
  const all = [...track.children];
  let slides = all;
  const nav = document.createElement('div');
  nav.className = 'car-nav';
  nav.innerHTML = arrow('M13 3l-7 7 7 7', 'Précédent') + '<div class="steps"></div>' + arrow('M7 3l7 7-7 7', 'Suivant');
  car.append(nav);
  const [prev, next] = nav.querySelectorAll('.arrow');
  const steps = slides.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    if (s.dataset.label) b.textContent = s.dataset.label;
    else b.setAttribute('aria-label', `${i + 1} sur ${slides.length}`);
    b.addEventListener('click', () => go(i));
    nav.children[1].append(b);
    return b;
  });
  track.tabIndex = 0;
  track.setAttribute('role', 'region');
  track.setAttribute('aria-label', car.dataset.name);
  track.classList.add('ready');

  let at = -1;
  let want = 0; // cible du dernier clic : deux clics rapides avancent de deux
  // Plusieurs cartes visibles : les dernières partagent la même position de fin
  const end = () => track.scrollWidth - track.clientWidth;
  const middle = (s) => Math.min(s.offsetLeft - slides[0].offsetLeft, end());
  const last = () => { const i = slides.findIndex((s) => middle(s) >= end() - 2); return i < 0 ? slides.length - 1 : i; };
  const nearest = () => slides.reduce((best, s, i) => (Math.abs(middle(s) - track.scrollLeft) < Math.abs(middle(slides[best]) - track.scrollLeft) ? i : best), 0);
  const mark = (i) => {
    if (i === at) return;
    at = i;
    car.dataset.at = i + 1;
    car.style.setProperty('--at', i);
    slides.forEach((s, n) => {
      s.classList.toggle('on', n === i);
      if (n !== i) s.querySelector?.('video[data-film]')?.pause();
    });
    steps.forEach((b, n) => b.setAttribute('aria-current', n === i));
    prev.setAttribute('aria-disabled', i === 0);
    next.setAttribute('aria-disabled', i >= last());
    steps.forEach((b, n) => { b.hidden = n > last(); });
  };
  const go = (i, how = calm ? 'instant' : 'smooth') => {
    i = Math.max(0, Math.min(last(), i));
    want = i;
    track.scrollTo({ left: middle(slides[i]), behavior: how });
  };
  prev.addEventListener('click', () => go(want - 1));
  next.addEventListener('click', () => go(want + 1));
  track.addEventListener('scroll', () => mark(nearest()), { passive: true });
  track.addEventListener('scrollend', () => { want = at; });
  track.addEventListener('keydown', (e) => {
    if (e.target !== track || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    go(want + (e.key === 'ArrowRight' ? 1 : -1));
  });
  // Recaler seulement si la largeur change (une image chargée ne change que la hauteur)
  let wide = track.clientWidth;
  new ResizeObserver(() => {
    if (track.clientWidth === wide) return;
    wide = track.clientWidth;
    const keep = Math.min(at, last());
    at = -1;
    mark(keep);
    go(keep, 'instant');
  }).observe(track);
  mark(car.matches('.gal') && innerWidth <= 800 ? 0 : +car.dataset.start || 0); // sur téléphone, on part de la première image
  go(at, 'instant');

  // Accueil : les boutons de catégorie filtrent les projets
  const cats = car.matches('.deck') ? [...document.querySelectorAll('.cats button')] : [];
  cats.forEach((b) => b.addEventListener('click', () => {
    cats.forEach((o) => o.setAttribute('aria-pressed', o === b));
    all.forEach((s) => { s.hidden = !!b.dataset.cat && !s.dataset.cat.split(' ').includes(b.dataset.cat); s.classList.remove('on'); });
    slides = all.filter((s) => !s.hidden);
    const tip = document.querySelector('.swipe');
    if (tip) tip.hidden = slides.length < 2;
    at = -1;
    mark(0);
    go(0, 'instant');
  }));

  // Glisser à la souris ; le doigt utilise le défilement natif
  let from = null;
  let moved = false;
  track.addEventListener('pointerdown', (e) => {
    moved = false;
    if (e.pointerType !== 'mouse' || e.button || e.target.controls || track.scrollWidth <= track.clientWidth) return;
    from = { x: e.clientX, left: track.scrollLeft, at };
  });
  addEventListener('pointermove', (e) => {
    if (!from) return;
    const dx = e.clientX - from.x;
    if (!moved && Math.abs(dx) < 6) return;
    moved = true;
    track.classList.add('free', 'held');
    track.scrollLeft = from.left - dx;
  });
  const drop = (e) => {
    if (!from) return;
    const dx = e.clientX - from.x;
    const start = from.at;
    from = null;
    track.classList.remove('held');
    if (!moved) return;
    const near = nearest();
    go(near === start && Math.abs(dx) > 50 ? start - Math.sign(dx) : near);
    setTimeout(() => track.classList.remove('free'), 700);
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  track.addEventListener('dragstart', (e) => e.preventDefault());
  track.addEventListener('click', (e) => {
    if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; return; }
    const i = slides.findIndex((s) => s.contains(e.target));
    if (i >= 0 && i !== at && !car.matches('.fit, .line, .gal')) { e.preventDefault(); e.stopPropagation(); go(i); }
  }, true);
});

// Films : un grand bouton, puis les commandes du lecteur ; un seul à la fois
const films = [...document.querySelectorAll('.films video')];
films.forEach((v) => {
  const fig = v.parentElement;
  const b = document.createElement('button');
  b.className = 'btn light';
  b.type = 'button';
  b.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1l9 5-9 5z"/></svg>Lire le film';
  b.setAttribute('aria-label', `Lire le film ${v.getAttribute('aria-label')}`);
  v.dataset.film = '';
  v.controls = false;
  v.after(b);
  const start = () => v.play().catch(() => {});
  b.addEventListener('click', start);
  v.addEventListener('click', () => { if (!v.controls) start(); });
  v.addEventListener('play', () => {
    v.controls = true;
    fig.classList.add('playing');
    films.forEach((o) => o !== v && o.pause());
  });
  v.addEventListener('ended', () => { v.controls = false; fig.classList.remove('playing'); v.load(); });
});

// Accueil : les formes du logo suivent la souris
const hero = document.querySelector('.hero');
if (hero && !calm && matchMedia('(hover: hover)').matches) {
  hero.addEventListener('pointermove', (e) => {
    hero.style.setProperty('--mx', (e.clientX / innerWidth - 0.5) * 2);
    hero.style.setProperty('--my', (e.clientY / innerHeight - 0.5) * 2);
  });
}

// Barres « Qui fait quoi » : se remplissent à l'arrivée
document.querySelectorAll('.detail').forEach((d) => new IntersectionObserver(([e], o) => {
  if (e.isIntersecting) { d.classList.add('in'); o.disconnect(); }
}, { threshold: 0.25 }).observe(d));

// Accueil : les cartes « Voir l’extrait » ouvrent un lecteur par-dessus la page
const player = document.querySelector('.player');
if (player) {
  const film = player.querySelector('video');
  document.querySelectorAll('[data-play]').forEach((a) => a.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    film.src = a.getAttribute('href');
    player.showModal();
    film.play().catch(() => {});
  }));
  player.addEventListener('click', (e) => { if (e.target === player) player.close(); });
  player.addEventListener('close', () => film.pause());
}

// Adresse propre : on rejoint les sections sans laisser « index.html#projets » dans la barre
const clean = () => history.replaceState(history.state, '', location.pathname.replace(/\/index\.html$/, '/') + location.search);
if (location.protocol.startsWith('http')) {
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const target = document.getElementById(a.hash.slice(1));
    if (!target || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    target.scrollIntoView();
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1; // le clavier reprend dans la section
    target.focus({ preventScroll: true });
  }));
  // Arrivée depuis une autre page : on nettoie tout de suite et on va nous-mêmes à la section
  const goal = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  clean();
  if (goal) {
    const land = () => goal.scrollIntoView({ behavior: 'instant' });
    land();
    // Recaler une fois la page chargée, sauf si le visiteur a déjà bougé
    const stop = new AbortController();
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((n) => addEventListener(n, () => stop.abort(), { passive: true, signal: stop.signal }));
    addEventListener('load', () => { land(); stop.abort(); }, { signal: stop.signal });
  }
}

// Équipe : sur téléphone, on part du cercle, au centre
const crew = document.querySelector('.crew-view');
if (crew) {
  const center = () => { crew.scrollLeft = (crew.scrollWidth - crew.clientWidth) / 2; };
  center();
  matchMedia('(max-width: 800px)').addEventListener('change', center);
}
