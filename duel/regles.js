// Ex Ruinis — duel, étape 2 : grille d'hexagones, bâtiments, villageois, impôt, jour et nuit.
// Partagé par le serveur (qui fait foi) et le navigateur (aperçus, coûts, couleurs vert/rouge).
import { HEROS, dirCol, collisions, grilleCollisions, ajouteObstacle, distRiviere } from './monde.js';

// ---------------------------------------------------------------- hexagones (pointe à droite, aplatis par la perspective)
export const HEX_R = 156, HEX_SY = 0.62;
const S3 = Math.sqrt(3);
export const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]]; // côté i de l'hexagone -> voisin
export function hexVersMonde(q, r) { return { x: HEX_R * 1.5 * q, y: HEX_SY * HEX_R * S3 * (r + q / 2) }; }
export function mondeVersHex(x, y) {
  const qf = x / (HEX_R * 1.5), rf = (y / HEX_SY) / (HEX_R * S3) - qf / 2, sf = -qf - rf;
  let q = Math.round(qf), r = Math.round(rf); const s = Math.round(sf);
  const dq = Math.abs(q - qf), dr = Math.abs(r - rf), ds = Math.abs(s - sf);
  if (dq > dr && dq > ds) q = -r - s; else if (dr > ds) r = -q - s;
  return { q, r };
}
export function coinsHex(q, r) {
  const c = hexVersMonde(q, r), L = [];
  for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; L.push({ x: c.x + HEX_R * Math.cos(a), y: c.y + HEX_R * Math.sin(a) * HEX_SY }); }
  return L;
}
const tourne = ([q, r], k) => { let x = q, z = r, y = -q - r; for (let i = 0; i < k; i++) { const nx = -z, ny = -x, nz = -y; x = nx; y = ny; z = nz; } return [x, z]; };

// ---------------------------------------------------------------- bâtiments
export const BAT = {
  donjon: {
    nom: 'Donjon', forme: [[0, 0], ...DIRS], fixe: true, pv: [500, 750, 1050], vue: 1250,
    img: ['bat/donjon-1', 'bat/donjon-2', 'bat/donjon-3'], w: [375, 400, 500],
    niveaux: [{ loge: 3, charge: 5, impot: 10 }, { cout: { bois: 100, pierre: 60, or: 20 }, t: 35, loge: 5, charge: 6, impot: 18 }, { cout: { bois: 180, pierre: 130, or: 45 }, t: 50, loge: 7, charge: 7, impot: 26 }],
    texte: 'Cœur du royaume. Son niveau fixe le niveau maximum des autres bâtiments.',
  },
  maison: {
    nom: 'Maison', forme: [[0, 0]], pv: [120, 180, 260], vue: 450, img: ['bat/maison-1', 'bat/maison-2', 'bat/maison-3'], w: [312, 312, 312], socle: true,
    niveaux: [{ cout: { bois: 30 }, t: 10, impot: 8, loge: 2 }, { cout: { bois: 40, pierre: 20 }, t: 16, impot: 13, loge: 3 }, { cout: { bois: 60, pierre: 40, or: 15 }, t: 24, impot: 19, loge: 4 }],
    texte: 'Paie l\'impôt à chaque aube et loge des villageois.',
  },
  atelier: {
    nom: 'Atelier de bûcheron', forme: [[0, 0], [1, 0]], depot: ['bois'], pv: [150, 220, 300], vue: 500, img: ['bat/atelier-1', 'bat/atelier-2', 'bat/atelier-3'], w: [375, 375, 375], socle: true,
    niveaux: [{ cout: { bois: 25 }, t: 10, charge: 6 }, { cout: { bois: 40, pierre: 15 }, t: 18, charge: 8 }, { cout: { bois: 70, pierre: 35 }, t: 28, charge: 10 }],
    texte: 'Dépôt de bois : à poser près d\'une forêt. Les villageois y portent plus à chaque niveau.',
  },
  carriere: {
    nom: 'Carrière', forme: [[0, 0], [1, 0]], depot: ['pierre', 'or'], pv: [150, 220, 300], vue: 500, img: ['bat/carriere-1', 'bat/carriere-2', 'bat/carriere-3'], w: [375, 375, 375], socle: true,
    niveaux: [{ cout: { bois: 35 }, t: 12, charge: 6 }, { cout: { bois: 50, pierre: 15 }, t: 20, charge: 8 }, { cout: { bois: 80, pierre: 40 }, t: 30, charge: 10 }],
    texte: 'Dépôt de pierre et d\'or : à poser près des rochers ou d\'un filon.',
  },
  tour: {
    nom: 'Tour', forme: [[0, 0]], pv: [160, 260, 420], vue: [1150, 1300, 1450], img: ['bat/tour-1', 'bat/tour-2', 'bat/tour-3'], w: [138, 200, 188],
    noms: ['Tour de guet', 'Tour d\'archers', 'Tour de pierre'],
    niveaux: [{ cout: { bois: 30 }, t: 12 }, { cout: { bois: 40, pierre: 20 }, t: 18, archers: 1 }, { cout: { bois: 30, pierre: 60, or: 10 }, t: 26, archers: 1 }],
    texte: 'Voit loin dans le brouillard. Tes soldats peuvent y monter pour tirer à l\'abri (2 à 4 places selon le niveau) ; au niveau 2, un archer y est posté d\'office.',
  },
  caserne: {
    nom: 'Caserne', forme: [[0, 0]], pv: [260, 380, 520], vue: 550, img: ['bat/caserne-1', 'bat/caserne-2', 'bat/caserne-3'], w: [330, 330, 340], socle: true,
    niveaux: [{ cout: { bois: 50, pierre: 15 }, t: 12 }, { cout: { bois: 50, pierre: 35, or: 15 }, t: 18 }, { cout: { bois: 70, pierre: 60, or: 30 }, t: 24 }],
    texte: 'Forme les soldats : lanciers, archers au niveau 2, cavaliers au niveau 3. Ton armée suit ton héros, ou marche vers ton drapeau.',
  },
  moulin: {
    nom: 'Moulin', forme: [[0, 0]], pv: [140, 200, 280], vue: 450, img: ['bat/moulin-vent', 'bat/moulin-vent', 'bat/moulin-vent'], w: [270, 290, 310], socle: true, min: 2,
    niveaux: [{ cout: { bois: 40, pierre: 25 }, t: 16, or: 6 }, { cout: { bois: 40, pierre: 40, or: 10 }, t: 20, or: 9 }, { cout: { bois: 60, pierre: 60, or: 20 }, t: 26, or: 13 }],
    texte: 'Moud le grain : de l\'or à chaque aube. Au bord de la rivière, c\'est un moulin à eau qui rapporte moitié plus.',
  },
  scierie: {
    nom: 'Scierie', forme: [[0, 0], [1, 0]], depot: ['bois'], pv: [180, 260, 340], vue: 500, img: ['bat/scierie', 'bat/scierie', 'bat/scierie'], w: [380, 380, 380], socle: true, min: 2,
    niveaux: [{ cout: { bois: 50, pierre: 30 }, t: 18, charge: 8, bonus: .25 }, { cout: { bois: 60, pierre: 40, or: 10 }, t: 22, charge: 10, bonus: .35 }, { cout: { bois: 80, pierre: 60, or: 20 }, t: 28, charge: 12, bonus: .5 }],
    texte: 'Dépôt de bois qui débite les grumes en planches : chaque bois déposé ici rapporte un quart de plus.',
  },
  siege: {
    nom: 'Atelier de siège', forme: [[0, 0], [1, 0]], pv: [220, 320, 420], vue: 500, img: ['bat/atelier-siege', 'bat/atelier-siege', 'bat/atelier-siege'], w: [380, 380, 380], socle: true, min: 2,
    niveaux: [{ cout: { bois: 80, pierre: 30, or: 20 }, t: 20 }, { cout: { bois: 60, pierre: 50, or: 20 }, t: 24 }, { cout: { bois: 80, pierre: 80, or: 30 }, t: 30 }],
    texte: 'Construit des catapultes : lentes et fragiles, mais elles abattent murs et donjons de loin.',
  },
  lanterne: {
    nom: 'Lanterne', forme: [[0, 0]], pv: [40, 40, 40], vue: 700, img: ['bat/lanterne', 'bat/lanterne', 'bat/lanterne'], w: [62, 62, 62], petit: true,
    niveaux: [{ cout: { bois: 6 }, t: 4 }],
    texte: 'Éclaire la nuit et repousse le brouillard autour d\'elle.',
  },
};
// bâtiments de la campagne (non constructibles) : cages des prisonniers, avant-poste du baron
BAT.cage = { nom: 'Cage', forme: [[0, 0]], pv: [160], vue: 300, img: ['bat/cage-bois'], w: [250], socle: true, niveaux: [{}], texte: 'Un prisonnier du baron. Brise la cage pour le libérer.' };
BAT.avantposte = { nom: 'Avant-poste du baron', forme: [[0, 0]], pv: [700], vue: 900, img: ['bat/avant-poste-bois'], w: [330], socle: true, niveaux: [{}], texte: 'La tour de guet du baron Corvin. Abats-la pour ouvrir la route de son fort.' };
// décor de la campagne : la forge (en ruine, puis relevée quand Brun est libre) et le puits du hameau
BAT.forge = { nom: 'Forge', forme: [[0, 0]], pv: [900, 900], vue: 300, img: ['bat/forge-ruine', 'bat/forge'], w: [312, 312], socle: true, decor: true, niveaux: [{}, {}], texte: 'La vieille forge du hameau. Seul un forgeron pourrait la rallumer.', texte2: 'Brun y forge les armures de tes soldats : ils ont un cinquième de vie en plus.' };
BAT.puits = { nom: 'Puits', forme: [[0, 0]], pv: [900], vue: 300, img: ['bat/puits'], w: [300], socle: true, decor: true, niveaux: [{}], texte: 'Le puits du hameau : là où l\'on vient puiser l\'eau et les nouvelles.' };
BAT.tente = { nom: 'Tente', forme: [[0, 0]], pv: [260], vue: 400, img: ['bat/tente-corvin'], w: [300], socle: true, niveaux: [{ loge: 0 }], texte: 'Un campement ennemi.' };
export const CONSTRUCTIBLES = ['maison', 'atelier', 'carriere', 'tour', 'caserne', 'moulin', 'scierie', 'siege', 'lanterne'];
// le moulin au bord de l'eau devient un moulin à eau
export const pres_eau = (carte, b) => { if (!carte || !carte.riviere) return false; const c = centreBat(b); return distRiviere(carte.riviere, c.x, c.y) < carte.riviere.larg / 2 + 260; };
export const imgBat = (b, carte) => b.type === 'moulin' && pres_eau(carte, b) ? 'bat/moulin-eau' : BAT[b.type].img[Math.max(0, b.niv - 1)];
export const vueBat = b => { const v = BAT[b.type].vue; return Array.isArray(v) ? v[Math.max(0, b.niv - 1)] : v; };
export const nomBat = b => (BAT[b.type].noms && b.niv ? BAT[b.type].noms[b.niv - 1] : BAT[b.type].nom);
export const RENFORT = { or: 8 };

