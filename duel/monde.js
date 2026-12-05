// Ex Ruinis — duel : règles et carte partagées entre le serveur (Cloudflare) et le navigateur.
// Tout ce qui est ici doit donner exactement le même résultat des deux côtés : pas de Math.random.

export const VERSION = 12;

export const HEROS = {
  prince:      { nom: 'Le Prince',              couleur: '#3D6FD8', teinte: 'bleu',   atout: 'Bâtisseur : constructions moins chères' },
  chasseresse: { nom: 'L\'Archère des Lisières', couleur: '#3FA34D', teinte: 'vert',   atout: 'Ses archers tirent plus loin', carte: 'archere' },
  chevalier:   { nom: 'Le Chevalier des Marches', couleur: '#D0453A', teinte: 'rouge',  atout: 'Ses lanciers sont plus robustes' },
  duchesse:    { nom: 'La Duchesse',            couleur: '#9B5FD0', teinte: 'violet', atout: 'Impôt +20 %' },
  corvin:      { nom: 'Le baron Corvin',         couleur: '#8E1B2B', teinte: 'rouge',  atout: '' },
};
export const ORDRE_HEROS = ['prince', 'chasseresse', 'chevalier', 'duchesse'];

export const TAILLES = {
  petite:  { w: 7200,  h: 4800, nom: 'Petite' },
  moyenne: { w: 9600,  h: 6000, nom: 'Moyenne' },
  grande:  { w: 12400, h: 7600, nom: 'Grande' },
};

export const REGLAGES_DEFAUT = { taille: 'moyenne', brouillard: true, pillards: true, riviere: true };

export function reglagesPropres(r = {}) {
  return {
    taille: TAILLES[r.taille] ? r.taille : REGLAGES_DEFAUT.taille,
    brouillard: r.brouillard === undefined ? REGLAGES_DEFAUT.brouillard : !!r.brouillard && r.brouillard !== '0',
    pillards: !!r.pillards && r.pillards !== '0',
    riviere: r.riviere === undefined ? true : !!r.riviere && r.riviere !== '0',
  };
}

