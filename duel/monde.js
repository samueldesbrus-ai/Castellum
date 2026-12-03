// Ex Ruinis — duel : règles et carte partagées entre le serveur (Cloudflare) et le navigateur.
// Tout ce qui est ici doit donner exactement le même résultat des deux côtés : pas de Math.random.

export const VERSION = 6;

export const HEROS = {
  prince:      { nom: 'Le Prince',              couleur: '#3D6FD8', teinte: 'bleu',   atout: 'Bâtisseur : constructions moins chères' },
  chasseresse: { nom: 'La Chasseresse',         couleur: '#3FA34D', teinte: 'vert',   atout: 'Ses archers tirent plus loin' },
  chevalier:   { nom: 'Le Chevalier des Marches', couleur: '#D0453A', teinte: 'rouge',  atout: 'Ses lanciers sont plus robustes' },
  duchesse:    { nom: 'La Duchesse',            couleur: '#9B5FD0', teinte: 'violet', atout: 'Impôt +20 %' },
};
export const ORDRE_HEROS = ['prince', 'chasseresse', 'chevalier', 'duchesse'];

export const TAILLES = {
  petite:  { w: 7200,  h: 4800, nom: 'Petite' },
  moyenne: { w: 9600,  h: 6000, nom: 'Moyenne' },
  grande:  { w: 12400, h: 7600, nom: 'Grande' },
};

export const REGLAGES_DEFAUT = { taille: 'moyenne', brouillard: true, pillards: false };

export function reglagesPropres(r = {}) {
  return {
    taille: TAILLES[r.taille] ? r.taille : REGLAGES_DEFAUT.taille,
    brouillard: r.brouillard === undefined ? REGLAGES_DEFAUT.brouillard : !!r.brouillard && r.brouillard !== '0',
    pillards: !!r.pillards && r.pillards !== '0',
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
  const { w, h } = TAILLES[reglages.taille];
  const camps = [
    { x: Math.round(w * (0.15 + R() * 0.04)), y: Math.round(h * (0.36 + R() * 0.28)) },
    { x: Math.round(w * (0.81 + R() * 0.04)), y: Math.round(h * (0.36 + R() * 0.28)) },
  ];
  const arbres = [], rochers = [], filons = [], flore = [], taches = [];
  const libre = (x, y, marge) => x > 140 && x < w - 140 && y > 140 && y < h - 140 &&
    camps.every(c => Math.hypot(x - c.x, (y - c.y) * 1.3) > marge);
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
    const x = w * (0.25 + R() * 0.5), y = bord ? h * (0.05 + R() * 0.16) : h * (0.79 + R() * 0.16);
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
  return { w, h, camps, arbres: arbresOk, rochers: rochersOk, filons, flore, taches, coffres };
}

// grille pour les collisions
export function grilleCollisions(carte) {
  const g = new Map();
  const ajoute = (x, y, r) => { const k = Math.floor(x / CELLULE) + ',' + Math.floor(y / CELLULE); let l = g.get(k); if (!l) g.set(k, l = []); l.push({ x, y, r }); };
  carte.arbres.forEach(a => ajoute(a.x, a.y, 26));
  carte.rochers.forEach(r => ajoute(r.x, r.y, 44));
  carte.filons.forEach(f => ajoute(f.x, f.y, 52));
  carte.camps.forEach(c => { ajoute(c.x, c.y - 12, 92); ajoute(c.x + 150, c.y + 110, 34); });
  return g;
}

export function ajouteObstacle(g, x, y, r) { const k = Math.floor(x / CELLULE) + ',' + Math.floor(y / CELLULE); let l = g.get(k); if (!l) g.set(k, l = []); l.push({ x, y, r }); }

function pousse(u, x, y, R) {
  const dx = u.x - x, dy = (u.y - y) * 1.8, d = Math.hypot(dx, dy);
  if (d < R && d > 0.01) { const k = (R - d) / d; u.x += dx * k; u.y += dy * k / 1.8; }
}

export function collisions(u, g, carte) {
  const r = RAYON_HEROS;
  const cx0 = Math.floor((u.x - 150) / CELLULE), cx1 = Math.floor((u.x + 150) / CELLULE);
  const cy0 = Math.floor((u.y - 150) / CELLULE), cy1 = Math.floor((u.y + 150) / CELLULE);
  for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
    const l = g.get(cx + ',' + cy); if (!l) continue;
    for (const o of l) pousse(u, o.x, o.y, o.r + r);
  }
  u.x = Math.max(60, Math.min(carte.w - 60, u.x));
  u.y = Math.max(60, Math.min(carte.h - 60, u.y));
}

export function dirCol(dx, dy) { const a = Math.atan2(dy, dx); return ((Math.round((Math.PI / 2 - a) / (Math.PI / 4)) % 8) + 8) % 8; }

// un pas de simulation pour un héros : entrée {ix,iy} (vecteur de longueur ≤ 1)
export function pasHeros(H, dt, g, carte) {
  let ix = +H.ix || 0, iy = +H.iy || 0;
  const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
  H.bouge = m > 0.1;
  if (H.bouge) { H.x += ix * VITESSE_HEROS * dt; H.y += iy * VITESSE_HEROS * dt; H.dir = dirCol(ix, iy); }
  collisions(H, g, carte);
}

export function heroDepart(carte, i) {
  const c = carte.camps[i];
  return { x: c.x + (i === 0 ? 150 : -150), y: c.y + 220, dir: i === 0 ? 2 : 6, ix: 0, iy: 0, bouge: false };
}

const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export function codeValide(c) { return typeof c === 'string' && /^[A-HJ-NP-Z]{4}$/.test(c); }
export function nouveauCode(alea = Math.random) { let s = ''; for (let i = 0; i < 4; i++) s += LETTRES[Math.floor(alea() * LETTRES.length)]; return s; }