export const JOUR = 95, NUIT = 40, CYCLE = JOUR + NUIT;
export const VIL_COUT = { or: 8 }, VIL_T = 9, VIL_VITESSE = 150;
export const RECOLTE = { bois: 1.0, pierre: 1.5, or: 2.0 }; // secondes par unité
// le temps du duel : à 9 min le cor de guerre (impôt et formations doublés), à 13 min la mort subite :
// les duels finissent entre 12 et 15 minutes (avant : 10 et 15 min, des parties jusqu'à 17 min)
export const COR = 540, SUBITE = 780;
export const tempo = S => (S.mode === 'duel' && S.t >= COR ? 2 : 1);
export const STOCK = { bois: 12, pierre: 18, or: 60 };      // par arbre / rocher / filon

export function coutPour(type, niv, heros) {
  const n = BAT[type].niveaux[niv]; if (!n || !n.cout) return null;
  const k = heros === 'prince' ? 0.85 : 1, c = {};
  for (const r in n.cout) c[r] = Math.ceil(n.cout[r] * k);
  return c;
}
// vendre un bâtiment : la moitié de tout ce qu'il a coûté (moins s'il est abîmé), et tout le chantier en cours
export const VENTE = .5;
export function valeurVente(b, heros) {
  const B = BAT[b.type]; if (!B || !CONSTRUCTIBLES.includes(b.type)) return null;
  const v = { bois: 0, pierre: 0, or: 0 }, pvMax = b.max || B.pv[Math.max(0, b.niv - 1)] || 1;
  const etat = b.niv ? Math.max(.3, Math.min(1, b.pv / pvMax)) : 1;
  for (let n = 0; n < b.niv; n++) { const c = coutPour(b.type, n, heros) || {}; for (const k in c) v[k] += c[k] * VENTE * etat; }
  if (b.ch != null) { const c = coutPour(b.type, b.niv, heros) || {}; for (const k in c) v[k] += c[k]; }
  if ((b.arch || 0) >= 2) v.or += RENFORT.or * VENTE;
  for (const k in v) v[k] = Math.floor(v[k]);
  return v;
}
export function peutPayer(res, c) { return !!c && Object.entries(c).every(([k, v]) => (res[k] || 0) >= v); }
export function payer(res, c) { for (const k in c) res[k] -= c[k]; }

export function cases(type, q, r, rot = 0) { return BAT[type].forme.map(d => { const [a, b] = tourne(d, rot); return [q + a, r + b]; }); }
export function centreBat(b) {
  const L = cases(b.type, b.q, b.r, b.rot || 0).map(([q, r]) => hexVersMonde(q, r));
  return { x: L.reduce((s, p) => s + p.x, 0) / L.length, y: L.reduce((s, p) => s + p.y, 0) / L.length };
}
// L'orientation d'un bâtiment dessiné en trois-quarts : o = 0 face (entrée vers le bas-gauche), 1 face en miroir (bas-droite),
// 2 de dos (entrée vers le haut-droite), 3 de dos en miroir (haut-gauche). Par défaut, il regarde vers le donjon.
export const orientable = type => !!BAT[type] && BAT[type].socle && !BAT[type].decor && type !== 'donjon';
export function orientVers(S, j, b) {
  const d = S && donjonDe(S, j); if (!d || d === b) return 0;
  const c = centreBat(b), k = centreBat(d), dx = k.x - c.x, dy = k.y - c.y;
  return dy >= -40 ? (dx > 0 ? 1 : 0) : (dx < 0 ? 3 : 2);
}
export const orientDe = (S, b) => b.o == null ? orientVers(S, b.j, b) : b.o & 3;