// générateur pseudo-aléatoire déterministe (mulberry32)
export function prng(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ARBRES = ['sapin-l', 'sapin-s', 'pin-l', 'chene-l', 'chene-s', 'bouleau-l'];
export const VITESSE_HEROS = 270;
export const RAYON_HEROS = 22;
const CELLULE = 400;

// La carte : deux camps face à face, le reste tiré au hasard (forêts, rochers, filons d'or en périphérie).
export function genCarte(graine, reglages) {
  const R = prng(graine);
  const { w, h } = reglages.dims || TAILLES[reglages.taille];
  const camps = reglages.camps ? reglages.camps.map(c => ({ ...c })) : [
    { x: Math.round(w * (0.15 + R() * 0.04)), y: Math.round(h * (0.36 + R() * 0.28)) },
    { x: Math.round(w * (0.81 + R() * 0.04)), y: Math.round(h * (0.36 + R() * 0.28)) },
  ];
  const zones = reglages.zones || [];
  const arbres = [], rochers = [], filons = [], flore = [], taches = [], sol = [];
  // la rivière : elle traverse la carte d'ouest en est, côté nord ou sud, entre les camps et une partie des filons
  const riviere = reglages.riviere === false ? null : genRiviere(R, w, h, reglages.riviereNord);
  const libre = (x, y, marge) => x > 140 && x < w - 140 && y > 140 && y < h - 140 &&
    camps.every(c => Math.hypot(x - c.x, (y - c.y) * 1.3) > marge) && zones.every(z => Math.hypot(x - z.x, (y - z.y) * 1.3) > z.r) && (!riviere || distRiviere(riviere, x, y) > riviere.larg / 2 + 70);
  const loin = (x, y, liste, d) => liste.every(o => Math.hypot(o.x - x, o.y - y) > d);

  // forêts : des massifs de taille variable
  const nForets = Math.round(w * h / 1.15e6);
  for (let i = 0; i < nForets; i++) {
    const cx = R() * w, cy = R() * h, n = 6 + Math.floor(R() * 26), rad = 160 + R() * 320;
    const principal = ARBRES[Math.floor(R() * ARBRES.length)];
    for (let k = 0; k < n; k++) {
      const a = R() * 6.283, r = Math.sqrt(R()) * rad;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.75;
      if (!libre(x, y, 620)) continue;
      const kind = R() < 0.65 ? principal : ARBRES[Math.floor(R() * ARBRES.length)];
      arbres.push({ x: Math.round(x), y: Math.round(y), k: kind, w: kind.endsWith('-s') ? 185 : 225 });
    }
  }
  // arbres isolés
  for (let i = 0; i < nForets * 2; i++) {
    const x = R() * w, y = R() * h;
    if (libre(x, y, 520)) { const kind = ARBRES[Math.floor(R() * ARBRES.length)]; arbres.push({ x: Math.round(x), y: Math.round(y), k: kind, w: kind.endsWith('-s') ? 185 : 225 }); }
  }
  // rochers
  const nRoches = Math.round(w * h / 2.6e6);
  for (let i = 0; i < nRoches; i++) {
    const cx = R() * w, cy = R() * h, n = 2 + Math.floor(R() * 5);
    for (let k = 0; k < n; k++) {
      const a = R() * 6.283, r = Math.sqrt(R()) * 190;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.75;
      if (libre(x, y, 600) && loin(x, y, rochers, 120)) rochers.push({ x: Math.round(x), y: Math.round(y) });
    }
  }
  // filons d'or : en périphérie, loin des deux camps (plus rapides mais risqués)
  const nFilons = 4 + Math.floor(R() * 3) + (reglages.taille === 'grande' ? 2 : 0);
  for (let essai = 0; filons.length < nFilons && essai < 400; essai++) {
    const bord = R() < 0.5;
    const x = w * (0.25 + R() * 0.5);
    let y = bord ? h * (0.05 + R() * 0.16) : h * (0.79 + R() * 0.16);
    // du côté de la rivière, les filons sont sur l'autre rive : il faut passer un pont
    if (riviere && bord === riviere.nord) { const yr = yRiviere(riviere, x); y = bord ? h * 0.05 + R() * Math.max(10, yr - riviere.larg - 330 - h * 0.05) : yr + riviere.larg + 330 + R() * Math.max(10, h * 0.95 - yr - riviere.larg - 330); }
    if (!libre(x, y, w * 0.28) || !loin(x, y, filons, 900)) continue;
    filons.push({ x: Math.round(x), y: Math.round(y) });
  }
  // un peu de dégagement autour des filons
  const degage = (o, d) => filons.every(f => Math.hypot(o.x - f.x, o.y - f.y) > d);
  const arbresOk = arbres.filter(a => degage(a, 170) && loin(a.x, a.y, rochers, 90));
  const rochersOk = rochers.filter(r => degage(r, 170));

  for (let i = 0; i < Math.round(w * h / 1.3e5); i++) {
    const x = R() * w, y = R() * h;
    if (libre(x, y, 300)) flore.push({ k: R() < 0.5 ? 'fougere' : 'buisson-fleurs', x: Math.round(x), y: Math.round(y), w: Math.round(80 + R() * 50) });
  }
  // décor de sol (herbes sèches, fleurs, dalles, mares) et roseaux au bord de l'eau
  const SOL = ['herbe-seche', 'touffe', 'fleurs', 'coquelicots', 'herbe-seche', 'touffe', 'dalles', 'mare'];
  for (let i = 0; i < Math.round(w * h / 2.2e5); i++) {
    const x = R() * w, y = R() * h, k = SOL[Math.floor(R() * SOL.length)];
    if (libre(x, y, 420) && loin(x, y, rochersOk, 120)) sol.push({ k, x: Math.round(x), y: Math.round(y), w: Math.round((k === 'mare' ? 210 : k === 'dalles' ? 170 : 150) * (0.75 + R() * 0.5)) });
  }
  if (riviere) for (let x = 120; x < w; x += 170 + R() * 260) { const s = R() < 0.5 ? -1 : 1, y = yRiviere(riviere, x) + s * (riviere.larg / 2 + 18); if (riviere.ponts.every(p => Math.abs(p.x - x) > 200)) sol.push({ k: 'roseaux', x: Math.round(x), y: Math.round(y), w: Math.round(95 + R() * 50), haut: 1 }); }
  // l'herbe : taches sombres, claires, sèches et fleuries pour casser l'uniformité
  for (let i = 0; i < Math.round(w * h / 0.7e5); i++) {
    const rx = 120 + R() * 460, t = R();
    taches.push({ x: Math.round(R() * w), y: Math.round(R() * h), rx: Math.round(rx), ry: Math.round(rx * (0.4 + R() * 0.3)), c: t < 0.38 ? 0 : t < 0.7 ? 1 : t < 0.88 ? 2 : 3 });
  }
  // coffres d'or dans la zone entre les deux camps et en bordure : une raison d'explorer
  const coffres = [];
  for (let k = 0; k < 400 && coffres.length < Math.round(w * h / 2.6e6); k++) {
    const x = 300 + R() * (w - 600), y = 300 + R() * (h - 600);
    if (camps.some(c => Math.hypot(c.x - x, c.y - y) < 1300)) continue;
    if (!libre(x, y, 160) || coffres.some(c => Math.hypot(c.x - x, c.y - y) < 900)) continue;
    coffres.push({ x: Math.round(x), y: Math.round(y), or: 15 + Math.floor(R() * 4) * 5 });
  }
  return { w, h, camps, arbres: arbresOk, rochers: rochersOk, filons, flore, taches, coffres, sol, riviere, eau: riviere ? segmentsEau(riviere) : [] };
}

// ---------------------------------------------------------------- rivière
function genRiviere(R, w, h, force) {
  const r0 = R(), nord = force != null ? force : r0 < 0.5, y0 = h * (nord ? 0.2 : 0.8), a = R() * 6.283, b = R() * 6.283, n = Math.ceil(w / 260), pts = [];
  for (let i = 0; i <= n; i++) pts.push({ x: Math.round(-160 + i * (w + 320) / n), y: Math.round(y0 + Math.sin(i * 0.5 + a) * h * 0.025 + Math.sin(i * 1.27 + b) * h * 0.01) });
  const rv = { nord, pts, larg: 170, ponts: [] };
  const nP = w > 11000 ? 4 : 3;
  for (let k = 0; k < nP; k++) { const x = Math.round(w * (k + 0.5 + (R() - 0.5) * 0.35) / nP); rv.ponts.push({ x, y: Math.round(yRiviere(rv, x)) }); }
  return rv;
}
export function yRiviere(rv, x) {
  const P = rv.pts; for (let i = 0; i + 1 < P.length; i++) if (x >= P[i].x && x <= P[i + 1].x) { const t = (x - P[i].x) / (P[i + 1].x - P[i].x); return P[i].y + (P[i + 1].y - P[i].y) * t; }
  return P[x < P[0].x ? 0 : P.length - 1].y;
}
export function distRiviere(rv, x, y) {
  let d = 1e9; const P = rv.pts;
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1]; if (x < a.x - 400 || x > b.x + 400) continue;
    const vx = b.x - a.x, vy = b.y - a.y, L = vx * vx + vy * vy; let t = ((x - a.x) * vx + (y - a.y) * vy) / L; t = Math.max(0, Math.min(1, t));
    d = Math.min(d, Math.hypot(x - a.x - vx * t, y - a.y - vy * t));
  }
  return d;
}
export const surPont = (rv, x, y) => !!rv && rv.ponts.some(p => Math.abs(p.x - x) < 115 && Math.abs(p.y - y) < rv.larg);
// les morceaux de rivière qui bloquent le passage (partout sauf aux ponts), pour le calcul des chemins
function segmentsEau(rv) {
  const L = [], P = rv.pts;
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], n = Math.ceil((b.x - a.x) / 90);
    for (let k = 0; k < n; k++) {
      const p = { x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n }, q = { x: a.x + (b.x - a.x) * (k + 1) / n, y: a.y + (b.y - a.y) * (k + 1) / n };
      if (rv.ponts.some(pt => Math.abs(pt.x - (p.x + q.x) / 2) < 110)) continue;
      L.push({ id: -1 - L.length, j: -2, eau: true, niv: 1, a: { x: Math.round(p.x), y: Math.round(p.y) }, b: { x: Math.round(q.x), y: Math.round(q.y) } });
    }
  }
  return L;
}

// grille pour les collisions
export function grilleCollisions(carte) {
  const g = new Map();
  const ajoute = (x, y, r, arbre) => { const k = Math.floor(x / CELLULE) + ',' + Math.floor(y / CELLULE); let l = g.get(k); if (!l) g.set(k, l = []); l.push(arbre ? { x, y, r, a: 1 } : { x, y, r }); };
  carte.arbres.forEach(a => ajoute(a.x, a.y, 26, true));
  carte.rochers.forEach(r => ajoute(r.x, r.y, 44));
  carte.filons.forEach(f => ajoute(f.x, f.y, 52));
  carte.camps.forEach(c => { ajoute(c.x, c.y - 12, 92); ajoute(c.x + 150, c.y + 110, 34); });
  // l'eau : on ne la traverse qu'aux ponts
  if (carte.riviere) { const rv = carte.riviere; for (let x = -100; x < carte.w + 100; x += 50) { if (rv.ponts.some(p => Math.abs(p.x - x) < 120)) continue; ajoute(x, yRiviere(rv, x), rv.larg / 2 - 18); } }
  return g;
}

export function ajouteObstacle(g, x, y, r) { const k = Math.floor(x / CELLULE) + ',' + Math.floor(y / CELLULE); let l = g.get(k); if (!l) g.set(k, l = []); l.push({ x, y, r }); }