// ---------------------------------------------------------------- remparts tracés librement
// Une palissade suit le doigt : une suite de pans droits d'environ SEG de long, à n'importe quel angle.
// Les chemins se calculent toujours sur la grille d'hexagones : on passe d'un hexagone au voisin
// si la ligne entre leurs centres ne traverse pas un pan qui bloque (les portes de son camp ne bloquent pas).
export const SEG = 110;
export const MUR = { cout: { bois: 4 }, porte: { bois: 10 }, pv: 90, pvPorte: 140, t: 1.6, tPorte: 3.5, max: 60 };
export const bloque = (w, j) => w.eau || (w.niv >= 1 && !(w.porte && w.j === j));
export const cassable = (w, j) => !w.eau && bloque(w, j);
function inter(ax, ay, bx, by, cx, cy, dx, dy) {
  const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (Math.abs(d) < 1e-9) return false;
  const u = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, v = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1;
}
// les pans rangés par cases de 240 px pour ne tester que ceux qui sont près
const CASE = 240;
export function indexMurs(S) {
  S.murGrid = new Map();
  for (const w of [...(S.murs || []), ...(S.eau || []), ...(S.eauPonts || [])]) {
    const x0 = Math.floor(Math.min(w.a.x, w.b.x) / CASE), x1 = Math.floor(Math.max(w.a.x, w.b.x) / CASE), y0 = Math.floor(Math.min(w.a.y, w.b.y) / CASE), y1 = Math.floor(Math.max(w.a.y, w.b.y) / CASE);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const k = x + ',' + y; let l = S.murGrid.get(k); if (!l) S.murGrid.set(k, l = []); l.push(w); }
  }
}
function pres(S, x0, y0, x1, y1, pad = 0) {
  if (!S.murGrid) indexMurs(S);
  const out = new Set();
  const a = Math.floor((Math.min(x0, x1) - pad) / CASE), b = Math.floor((Math.max(x0, x1) + pad) / CASE), c = Math.floor((Math.min(y0, y1) - pad) / CASE), d = Math.floor((Math.max(y0, y1) + pad) / CASE);
  for (let x = a; x <= b; x++) for (let y = c; y <= d; y++) { const l = S.murGrid.get(x + ',' + y); if (l) for (const w of l) out.add(w); }
  return out;
}
export function coupeMur(S, x0, y0, x1, y1, j, filtre) {
  if ((!S.murs || !S.murs.length) && !(S.eau && S.eau.length) && !(S.eauPonts && S.eauPonts.length)) return null;
  for (const w of pres(S, x0, y0, x1, y1)) if ((filtre ? filtre(w) : bloque(w, j)) && inter(x0, y0, x1, y1, w.a.x, w.a.y, w.b.x, w.b.y)) return w;
  return null;
}
// pousser une unité hors des murs (rayon r, en tenant compte de la perspective)
export function repousseMurs(S, u, j, r = 24) {
  if (!S.murs || !S.murs.length) return;
  for (const w of pres(S, u.x, u.y, u.x, u.y, r + 10)) {
    if (w.eau || !bloque(w, j)) continue;
    const ax = w.a.x, ay = w.a.y, vx = w.b.x - ax, vy = w.b.y - ay, L = vx * vx + vy * vy || 1;
    let t = ((u.x - ax) * vx + (u.y - ay) * vy) / L; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + vx * t, py = ay + vy * t, dx = u.x - px, dy = (u.y - py) * 1.5, d = Math.hypot(dx, dy);
    if (d < r && d > 0.001) { u.x = px + dx / d * r; u.y = py + dy / d * r / 1.5; }
  }
}
const distSeg = (p, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, L = vx * vx + vy * vy || 1; let t = ((p.x - a.x) * vx + (p.y - a.y) * vy) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(p.x - a.x - vx * t, (p.y - a.y - vy * t) / HEX_SY); };
// un pan peut-il être posé là ?
export function panLibre(S, carte, j, a, b) {
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  if (Math.min(a.x, b.x) < 100 || Math.min(a.y, b.y) < 100 || Math.max(a.x, b.x) > carte.w - 100 || Math.max(a.y, b.y) > carte.h - 100) return false;
  for (let i = 0; i < carte.arbres.length; i++) if (S.noeuds.a[i] > 0 && distSeg(carte.arbres[i], a, b) < 46) return false;
  for (let i = 0; i < carte.rochers.length; i++) if (S.noeuds.r[i] > 0 && distSeg(carte.rochers[i], a, b) < 66) return false;
  for (const f of carte.filons) if (distSeg(f, a, b) < 76) return false;
  if (carte.riviere && (distRiviere(carte.riviere, a.x, a.y) < carte.riviere.larg / 2 + 30 || distRiviere(carte.riviere, b.x, b.y) < carte.riviere.larg / 2 + 30 || distRiviere(carte.riviere, m.x, m.y) < carte.riviere.larg / 2 + 30)) return false;
  for (const bt of S.bat) for (const [q, r] of cases(bt.type, bt.q, bt.r, bt.rot || 0)) { const c = hexVersMonde(q, r); if (distSeg(c, a, b) < HEX_R * .62) return false; }
  // pas en travers d'un pan existant (le toucher par un bout, oui)
  for (const w of pres(S, a.x, a.y, b.x, b.y, 4)) {
    if (w.eau) continue;
    const bout = q => Math.hypot(q.x - w.a.x, q.y - w.a.y) < 6 || Math.hypot(q.x - w.b.x, q.y - w.b.y) < 6;
    if (bout(a) || bout(b)) continue;
    if (inter(a.x, a.y, b.x, b.y, w.a.x, w.a.y, w.b.x, w.b.y)) return false;
    if (distSeg(m, w.a, w.b) < 20) return false;
  }
  const h = mondeVersHex(m.x, m.y);
  return dansTerritoire(S, j, h.q, h.r);
}
// portes automatiques sur un tracé de n pans : une au milieu d'un petit tracé, puis environ une tous les 6 pans
export function portesAuto(n) {
  const L = [];
  if (n < 3) return L;
  if (n <= 8) { L.push(Math.floor((n - 1) / 2)); return L; }
  for (let i = 2; i < n - 1; i += 6) L.push(i);
  return L;
}
export function coutMurs(pans, portes, heros) {
  const k = heros === 'prince' ? 0.85 : 1, nP = portes.length, nM = pans.length - nP;
  return { bois: Math.ceil((nM * MUR.cout.bois + nP * MUR.porte.bois) * k) };
}
// une file de priorité (tas binaire)
class Tas {
  constructor() { this.a = []; this.p = []; this.n = 0; }
  met(x, p) { let i = this.n++; this.a[i] = x; this.p[i] = p; while (i) { const k = (i - 1) >> 1; if (this.p[k] <= p) break; this.a[i] = this.a[k]; this.p[i] = this.p[k]; i = k; } this.a[i] = x; this.p[i] = p; }
  prend() {
    const top = this.a[0], x = this.a[--this.n], p = this.p[this.n]; let i = 0;
    for (;;) { let k = 2 * i + 1; if (k >= this.n) break; if (k + 1 < this.n && this.p[k + 1] < this.p[k]) k++; if (this.p[k] >= p) break; this.a[i] = this.a[k]; this.p[i] = this.p[k]; i = k; }
    if (this.n) { this.a[i] = x; this.p[i] = p; }
    return top;
  }
}
const PAS_HEX = 210; // distance moyenne entre centres d'hexagones voisins (perspective comprise)
// calcul de chemin sur la grille d'hexagones
function bfs(S, de, vers, j) {
  const h0 = mondeVersHex(de.x, de.y), h1 = mondeVersHex(vers.x, vers.y), k1 = h1.q + ',' + h1.r;
  // A* sur la grille d'hexagones (le coût restant estimé : la distance à vol d'oiseau)
  const prev = new Map([[h0.q + ',' + h0.r, null]]), cout = new Map([[h0.q + ',' + h0.r, 0]]), file = new Tas();
  const est = (q, r) => { const c = hexVersMonde(q, r); return Math.hypot(c.x - vers.x, c.y - vers.y) / PAS_HEX; };
  file.met([h0.q, h0.r], est(h0.q, h0.r));
  let n = 0, trouve = false, fin = k1;
  while (file.n && n++ < 5000) {
    const [q, r] = file.prend();
    if (q + ',' + r === k1) { trouve = true; break; }
    // d'ici, la cible se voit sans mur entre les deux : inutile de chercher plus loin (chemins longs bon marché)
    if (n > 1) { const c0 = hexVersMonde(q, r); if (!coupeMur(S, c0.x, c0.y, vers.x, vers.y, j)) { trouve = true; fin = q + ',' + r; break; } }
    const c1 = hexVersMonde(q, r);
    for (let c = 0; c < 6; c++) {
      const q2 = q + DIRS[c][0], r2 = r + DIRS[c][1], k = q2 + ',' + r2; if (prev.has(k)) continue;
      const c2 = hexVersMonde(q2, r2); if (coupeMur(S, c1.x, c1.y, c2.x, c2.y, j)) continue;
      const g = cout.get(q + ',' + r) + 1; cout.set(k, g);
      prev.set(k, q + ',' + r); file.met([q2, r2], g + est(q2, r2));
    }
  }
  if (!trouve) return null;
  const pts = []; let k = fin;
  while (k) { const [q, r] = k.split(',').map(Number); pts.unshift(hexVersMonde(q, r)); k = prev.get(k); }
  const dep = pts.shift(); if (!pts.length) return [{ x: vers.x, y: vers.y }];
  if (fin === k1) pts[pts.length - 1] = { x: vers.x, y: vers.y }; else pts.push({ x: vers.x, y: vers.y });
  pts.depart = dep;
  return pts;
}
// Une enceinte doit toujours avoir des portes : si un bâtiment du camp se retrouve enfermé, on ouvre
// au moins une porte (côté forêt), puis une pour 9 pans d'enceinte, bien réparties.
function enferme(S, h0, j) {
  const vus = new Set([h0.q + ',' + h0.r]), file = [[h0.q, h0.r]], bord = new Set();
  let n = 0;
  while (file.length) {
    const [q, r] = file.shift(); if (++n > 700) return null;
    const c1 = hexVersMonde(q, r);
    for (let c = 0; c < 6; c++) {
      const q2 = q + DIRS[c][0], r2 = r + DIRS[c][1], k = q2 + ',' + r2; if (vus.has(k)) continue;
      const c2 = hexVersMonde(q2, r2), w = coupeMur(S, c1.x, c1.y, c2.x, c2.y, j, x => x.j === j && !x.eau);
      if (w) { bord.add(w); continue; }
      vus.add(k); file.push([q2, r2]);
    }
  }
  return [...bord];
}
export function assurePortes(S, carte, j) {
  indexMurs(S);
  const m = w => ({ x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 });
  const vus = new Set();
  for (const b of S.bat.filter(b => b.j === j)) {
    const c0 = centreBat(b), bord = enferme(S, mondeVersHex(c0.x, c0.y), j); if (!bord || !bord.length) continue;
    const cle = bord.map(w => w.id).sort().join(); if (vus.has(cle)) continue; vus.add(cle);
    const besoin = Math.max(1, Math.floor(bord.length / 9));
    const foret = w => { let bd = 1e9; carte.arbres.forEach((t, i) => { if (S.noeuds.a[i] > 0) bd = Math.min(bd, Math.hypot(t.x - m(w).x, t.y - m(w).y)); }); return bd; };
    while (bord.filter(w => w.porte).length < besoin) {
      const portes = bord.filter(w => w.porte), libres = bord.filter(w => !w.porte); if (!libres.length) break;
      const score = w => portes.length ? Math.min(...portes.map(p => Math.hypot(m(p).x - m(w).x, m(p).y - m(w).y))) : -foret(w);
      libres.sort((a, b) => score(b) - score(a));
      const w = libres[0]; w.porte = true; if (w.niv >= 1) w.pv = Math.max(w.pv, MUR.pvPorte); else w.ch = Math.max(w.ch || 0, MUR.tPorte);
    }
  }
  indexMurs(S);
}
// prochain point à viser pour aller de u vers p sans buter contre un mur
export function cheminVers(S, u, p, j, sansPont) {
  // la rivière entre nous et le but : on passe par le meilleur pont ouvert (entrée, tablier, sortie)
  if (!sansPont && S.ponts && S.ponts.length && coupeMur(S, u.x, u.y, p.x, p.y, j, w => w.eau)) {
    let best = null, bd = 1e12;
    S.ponts.forEach((b, i) => { if (S.pontsCasses && S.pontsCasses[i]) return; const d = Math.hypot(b.x - u.x, b.y - u.y) + Math.hypot(b.x - p.x, b.y - p.y); if (d < bd) { bd = d; best = b; } });
    if (best) {
      const cote = u.y > best.y ? 1 : -1, m = best.larg / 2 + 90;
      const entree = { x: best.x, y: best.y + cote * m }, sortie = { x: best.x, y: best.y - cote * m };
      if (Math.abs(u.x - best.x) < 70 && Math.abs(u.y - best.y) < m + 10) return sortie; // sur le pont
      return Math.hypot(entree.x - u.x, entree.y - u.y) < 60 ? sortie : cheminVers(S, u, entree, j, true);
    }
  }
  if (!coupeMur(S, u.x, u.y, p.x, p.y, j)) { u.chemin = null; return p; }
  const cle = Math.round(p.x / 40) + ',' + Math.round(p.y / 40), t = S.t || 0;
  if (!u.chemin || u.chemin.k !== cle || t - u.chemin.t > 4 || t < u.chemin.t) u.chemin = { k: cle, t, pts: bfs(S, u, p, j), i: 0 };
  const C = u.chemin; if (!C.pts) return p;
  while (C.i < C.pts.length - 1 && Math.hypot(C.pts[C.i].x - u.x, C.pts[C.i].y - u.y) < 50) C.i++;
  while (C.i < C.pts.length - 1 && !coupeMur(S, u.x, u.y, C.pts[C.i + 1].x, C.pts[C.i + 1].y, j)) C.i++;
  const T = C.pts[C.i];
  // le chemin passe par une porte étroite : si la ligne droite vers le prochain point frôle le mur
  // à côté de la porte, on vise d'abord le milieu de la porte
  if (coupeMur(S, u.x, u.y, T.x, T.y, j)) {
    const av = C.i > 0 ? C.pts[C.i - 1] : C.pts.depart;
    if (av) {
      for (const w of pres(S, av.x, av.y, T.x, T.y)) if (w.porte && w.j === j && inter(av.x, av.y, T.x, T.y, w.a.x, w.a.y, w.b.x, w.b.y)) { const m = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 }; if (Math.hypot(m.x - u.x, m.y - u.y) > 30) return m; break; }
      if (!coupeMur(S, u.x, u.y, av.x, av.y, j) && Math.hypot(av.x - u.x, av.y - u.y) > 30) return av;
    }
  }
  return T;
}

// ---------------------------------------------------------------- état initial de l'économie
export function initEco(S, carte) {
  S.res = [{ bois: 40, pierre: 0, or: 40 }, { bois: 40, pierre: 0, or: 40 }];
  S.coffres = (carte.coffres || []).map(() => 0);
  S.rep = [{ bois: 1, pierre: 1, or: 0 }, { bois: 1, pierre: 1, or: 0 }];
  S.form = [[], []];
  S.noeuds = { a: carte.arbres.map(() => STOCK.bois), r: carte.rochers.map(() => STOCK.pierre), f: carte.filons.map(() => STOCK.or) };
  S.bat = []; S.vil = []; S.murs = []; S.murGrid = null; S.nid = 1; S.cycle = 0; S.eau = carte.eau || [];
  S.ponts = carte.riviere ? carte.riviere.ponts.map(b => ({ x: b.x, y: b.y, larg: carte.riviere.larg })) : [];
  S.mode = S.mode || 'duel';
  carte.camps.forEach((c, j) => {
    const h = mondeVersHex(c.x, c.y);
    S.bat.push({ id: S.nid++, type: 'donjon', j, q: h.q, r: h.r, rot: 0, niv: 1, pv: BAT.donjon.pv[0] });
    for (let k = 0; k < 2; k++) ajouterVillageois(S, j, c.x + (k ? 90 : -90) * (j ? -1 : 1), c.y + 170);
  });
}

function ajouterVillageois(S, j, x, y) {
  S.vil.push({ id: S.nid++, j, x, y, dir: 0, etat: 'repos', tache: null, cible: null, charge: 0, porte: null, t: 0, chantier: null });
}