function pousse(u, x, y, R) {
  const dx = u.x - x, dy = (u.y - y) * 1.8, d = Math.hypot(dx, dy);
  if (d < R && d > 0.01) { const k = (R - d) / d; u.x += dx * k; u.y += dy * k / 1.8; }
}

// villageois et soldats se faufilent entre les troncs (sansArbres) : seuls le héros, les rochers, les bâtiments et l'eau bloquent
export function collisions(u, g, carte, sansArbres) {
  const r = RAYON_HEROS;
  const cx0 = Math.floor((u.x - 150) / CELLULE), cx1 = Math.floor((u.x + 150) / CELLULE);
  const cy0 = Math.floor((u.y - 150) / CELLULE), cy1 = Math.floor((u.y + 150) / CELLULE);
  for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
    const l = g.get(cx + ',' + cy); if (!l) continue;
    for (const o of l) if (!(sansArbres && o.a)) pousse(u, o.x, o.y, o.r + r);
  }
  u.x = Math.max(60, Math.min(carte.w - 60, u.x));
  u.y = Math.max(60, Math.min(carte.h - 60, u.y));
}

export function dirCol(dx, dy) { const a = Math.atan2(dy, dx); return ((Math.round((Math.PI / 2 - a) / (Math.PI / 4)) % 8) + 8) % 8; }

// un pas de simulation pour un héros : entrée {ix,iy} (vecteur de longueur ≤ 1)
export function pasHeros(H, dt, g, carte) {
  if (H.absent) return;
  let ix = +H.ix || 0, iy = +H.iy || 0;
  const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
  H.bouge = m > 0.1;
  if (H.bouge) { const v = VITESSE_HEROS * (H.monture ? 1.35 : 1); H.x += ix * v * dt; H.y += iy * v * dt; H.dir = dirCol(ix, iy); }
  collisions(H, g, carte);
}

export function heroDepart(carte, i) {
  const c = carte.camps[i];
  return { x: c.x + (i === 0 ? 150 : -150), y: c.y + 220, dir: i === 0 ? 2 : 6, ix: 0, iy: 0, bouge: false };
}

const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export function codeValide(c) { return typeof c === 'string' && /^[A-HJ-NP-Z]{4}$/.test(c); }
export function nouveauCode(alea = Math.random) { let s = ''; for (let i = 0; i < 4; i++) s += LETTRES[Math.floor(alea() * LETTRES.length)]; return s; }