// ---------------------------------------------------------------- calculs
export function donjonDe(S, j) { return S.bat.find(b => b.type === 'donjon' && b.j === j); }
export function capacite(S, j) {
  let c = 0;
  for (const b of S.bat) if (b.j === j && b.niv > 0) { const n = BAT[b.type].niveaux[b.niv - 1]; if (n.loge) c += n.loge; }
  return c;
}
export function population(S, j) { return S.vil.filter(v => v.j === j).length; }
export function impotDe(S, j, heros, carte) {
  let n = 0;
  for (const b of S.bat) if (b.j === j && (b.type === 'maison' || b.type === 'donjon') && b.niv > 0) n += BAT[b.type].niveaux[b.niv - 1].impot;
  for (const b of S.bat) if (b.j === j && b.type === 'moulin' && b.niv > 0) n += BAT.moulin.niveaux[b.niv - 1].or * (pres_eau(carte, b) ? 1.5 : 1);
  return Math.round(n * (heros === 'duchesse' ? 1.2 : 1) * tempo(S));
}
export function chargeMax(S, v) {
  const d = depotLePlusProche(S, v, v.porte || 'bois');
  const b = d && BAT[d.type].niveaux[Math.max(0, d.niv - 1)];
  return (b && b.charge) || 5;
}
export function depotLePlusProche(S, p, res) {
  let best = null, bd = 1e9;
  for (const b of S.bat) {
    if (b.j !== p.j || b.niv < 1) continue;
    if (b.type !== 'donjon' && !(BAT[b.type].depot || []).includes(res)) continue;
    const c = centreBat(b), d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}
// la campagne prend son temps le jour : l'horloge y avance moins vite (une journée dure ~2 min 45),
// et le joueur peut lancer la nuit quand il est prêt ; les villageois dorment la nuit
export const JOUR_LENT = .55;
export const lentJour = (S) => S.mode === 'campagne' && S.t % CYCLE < JOUR - 12;
export function resteReel(t, campagne) { const p = phaseDuJour(t); if (!campagne || p.nuit) return p.reste; return Math.max(0, p.reste - 12) / JOUR_LENT + Math.min(12, p.reste); }
export const nuitRepos = S => S.mode === 'campagne' && S.t % CYCLE >= JOUR - 4;
export function phaseDuJour(t) { const x = t % CYCLE; return x < JOUR ? { nuit: false, reste: JOUR - x, x } : { nuit: true, reste: CYCLE - x, x }; }

// une case est-elle libre ? (arbre, rocher, filon, feu ou bâtiment)
const DANS = HEX_R * 0.82;
export function caseLibre(S, carte, q, r) {
  const c = hexVersMonde(q, r);
  if (c.x < 160 || c.y < 160 || c.x > carte.w - 160 || c.y > carte.h - 160) return false;
  const proche = (o) => Math.hypot(o.x - c.x, (o.y - c.y) / HEX_SY) < DANS;
  for (let i = 0; i < carte.arbres.length; i++) if (S.noeuds.a[i] > 0 && proche(carte.arbres[i])) return false;
  for (let i = 0; i < carte.rochers.length; i++) if (S.noeuds.r[i] > 0 && proche(carte.rochers[i])) return false;
  for (const f of carte.filons) if (proche(f)) return false;
  if (carte.riviere && distRiviere(carte.riviere, c.x, c.y) < carte.riviere.larg / 2 + 75) return false;
  for (const cp of carte.camps) if (proche({ x: cp.x + 150, y: cp.y + 110 })) return false;
  for (const b of S.bat) for (const [bq, br] of cases(b.type, b.q, b.r, b.rot || 0)) if (bq === q && br === r) return false;
  return true;
}
// on ne construit que sur son territoire : près de son donjon ou de ses bâtiments
export function dansTerritoire(S, j, q, r) {
  const c = hexVersMonde(q, r);
  for (const b of S.bat) {
    if (b.j !== j) continue;
    const p = centreBat(b), R = b.type === 'donjon' ? (S.porteeDonjon || 1700 + 300 * (b.niv - 1)) : 650;
    if (Math.hypot(p.x - c.x, (p.y - c.y) * 1.25) < R) return true;
  }
  return false;
}
export function placementOk(S, carte, j, type, q, r, rot) {
  const L = cases(type, q, r, rot);
  return L.map(([a, b]) => caseLibre(S, carte, a, b) && dansTerritoire(S, j, a, b));
}

// ---------------------------------------------------------------- commandes des joueurs (validées par le serveur)
export function commande(S, carte, j, heros, m) {
  const res = S.res[j];
  if (m.t === 'cons') {
    const type = m.type; if (!CONSTRUCTIBLES.includes(type)) return 'Bâtiment inconnu';
    const q = m.q | 0, r = m.r | 0, rot = ((m.rot | 0) % 6 + 6) % 6;
    if (BAT[type].min && donjonDe(S, j).niv < BAT[type].min) return 'Il faut un donjon niveau ' + BAT[type].min;
    if (S.permis && !S.permis.includes(type)) return 'Pas encore disponible';
    if (!placementOk(S, carte, j, type, q, r, rot).every(Boolean)) return 'Emplacement occupé ou hors de ton territoire';
    const c = coutPour(type, 0, heros); if (!peutPayer(res, c)) return 'Pas assez de ressources';
    payer(res, c);
    const nb = { id: S.nid++, type, j, q, r, rot, niv: 0, pv: Math.round(BAT[type].pv[0] * .3), ch: BAT[type].niveaux[0].t, chT: BAT[type].niveaux[0].t };
    if (orientable(type)) nb.o = m.o == null ? orientVers(S, j, nb) : (m.o | 0) & 3;
    S.bat.push(nb);
    S.batChange = true;
    return null;
  }
  if (m.t === 'amel') {
    const b = S.bat.find(x => x.id === m.id && x.j === j); if (!b) return 'Bâtiment introuvable';
    if (b.ch != null) return 'Déjà en chantier';
    if (b.niv >= BAT[b.type].niveaux.length) return 'Niveau maximum atteint';
    const dj = donjonDe(S, j);
    if (b.type !== 'donjon' && b.niv >= dj.niv) return 'Améliore d\'abord ton donjon';
    if (S.ruine && b.type !== 'donjon') return 'Relève d\'abord ton donjon';
    if (S.plafond && b.type === 'donjon' && b.niv >= S.plafond) return 'Pas encore : l\'histoire t\'attend ailleurs';
    const c = coutPour(b.type, b.niv, heros); if (!peutPayer(res, c)) return 'Pas assez de ressources';
    payer(res, c);
    b.ch = b.chT = BAT[b.type].niveaux[b.niv].t; b.amel = true;
    return null;
  }
  if (m.t === 'nuit') {
    if (S.mode !== 'campagne') return 'La nuit ne se commande qu\'en campagne';
    const x = S.t % CYCLE; if (x >= JOUR - 6) return 'La nuit tombe déjà';
    S.t += JOUR - 6 - x; return null;
  }
  if (m.t === 'vente') {
    const b = S.bat.find(x => x.id === m.id && x.j === j); if (!b) return 'Bâtiment introuvable';
    const v = valeurVente(b, heros); if (!v) return 'Ce bâtiment ne se vend pas';
    for (const k in v) res[k] += v[k];
    for (const o of S.vil) if (o.chantier === b.id) { o.chantier = null; if (o.ordre && o.ordre.bat) o.ordre = null; }
    S.bat = S.bat.filter(x => x !== b); S.batChange = true;
    const c = centreBat(b);
    (S.evtsCmd || (S.evtsCmd = [])).push({ t: 'vente', j, type: b.type, x: Math.round(c.x), y: Math.round(c.y), ...v });
    return null;
  }
  if (m.t === 'form') {
    if (population(S, j) + S.form[j].length >= capacite(S, j)) return 'Plus de place : construis une maison';
    if (S.form[j].length >= 4) return 'File de formation pleine';
    const c = { ...VIL_COUT }; if (!peutPayer(res, c)) return 'Pas assez d\'or';
    payer(res, c); S.form[j].push(VIL_T);
    return null;
  }
  if (m.t === 'mur') {
    // m.pts : les points du tracé, chaque pan relie deux points consécutifs
    if (!Array.isArray(m.pts) || m.pts.length < 2) return 'Trace une palissade';
    if (m.pts.length - 1 > MUR.max) return 'Tracé trop long';
    if (!S.murs) S.murs = [];
    indexMurs(S);
    const P = m.pts.map(p => ({ x: +p[0], y: +p[1] }));
    if (P.some(p => !isFinite(p.x) || !isFinite(p.y))) return 'Tracé invalide';
    const L = [];
    for (let i = 0; i + 1 < P.length; i++) {
      const a = P[i], b = P[i + 1], l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l < SEG * .5 || l > SEG * 1.35) return 'Tracé invalide';
      if (!panLibre(S, carte, j, a, b)) return 'Un morceau du tracé est gêné (arbre, rocher, bâtiment, autre mur) ou hors de ton territoire';
      L.push([a, b]);
    }
    const Pa = portesAuto(L.length), c = coutMurs(L, Pa, heros);
    if (!peutPayer(res, c)) return 'Pas assez de bois';
    payer(res, c);
    L.forEach(([a, b], i) => {
      const porte = Pa.includes(i);
      S.murs.push({ id: S.nid++, j, a: { x: Math.round(a.x), y: Math.round(a.y) }, b: { x: Math.round(b.x), y: Math.round(b.y) }, porte, niv: 0, pv: Math.round((porte ? MUR.pvPorte : MUR.pv) * .3), ch: porte ? MUR.tPorte : MUR.t });
    });
    assurePortes(S, carte, j);
    return null;
  }
  if (m.t === 'renfort') {
    const b = S.bat.find(x => x.id === m.id && x.j === j && x.type === 'tour'); if (!b) return 'Tour introuvable';
    if (b.niv < 2) return 'Il faut d\'abord une tour d\'archers';
    if ((b.arch || 0) >= 2) return 'La tour a déjà deux archers';
    if (!peutPayer(res, RENFORT)) return 'Pas assez d\'or';
    payer(res, RENFORT); b.arch = 2;
    return null;
  }
  if (m.t === 'ordre') {
    // une recrue reçoit un lieu : elle y fait ce que l'endroit appelle (récolter, bâtir, garder)
    const x = +m.x, y = +m.y; if (!isFinite(x) || !isFinite(y)) return 'Lieu invalide';
    const ids = (Array.isArray(m.ids) ? m.ids : [m.id]).slice(0, 40);
    let n = 0;
    for (const id of ids) {
      const v = S.vil.find(o => o.id === id && o.j === j); if (!v) continue;
      n++; ordreVillageois(S, carte, v, x, y);
    }
    return n ? null : 'Recrue introuvable';
  }
  if (m.t === 'rep') {
    const n = population(S, j);
    let b = Math.max(0, m.bois | 0), p = Math.max(0, m.pierre | 0), o = Math.max(0, m.or | 0);
    while (b + p + o > n) { if (o) o--; else if (p) p--; else b--; }
    S.rep[j] = { bois: b, pierre: p, or: o };
    return null;
  }
  return null;
}

// ---------------------------------------------------------------- ordres
const proie = { bois: 'a', pierre: 'r', or: 'f' };
export function ordreVillageois(S, carte, v, x, y) {
  // touché son donjon : la recrue retourne au panneau de répartition
  const dj = donjonDe(S, v.j);
  if (dj && Math.hypot(centreBat(dj).x - x, (centreBat(dj).y - y) * 1.3) < 260) { v.ordre = null; v.cible = null; if (v.chantier) libereChantier(S, v); return; }
  // une ressource sous le doigt ?
  let best = null, bd = 150;
  for (const [res, k] of Object.entries(proie)) {
    const L = k === 'a' ? carte.arbres : k === 'r' ? carte.rochers : carte.filons;
    for (let i = 0; i < L.length; i++) if (S.noeuds[k][i] > 0) { const d = Math.hypot(L[i].x - x, (L[i].y - y) * 1.3); if (d < bd) { bd = d; best = { k, i, res }; } }
  }
  if (v.chantier) libereChantier(S, v);
  if (best) { v.ordre = { res: best.res, x, y }; v.cible = best; v.evite = null; v.tache = best.res; return; }
  // un chantier ?
  const h = mondeVersHex(x, y + 40);
  const b = S.bat.find(o => o.j === v.j && o.ch != null && cases(o.type, o.q, o.r, o.rot || 0).some(([q, r]) => Math.abs(q - h.q) + Math.abs(r - h.r) + Math.abs(q - h.q + r - h.r) <= 2));
  if (b) { if (b.ouvrier) { const o = S.vil.find(z => z.id === b.ouvrier); if (o) { o.chantier = null; } } b.ouvrier = v.id; v.chantier = b.id; v.ordre = { bat: b.id, x, y }; return; }
  v.ordre = { garde: true, x, y };
}
function libereChantier(S, v) { const b = S.bat.find(o => o.id === v.chantier); if (b && b.ouvrier === v.id) b.ouvrier = null; v.chantier = null; }

// ---------------------------------------------------------------- simulation
function noeudPos(carte, k, i) { return k === 'a' ? carte.arbres[i] : k === 'r' ? carte.rochers[i] : carte.filons[i]; }

function cherche(S, carte, v, res) {
  if (v.ordre && v.ordre.res === res) { const p = { x: v.ordre.x, y: v.ordre.y, j: v.j, evite: v.evite }; v = p; }
  const k = proie[res], L = k === 'a' ? carte.arbres : k === 'r' ? carte.rochers : carte.filons, st = S.noeuds[k];
  let best = -1, bd = 1e9;
  // pas d'expédition au bout du monde : la ressource doit rester à portée du donjon
  const dj = S.bat.find(b => b.type === 'donjon' && b.j === v.j), cdj = dj ? centreBat(dj) : v;
  for (let i = 0; i < L.length; i++) { if (st[i] <= 0 || (v.evite && v.evite.includes(k + i))) continue; if (Math.hypot(L[i].x - cdj.x, L[i].y - cdj.y) > (k === "f" ? 7000 : 3600)) continue; const d = Math.hypot(L[i].x - v.x, L[i].y - v.y); if (d < bd) { bd = d; best = i; } }
  return best < 0 ? null : { k, i: best };
}

function marche(v, p, arret, dt, grille, carte, S) {
  const D0 = Math.hypot(p.x - v.x, p.y - v.y);
  // arrivé, ou presque arrivé mais coincé (arbre au cœur d'une forêt, dépôt derrière un angle) : on fait avec
  if (D0 <= arret || (D0 < arret + 110 && (v.stkTot || 0) > 1.5)) { v.bouge = false; v.stkTot = 0; v.prog = null; return true; }
  // filet de sécurité : si la distance au but ne baisse plus pendant 7 s, on abandonne la cible ou on passe en force
  const kp = Math.round(p.x / 60) + ',' + Math.round(p.y / 60);
  if (!v.prog || v.prog.k !== kp) v.prog = { k: kp, best: D0, t: 0 };
  else if (D0 < v.prog.best - 40) { v.prog.best = D0; v.prog.t = 0; }
  else if ((v.prog.t += dt) > 7) { v.prog.t = 0; v.prog.best = D0; if (v.cible) { (v.evite || (v.evite = [])).push(v.cible.k + v.cible.i); v.cible = null; } v.fant = 1.5; v.chemin = null; }
  const but = p;
  if (v.detT > 0) { v.detT -= dt; p = v.det; } else if (S) p = cheminVers(S, v, p, v.j);
  const dx = p.x - v.x, dy = p.y - v.y, d = Math.hypot(dx, dy) || 1;
  const x0 = v.x, y0 = v.y;
  // la distance d'arrêt ne vaut que pour le but final, pas pour un détour ou une étape du chemin
  const s = Math.max(0, Math.min((p === but ? d - arret : d) + 1, VIL_VITESSE * dt));
  v.x += dx / d * s; v.y += dy / d * s; v.dir = dirCol(dx, dy); v.bouge = true;
  const ox = v.x, oy = v.y;
  if (v.fant > 0) v.fant -= dt; // en dernier recours, quelques pas sans buter (forêt trop dense, coin de bâtiments)
  else { collisions(v, grille, carte, true); if (S) repousseMurs(S, v, v.j, 20); }
  // coincé contre un obstacle : on glisse sur le côté
  if (Math.hypot(v.x - ox, v.y - oy) > s * .6) { v.x += -dy / d * s * .7; v.y += dx / d * s * .7; }
  // vraiment bloqué : un détour franc sur le côté (alterné), et au bout d'un moment on abandonne cette cible
  if (!(v.detT > 0)) {
    // progrès net sur 1,2 s (un villageois qui oscille sur place compte comme bloqué)
    v.chkT = (v.chkT || 0) + dt;
    if (v.chkT > 1.2) { v.chkT = 0; v.lent = v.chk && Math.hypot(v.x - v.chk.x, v.y - v.chk.y) < VIL_VITESSE * .35; v.chk = { x: v.x, y: v.y }; }
    if (v.lent || Math.hypot(v.x - x0, v.y - y0) < s * .3) {
      v.stk = (v.stk || 0) + dt; v.stkTot = (v.stkTot || 0) + dt;
      if (v.stk > .7) { v.lent = false; v.stk = 0; v.cote = -(v.cote || 1); const tx = dx / d, ty = dy / d; v.det = { x: v.x - ty * v.cote * 190 - tx * 60, y: v.y + tx * v.cote * 190 - ty * 60 }; v.detT = 1.1; }
      if (v.stkTot > 6 && v.cible) { (v.evite || (v.evite = [])).push(v.cible.k + v.cible.i); v.cible = null; v.stkTot = 0; }
      else if (v.stkTot > 9) { v.fant = 1.4; v.chemin = null; v.stkTot = 0; }
    } else { v.stk = 0; v.stkTot = Math.max(0, (v.stkTot || 0) - dt * .5); }
  }
  return false;
}

export function pasEco(S, carte, grille, dt, heros, evts) {
  if (S.evtsCmd) { evts.push(...S.evtsCmd); S.evtsCmd = null; }
  recolteHeros(S, carte, dt, evts);
  // jour, nuit, impôt à l'aube
  const cyc = Math.floor(S.t / CYCLE);
  if (cyc > S.cycle) {
    S.cycle = cyc;
    for (let j = 0; j < S.res.length; j++) { const n = impotDe(S, j, heros[j], carte); if (n) { S.res[j].or += n; evts.push({ t: 'impot', j, n }); } }
  }
  // formation des villageois
  for (let j = 0; j < S.form.length; j++) {
    const f = S.form[j]; if (!f.length) continue;
    f[0] -= dt * tempo(S);
    if (f[0] <= 0) { f.shift(); const dj = donjonDe(S, j), c = centreBat(dj); ajouterVillageois(S, j, c.x + (Math.random() - .5) * 120, c.y + 170); evts.push({ t: 'vil', j }); }
  }
  // remparts : chaque camp monte ses côtés un par un, dans l'ordre du tracé
  for (let j = 0; j < S.res.length; j++) {
    const w = (S.murs || []).find(x => x.j === j && x.ch != null);
    if (w) { w.ch -= dt; if (w.ch <= 0) { w.ch = null; w.niv = 1; w.pv = w.porte ? MUR.pvPorte : MUR.pv; S.murVer = (S.murVer || 0) + 1; S.murGrid = null; if (!(S.murs || []).some(x => x.j === j && x.ch != null)) evts.push({ t: 'murs', j }); } }
  }
  // chantiers : un villageois par chantier
  for (const b of S.bat) {
    if (b.ch == null) continue;
    let o = b.ouvrier && S.vil.find(v => v.id === b.ouvrier);
    if (!o) {
      const c = centreBat(b); let bd = 1e9;
      for (const v of S.vil) if (v.j === b.j && !v.chantier) { const d = Math.hypot(v.x - c.x, v.y - c.y); if (d < bd) { bd = d; o = v; } }
      if (o) { b.ouvrier = o.id; o.chantier = b.id; }
    }
  }
  // le héros bâtit aussi (comme dans Kingshot) : immobile près d'un de ses chantiers, il y travaille
  S.joueurs.forEach((J, j) => {
    if (J.absent || J.mort) return;
    for (const b of S.bat) {
      if (b.j !== j || b.ch == null) continue;
      const c = centreBat(b); if (Math.hypot(c.x - J.x, (c.y + 60 - J.y) * 1.2) > zoneChantier(b)) continue;
      b.ch -= dt; if (!J.bouge) { J.travail = 'bati'; J.dir = dirCol(c.x - J.x, c.y - J.y); }
      if (b.ch <= 0) { const o = b.ouvrier && S.vil.find(v => v.id === b.ouvrier); if (o) o.chantier = null; finChantier(S, b, evts); }
      break;
    }
  });
  // répartition des villageois
  for (let j = 0; j < S.res.length; j++) {
    const L = S.vil.filter(v => v.j === j && !v.chantier && !v.ordre), R = S.rep[j];
    let i = 0;
    for (const res of ['bois', 'pierre', 'or']) for (let k = 0; k < R[res] && i < L.length; k++) { L[i].auto = false; L[i++].tache = res; }
    // les villageois sans consigne ne restent pas les bras croisés : ils vont où la réserve est la plus basse (bois ou pierre)
    const n = { bois: R.bois, pierre: R.pierre }, r = S.res[j];
    for (; i < L.length; i++) { const k = r.bois + n.bois * 25 <= r.pierre + n.pierre * 25 ? 'bois' : 'pierre'; n[k]++; L[i].auto = true; L[i].tache = L[i].tache === 'bois' || L[i].tache === 'pierre' ? (Math.abs((r.bois + n.bois * 25) - (r.pierre + n.pierre * 25)) < 60 ? L[i].tache : k) : k; }
    for (const v of S.vil) if (v.j === j && v.ordre && !v.chantier) v.tache = v.ordre.res || null;
  }
  const dodo = nuitRepos(S);
  for (const v of S.vil) {
    v.t += dt;
    // la nuit, en campagne, chacun rentre dormir à la maison (ou au donjon) et repart à l'aube
    if (dodo && v.j >= 0) {
      let m = null, md = 1e9;
      for (const b of S.bat) if (b.j === v.j && (b.type === 'maison' || b.type === 'donjon') && b.niv > 0 && b.ch == null) { const c = centreBat(b), d = Math.hypot(c.x - v.x, c.y - v.y); if (d < md) { md = d; m = b; } }
      if (m) { const c = centreBat(m); v.etat = marche(v, { x: c.x + ((v.id % 3) - 1) * 40, y: c.y + (m.type === 'donjon' ? 190 : 85) }, 45, dt, grille, carte, S) ? 'dort' : 'marche'; v.cible = null; continue; }
    }
    if (v.chantier) {
      const b = S.bat.find(x => x.id === v.chantier);
      if (!b || b.ch == null) { v.chantier = null; if (v.ordre && v.ordre.bat) v.ordre = null; continue; }
      const c = centreBat(b);
      if (marche(v, { x: c.x, y: c.y + 70 }, 95, dt, grille, carte, S)) {
        v.etat = 'travail'; b.ch -= dt;
        if (b.ch <= 0) { v.chantier = null; finChantier(S, b, evts); }
      } else v.etat = 'marche';
      continue;
    }
    const T = v.tache;
    // rapporter ce qu'il porte
    if (v.charge > 0 && (v.charge >= chargeMax(S, v) || v.porte !== T)) {
      const d = depotLePlusProche(S, v, v.porte);
      if (!d) { v.charge = 0; continue; }
      const c = centreBat(d);
      if (marche(v, c, d.type === 'donjon' ? 150 : 150, dt, grille, carte, S)) { S.res[v.j][v.porte] += v.charge + bonusDepot(S, d, v.porte, v.charge); v.charge = 0; v.porte = null; }
      v.etat = 'marche';
      continue;
    }
    if (!T && v.ordre && v.ordre.garde) { v.etat = marche(v, v.ordre, 30, dt, grille, carte, S) ? 'repos' : 'marche'; continue; }
    if (!T) {
      const dj = donjonDe(S, v.j), c = centreBat(dj);
      v.etat = marche(v, { x: c.x + ((v.id % 5) - 2) * 60, y: c.y + 200 }, 30, dt, grille, carte, S) ? 'repos' : 'marche';
      continue;
    }
    if (!v.cible || v.cible.res !== T || S.noeuds[v.cible.k][v.cible.i] <= 0) { const c = cherche(S, carte, v, T); v.cible = c && { ...c, res: T }; v.t = 0; }
    if (!v.cible) { v.etat = 'repos'; continue; }
    const p = noeudPos(carte, v.cible.k, v.cible.i);
    if (marche(v, p, v.cible.k === 'a' ? 60 : 78, dt, grille, carte, S)) {
      v.etat = 'travail'; v.dir = dirCol(p.x - v.x, p.y - v.y);
      if (v.t >= RECOLTE[T]) {
        v.t = 0; S.noeuds[v.cible.k][v.cible.i]--; v.charge++; v.porte = T;
        (S.change || (S.change = [])).push([v.cible.k, v.cible.i, S.noeuds[v.cible.k][v.cible.i]]);
      }
    } else { v.etat = 'marche'; v.t = 0; }
  }
}

// la zone où le héros bâtit (dessinée autour des chantiers)
export function zoneChantier(b) { return b.type === 'donjon' ? 380 : BAT[b.type].forme.length > 1 ? 330 : 290; }
function finChantier(S, b, evts) {
  b.ch = null; b.chT = null; b.ouvrier = null; b.amel = false;
  if (b.releve) { b.pv = BAT[b.type].pv[b.niv - 1]; evts.push({ t: 'fini', j: b.j, type: b.type, niv: b.niv, releve: true }); return; } // la ruine relevée (campagne) garde son niveau
  b.niv++; b.pv = BAT[b.type].pv[b.niv - 1];
  if (b.type === 'tour' && b.niv >= 2) b.arch = Math.max(b.arch || 0, 1);
  evts.push({ t: 'fini', j: b.j, type: b.type, niv: b.niv });
}

// le héros récolte aussi : immobile près d'un arbre, d'un rocher ou d'un filon, il coupe tout seul
// (un peu plus vite qu'un villageois). Comme en solo, la récolte s'empile dans ses bras
// et il la dépose en passant à son donjon (ou à l'atelier / la carrière qui accepte la ressource).
const PORTEE = { a: 80, r: 98, f: 104 }, TYPE = { a: 'bois', r: 'pierre', f: 'or' };
export function capHeros(S, j) { const d = donjonDe(S, j); return 20 + 5 * ((d ? d.niv : 1) - 1); }
export function chargeHeros(J) { const c = J.charge || {}; return (c.bois || 0) + (c.pierre || 0) + (c.or || 0); }
// la scierie débite les grumes : un bonus sur le bois qu'on y dépose (gardé en fraction d'un dépôt à l'autre)
function bonusDepot(S, d, res, n) {
  if (!d || d.type !== 'scierie' || res !== 'bois' || d.niv < 1) return 0;
  d.reste = (d.reste || 0) + n * BAT.scierie.niveaux[d.niv - 1].bonus; const k = Math.floor(d.reste); d.reste -= k; return k;
}
function recolteHeros(S, carte, dt, evts) {
  S.joueurs.forEach((J, j) => {
    if (J.absent) return;
    if (carte.coffres) { if (!S.coffres) S.coffres = carte.coffres.map(() => 0); carte.coffres.forEach((c, i) => { if (!S.coffres[i] && Math.hypot(c.x - J.x, (c.y - J.y) * 1.3) < 80) { S.coffres[i] = j + 1; S.res[j].or += c.or; evts.push({ t: 'coffre', j, i, n: c.or }); } }); }
    const C = J.charge || (J.charge = { bois: 0, pierre: 0, or: 0 });
    // dépôt : au donjon, ou au dépôt qui accepte ce qu'il porte
    if (chargeHeros(J) > 0) {
      const k = C.bois ? 'bois' : C.pierre ? 'pierre' : 'or';
      let ici = false, ou = null;
      const h = mondeVersHex(J.x, J.y);
      for (const b of S.bat) {
        if (b.j !== j || b.niv < 1) continue;
        if (b.type !== 'donjon' && !(BAT[b.type].depot || []).includes(k)) continue;
        const L = cases(b.type, b.q, b.r, b.rot || 0);
        // dès qu'on touche la zone colorée du bâtiment (ses hexagones et leurs voisins), on vide ses bras
        if (L.some(([q, r]) => (Math.abs(h.q - q) + Math.abs(h.r - r) + Math.abs(h.q - q + h.r - r)) / 2 <= 1)) { ici = true; ou = b; break; }
      }
      if (ici) {
        J.depT = (J.depT || 0) - dt;
        if (J.depT <= 0) {
          J.depT = .025; C[k]--; const n = 1 + bonusDepot(S, ou, k, 1); S.res[j][k] += n; J.dep = J.dep || { bois: 0, pierre: 0, or: 0 }; J.dep[k] += n;
          if (!chargeHeros(J)) { evts.push({ t: 'depot', j, ...J.dep, x: Math.round(J.x), y: Math.round(J.y) }); J.dep = null; }
        }
      }
    }
    if (J.bouge) { J.travail = null; J.recT = 0; return; }
    const cap = capHeros(S, j);
    if (chargeHeros(J) >= cap) { if (J.travail) evts.push({ t: 'plein', j }); J.travail = null; return; }
    let best = null, bd = 1e9;
    for (const k of ['a', 'r', 'f']) {
      const L = k === 'a' ? carte.arbres : k === 'r' ? carte.rochers : carte.filons, st = S.noeuds[k];
      for (let i = 0; i < L.length; i++) {
        if (st[i] <= 0) continue;
        const d = Math.hypot(L[i].x - J.x, (L[i].y - J.y) * 1.4);
        if (d < PORTEE[k] && d < bd) { bd = d; best = { k, i, o: L[i] }; }
      }
    }
    if (!best) { J.travail = null; J.recT = 0; return; }
    const T = TYPE[best.k];
    if (J.travail !== T) { J.travail = T; J.recT = 0; }
    J.dir = dirCol(best.o.x - J.x, best.o.y - J.y);
    J.recT = (J.recT || 0) + dt;
    if (J.recT >= RECOLTE[T] * .75) {
      J.recT = 0; S.noeuds[best.k][best.i]--; C[T]++;
      (S.change || (S.change = [])).push([best.k, best.i, S.noeuds[best.k][best.i]]);
    }
  });
}

// vue compacte des villageois pour le réseau
const ETATS = { repos: 0, marche: 1, travail: 2, dort: 3 }, PORTE = { bois: 1, pierre: 2, or: 3 };
export function vilCompact(S) { return S.vil.map(v => [v.id, v.j, Math.round(v.x), Math.round(v.y), v.dir | 0, ETATS[v.etat] || 0, v.charge ? PORTE[v.porte] : 0, v.ordre ? 1 : 0, v.skin == null ? -1 : v.skin]); }
// l'apparence d'un errant (et du villageois qu'il devient) : la même partout
export const skinErrant = i => (i * 5 + 3) % 12;
export function ecoCompact(S) {
  return { res: S.res, rep: S.rep, form: S.form.map(f => f.map(x => Math.round(x * 10) / 10)), bat: S.bat.map(b => ({ id: b.id, type: b.type, j: b.j, q: b.q, r: b.r, rot: b.rot || 0, ...(b.o != null ? { o: b.o } : {}), niv: b.niv, pv: b.pv, ch: b.ch == null ? null : Math.round(b.ch * 10) / 10, chT: b.chT || null, arch: b.arch || 0, ...(b.max ? { max: b.max } : {}), ...(b.cache ? { cache: 1 } : {}) })),
    coffres: S.coffres || [], camps: S.camps || [], formU: (S.formU || []).map(F => F.map(f => [f.type, Math.round(f.t * 10) / 10])),
    murs: (S.murs || []).map(w => [w.id, w.j, w.a.x, w.a.y, w.b.x, w.b.y, w.porte ? 1 : 0, w.niv, Math.round(w.pv), w.ch == null ? -1 : Math.round(w.ch * 10) / 10, w.pierre ? 1 : 0]) };
}
export function mursDepuis(L) { return (L || []).map(([id, j, ax, ay, bx, by, porte, niv, pv, ch, pierre]) => ({ id, j, a: { x: ax, y: ay }, b: { x: bx, y: by }, porte: !!porte, niv, pv, ch: ch < 0 ? null : ch, pierre: !!pierre })); }
// grille de collisions : décor + bâtiments
export function grilleAvecBat(S, carte) {
  const g = grilleCollisions(carte);
  // ponts effondrés (campagne) : on ne passe pas tant qu'ils ne sont pas réparés
  if (carte.riviere && S.pontsCasses) S.pontsCasses.forEach((k, i) => { if (!k) return; const p = carte.riviere.ponts[i]; for (let dx = -110; dx <= 110; dx += 44) ajouteObstacle(g, p.x + dx, p.y, carte.riviere.larg / 2 - 18); });
  for (const b of S.bat) {
    if (b.type === 'donjon') continue;
    const L = cases(b.type, b.q, b.r, b.rot || 0).map(([q, r]) => hexVersMonde(q, r));
    for (const c of L) ajouteObstacle(g, c.x, c.y, BAT[b.type].petit ? 18 : 60);
    // entre deux hexagones d'un même bâtiment, pas de creux où se coincer
    for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) ajouteObstacle(g, (L[i].x + L[k].x) / 2, (L[i].y + L[k].y) / 2, 60);
  }
  return g;
}
export { HEROS };
