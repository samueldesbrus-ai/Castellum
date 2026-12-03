// Ex Ruinis — duel, étape 2 : grille d'hexagones, bâtiments, villageois, impôt, jour et nuit.
// Partagé par le serveur (qui fait foi) et le navigateur (aperçus, coûts, couleurs vert/rouge).
import { HEROS, dirCol, collisions, grilleCollisions, ajouteObstacle } from './monde.js';

// ---------------------------------------------------------------- hexagones (pointe à droite, aplatis par la perspective)
export const HEX_R = 125, HEX_SY = 0.62;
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
    nom: 'Donjon', forme: [[0, 0], ...DIRS], fixe: true, pv: [600, 900, 1400], vue: 1250,
    img: ['bat/donjon-1', 'bat/donjon-2', 'bat/donjon-3'], w: [300, 320, 400],
    niveaux: [{ loge: 3, charge: 5 }, { cout: { bois: 120, pierre: 80, or: 25 }, t: 45, loge: 5, charge: 6 }, { cout: { bois: 220, pierre: 180, or: 70 }, t: 70, loge: 7, charge: 7 }],
    texte: 'Cœur du royaume. Son niveau fixe le niveau maximum des autres bâtiments.',
  },
  maison: {
    nom: 'Maison', forme: [[0, 0]], pv: [120, 180, 260], vue: 450, img: ['bat/maison-1', 'bat/maison-2', 'bat/maison-3'], w: [250, 250, 250], socle: true,
    niveaux: [{ cout: { bois: 30 }, t: 12, impot: 6, loge: 2 }, { cout: { bois: 40, pierre: 20 }, t: 20, impot: 10, loge: 3 }, { cout: { bois: 60, pierre: 40, or: 20 }, t: 30, impot: 15, loge: 4 }],
    texte: 'Paie l\'impôt à chaque aube et loge des villageois.',
  },
  atelier: {
    nom: 'Atelier de bûcheron', forme: [[0, 0], [1, 0]], depot: ['bois'], pv: [150, 220, 300], vue: 500, img: ['bat/atelier-1', 'bat/atelier-2', 'bat/atelier-3'], w: [300, 300, 300], socle: true,
    niveaux: [{ cout: { bois: 25 }, t: 10, charge: 6 }, { cout: { bois: 40, pierre: 15 }, t: 18, charge: 8 }, { cout: { bois: 70, pierre: 35 }, t: 28, charge: 10 }],
    texte: 'Dépôt de bois : à poser près d\'une forêt. Les villageois y portent plus à chaque niveau.',
  },
  carriere: {
    nom: 'Carrière', forme: [[0, 0], [1, 0]], depot: ['pierre', 'or'], pv: [150, 220, 300], vue: 500, img: ['bat/carriere-1', 'bat/carriere-2', 'bat/carriere-3'], w: [300, 300, 300], socle: true,
    niveaux: [{ cout: { bois: 35 }, t: 12, charge: 6 }, { cout: { bois: 50, pierre: 15 }, t: 20, charge: 8 }, { cout: { bois: 80, pierre: 40 }, t: 30, charge: 10 }],
    texte: 'Dépôt de pierre et d\'or : à poser près des rochers ou d\'un filon.',
  },
  tour: {
    nom: 'Tour', forme: [[0, 0]], pv: [160, 260, 420], vue: [1150, 1300, 1450], img: ['bat/tour-1', 'bat/tour-2', 'bat/tour-3'], w: [110, 160, 150],
    noms: ['Tour de guet', 'Tour d\'archers', 'Tour de pierre'],
    niveaux: [{ cout: { bois: 30 }, t: 12 }, { cout: { bois: 40, pierre: 20 }, t: 18, archers: 1 }, { cout: { bois: 30, pierre: 60, or: 10 }, t: 26, archers: 1 }],
    texte: 'Voit loin dans le brouillard. Au niveau 2, un archer s\'y poste et tire (un second en renfort).',
  },
  caserne: {
    nom: 'Caserne', forme: [[0, 0]], pv: [260, 380, 520], vue: 550, img: ['caserne', 'caserne', 'caserne'], w: [230, 245, 260],
    niveaux: [{ cout: { bois: 60, pierre: 20 }, t: 15 }, { cout: { bois: 60, pierre: 40, or: 20 }, t: 22 }, { cout: { bois: 80, pierre: 80, or: 40 }, t: 30 }],
    texte: 'Forme les soldats : des lanciers, puis des archers au niveau 2. Ton armée suit ton héros, ou marche vers ton drapeau.',
  },
};
export const CONSTRUCTIBLES = ['maison', 'atelier', 'carriere', 'tour', 'caserne'];
export const vueBat = b => { const v = BAT[b.type].vue; return Array.isArray(v) ? v[Math.max(0, b.niv - 1)] : v; };
export const nomBat = b => (BAT[b.type].noms && b.niv ? BAT[b.type].noms[b.niv - 1] : BAT[b.type].nom);
export const RENFORT = { or: 8 };

export const JOUR = 150, NUIT = 60, CYCLE = JOUR + NUIT;
export const VIL_COUT = { or: 10 }, VIL_T = 12, VIL_VITESSE = 140;
export const RECOLTE = { bois: 1.4, pierre: 2.0, or: 2.6 }; // secondes par unité
export const STOCK = { bois: 8, pierre: 15, or: 60 };      // par arbre / rocher / filon

export function coutPour(type, niv, heros) {
  const n = BAT[type].niveaux[niv]; if (!n || !n.cout) return null;
  const k = heros === 'prince' ? 0.85 : 1, c = {};
  for (const r in n.cout) c[r] = Math.ceil(n.cout[r] * k);
  return c;
}
export function peutPayer(res, c) { return !!c && Object.entries(c).every(([k, v]) => (res[k] || 0) >= v); }
export function payer(res, c) { for (const k in c) res[k] -= c[k]; }

export function cases(type, q, r, rot = 0) { return BAT[type].forme.map(d => { const [a, b] = tourne(d, rot); return [q + a, r + b]; }); }
export function centreBat(b) {
  const L = cases(b.type, b.q, b.r, b.rot || 0).map(([q, r]) => hexVersMonde(q, r));
  return { x: L.reduce((s, p) => s + p.x, 0) / L.length, y: L.reduce((s, p) => s + p.y, 0) / L.length };
}

// ---------------------------------------------------------------- remparts sur les côtés d'hexagones
// Le côté c d'un hexagone relie ses coins c et c+1 et touche le voisin DIRS[c].
// Un même côté a deux noms : on garde celui où c vaut 0, 1 ou 2.
export const MUR = { cout: { bois: 4 }, porte: { bois: 10 }, pv: 90, pvPorte: 140, t: 1.6, tPorte: 3.5, max: 60 };
export function coteCanon(q, r, c) { c = ((c % 6) + 6) % 6; if (c < 3) return [q, r, c]; const [dq, dr] = DIRS[c]; return [q + dq, r + dr, c - 3]; }
export const cleCote = (q, r, c) => q + ',' + r + ',' + c;
export function bouts(q, r, c) { const k = coinsHex(q, r); return [k[c], k[(c + 1) % 6]]; }
export function indexMurs(S) { S.murMap = new Map(); for (const w of S.murs || []) S.murMap.set(cleCote(w.q, w.r, w.c), w); }
function poserBouts(w) { const [a, b] = bouts(w.q, w.r, w.c); w.a = a; w.b = b; return w; }
// le côté bloque-t-il cette équipe ? (portes de son camp ouvertes, chantiers pas encore debout)
export const bloque = (w, j) => w.niv >= 1 && !(w.porte && w.j === j);
function inter(ax, ay, bx, by, cx, cy, dx, dy) {
  const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (Math.abs(d) < 1e-9) return false;
  const u = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, v = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1;
}
export function coupeMur(S, x0, y0, x1, y1, j) {
  for (const w of S.murs || []) if (bloque(w, j) && inter(x0, y0, x1, y1, w.a.x, w.a.y, w.b.x, w.b.y)) return w;
  return null;
}
// pousser une unité hors des murs (rayon r, en tenant compte de la perspective)
export function repousseMurs(S, u, j, r = 24) {
  for (const w of S.murs || []) {
    if (!bloque(w, j)) continue;
    const ax = w.a.x, ay = w.a.y, vx = w.b.x - ax, vy = w.b.y - ay, L = vx * vx + vy * vy;
    let t = ((u.x - ax) * vx + (u.y - ay) * vy) / L; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + vx * t, py = ay + vy * t, dx = u.x - px, dy = (u.y - py) * 1.5, d = Math.hypot(dx, dy);
    if (d < r && d > 0.001) { u.x = px + dx / d * r; u.y = py + dy / d * r / 1.5; }
  }
}
// un côté peut-il recevoir une palissade ?
export function coteLibre(S, carte, j, q, r, c) {
  [q, r, c] = coteCanon(q, r, c);
  if (S.murMap && S.murMap.has(cleCote(q, r, c))) return false;
  const [a, b] = bouts(q, r, c), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  if (m.x < 120 || m.y < 120 || m.x > carte.w - 120 || m.y > carte.h - 120) return false;
  const pres = (o, R) => Math.hypot(o.x - m.x, (o.y - m.y) / HEX_SY) < R;
  for (let i = 0; i < carte.arbres.length; i++) if (S.noeuds.a[i] > 0 && pres(carte.arbres[i], 60)) return false;
  for (let i = 0; i < carte.rochers.length; i++) if (S.noeuds.r[i] > 0 && pres(carte.rochers[i], 80)) return false;
  for (const f of carte.filons) if (pres(f, 90)) return false;
  const [dq, dr] = DIRS[c], q2 = q + dq, r2 = r + dr;
  // pas à l'intérieur d'un bâtiment (les deux hexagones dans le même)
  for (const bt of S.bat) { const L = cases(bt.type, bt.q, bt.r, bt.rot || 0); const in1 = L.some(([x, y]) => x === q && y === r), in2 = L.some(([x, y]) => x === q2 && y === r2); if (in1 && in2) return false; }
  return dansTerritoire(S, j, q, r) || dansTerritoire(S, j, q2, r2);
}
// portes automatiques sur un tracé de n côtés : une au milieu d'un petit tracé, puis environ une tous les 6 côtés
export function portesAuto(n) {
  const L = [];
  if (n < 3) return L;
  if (n <= 8) { L.push(Math.floor((n - 1) / 2)); return L; }
  for (let i = 2; i < n - 1; i += 6) L.push(i);
  return L;
}
export function coutMurs(cotes, portes, heros) {
  const k = heros === 'prince' ? 0.85 : 1, nP = portes.length, nM = cotes.length - nP;
  return { bois: Math.ceil((nM * MUR.cout.bois + nP * MUR.porte.bois) * k) };
}
// calcul de chemin sur la grille d'hexagones : on ne franchit que les côtés ouverts pour son camp
function bfs(S, de, vers, j) {
  const h0 = mondeVersHex(de.x, de.y), h1 = mondeVersHex(vers.x, vers.y), k1 = h1.q + ',' + h1.r;
  const prev = new Map([[h0.q + ',' + h0.r, null]]), file = [[h0.q, h0.r]];
  let n = 0, trouve = false;
  while (file.length && n++ < 4000) {
    const [q, r] = file.shift();
    if (q + ',' + r === k1) { trouve = true; break; }
    for (let c = 0; c < 6; c++) {
      const q2 = q + DIRS[c][0], r2 = r + DIRS[c][1], k = q2 + ',' + r2; if (prev.has(k)) continue;
      const w = S.murMap.get(cleCote(...coteCanon(q, r, c))); if (w && bloque(w, j)) continue;
      prev.set(k, q + ',' + r); file.push([q2, r2]);
    }
  }
  if (!trouve) return null;
  const pts = []; let k = k1;
  while (k) { const [q, r] = k.split(',').map(Number); pts.unshift(hexVersMonde(q, r)); k = prev.get(k); }
  pts.shift(); pts[pts.length - 1] = { x: vers.x, y: vers.y };
  return pts;
}
// Une enceinte doit toujours avoir une porte : si le donjon ou un bâtiment du camp se retrouve enfermé
// (tracés faits en petits morceaux, sans porte automatique), on ouvre une porte dans le mur le plus
// proche d'une forêt, pour que les villageois puissent sortir récolter.
function enferme(S, h0, j) {
  // zone close par les murs du camp (portes comprises) autour de l'hexagone h0 ; null si elle s'ouvre sur la carte
  const vus = new Set([h0.q + ',' + h0.r]), file = [[h0.q, h0.r]], zone = [];
  while (file.length) {
    const [q, r] = file.shift(); zone.push([q, r]);
    if (zone.length > 900) return null;
    for (let c = 0; c < 6; c++) {
      const q2 = q + DIRS[c][0], r2 = r + DIRS[c][1], k = q2 + ',' + r2; if (vus.has(k)) continue;
      const w = S.murMap.get(cleCote(...coteCanon(q, r, c))); if (w && w.j === j) continue;
      vus.add(k); file.push([q2, r2]);
    }
  }
  return zone;
}
export function assurePortes(S, carte, j) {
  if (!S.murMap) indexMurs(S);
  const m = w => ({ x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 });
  const faites = new Set();
  for (const b of S.bat.filter(b => b.j === j)) {
    const c0 = centreBat(b), zone = enferme(S, mondeVersHex(c0.x, c0.y), j); if (!zone) continue;
    const cle = zone.map(([q, r]) => q + ',' + r).sort()[0]; if (faites.has(cle)) continue; faites.add(cle);
    const dedans = new Set(zone.map(([q, r]) => q + ',' + r));
    const bord = (S.murs || []).filter(w => w.j === j && (dedans.has(w.q + ',' + w.r) !== dedans.has((w.q + DIRS[w.c][0]) + ',' + (w.r + DIRS[w.c][1]))));
    // au moins une porte, puis une pour 9 côtés d'enceinte, bien réparties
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
export function cheminVers(S, u, p, j) {
  if (!S.murs || !S.murs.length || !coupeMur(S, u.x, u.y, p.x, p.y, j)) { u.chemin = null; return p; }
  if (!S.murMap) indexMurs(S);
  const cle = Math.round(p.x / 40) + ',' + Math.round(p.y / 40), t = S.t || 0;
  if (!u.chemin || u.chemin.k !== cle || t - u.chemin.t > 4 || t < u.chemin.t) u.chemin = { k: cle, t, pts: bfs(S, u, p, j), i: 0 };
  const C = u.chemin; if (!C.pts) return p;
  while (C.i < C.pts.length - 1 && Math.hypot(C.pts[C.i].x - u.x, C.pts[C.i].y - u.y) < 50) C.i++;
  while (C.i < C.pts.length - 1 && !coupeMur(S, u.x, u.y, C.pts[C.i + 1].x, C.pts[C.i + 1].y, j)) C.i++;
  return C.pts[C.i];
}

// ---------------------------------------------------------------- état initial de l'économie
export function initEco(S, carte) {
  S.res = [{ bois: 30, pierre: 0, or: 30 }, { bois: 30, pierre: 0, or: 30 }];
  S.coffres = (carte.coffres || []).map(() => 0);
  S.rep = [{ bois: 1, pierre: 1, or: 0 }, { bois: 1, pierre: 1, or: 0 }];
  S.form = [[], []];
  S.noeuds = { a: carte.arbres.map(() => STOCK.bois), r: carte.rochers.map(() => STOCK.pierre), f: carte.filons.map(() => STOCK.or) };
  S.bat = []; S.vil = []; S.murs = []; S.murMap = new Map(); S.nid = 1; S.cycle = 0;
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
export function impotDe(S, j, heros) {
  let n = 0;
  for (const b of S.bat) if (b.j === j && b.type === 'maison' && b.niv > 0) n += BAT.maison.niveaux[b.niv - 1].impot;
  return Math.round(n * (heros === 'duchesse' ? 1.2 : 1));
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
  for (const cp of carte.camps) if (proche({ x: cp.x + 150, y: cp.y + 110 })) return false;
  for (const b of S.bat) for (const [bq, br] of cases(b.type, b.q, b.r, b.rot || 0)) if (bq === q && br === r) return false;
  return true;
}
// on ne construit que sur son territoire : près de son donjon ou de ses bâtiments
export function dansTerritoire(S, j, q, r) {
  const c = hexVersMonde(q, r);
  for (const b of S.bat) {
    if (b.j !== j) continue;
    const p = centreBat(b), R = b.type === 'donjon' ? 1700 + 300 * (b.niv - 1) : 650;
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
    if (!placementOk(S, carte, j, type, q, r, rot).every(Boolean)) return 'Emplacement occupé ou hors de ton territoire';
    const c = coutPour(type, 0, heros); if (!peutPayer(res, c)) return 'Pas assez de ressources';
    payer(res, c);
    S.bat.push({ id: S.nid++, type, j, q, r, rot, niv: 0, pv: Math.round(BAT[type].pv[0] * .3), ch: BAT[type].niveaux[0].t, chT: BAT[type].niveaux[0].t });
    return null;
  }
  if (m.t === 'amel') {
    const b = S.bat.find(x => x.id === m.id && x.j === j); if (!b) return 'Bâtiment introuvable';
    if (b.ch != null) return 'Déjà en chantier';
    if (b.niv >= BAT[b.type].niveaux.length) return 'Niveau maximum atteint';
    const dj = donjonDe(S, j);
    if (b.type !== 'donjon' && b.niv >= dj.niv) return 'Améliore d\'abord ton donjon';
    const c = coutPour(b.type, b.niv, heros); if (!peutPayer(res, c)) return 'Pas assez de ressources';
    payer(res, c);
    b.ch = b.chT = BAT[b.type].niveaux[b.niv].t; b.amel = true;
    return null;
  }
  if (m.t === 'form') {
    if (population(S, j) + S.form[j].length >= capacite(S, j)) return 'Plus de place : construis une maison';
    if (S.form[j].length >= 3) return 'File de formation pleine';
    const c = { ...VIL_COUT }; if (!peutPayer(res, c)) return 'Pas assez d\'or';
    payer(res, c); S.form[j].push(VIL_T);
    return null;
  }
  if (m.t === 'mur') {
    if (!Array.isArray(m.cotes) || !m.cotes.length) return 'Trace une palissade';
    if (m.cotes.length > MUR.max) return 'Tracé trop long';
    if (!S.murs) S.murs = [];
    if (!S.murMap) indexMurs(S);
    const vus = new Set(), L = [];
    for (const x of m.cotes) {
      if (!Array.isArray(x)) return 'Tracé invalide';
      const [q, r, c] = coteCanon(x[0] | 0, x[1] | 0, x[2] | 0), k = cleCote(q, r, c);
      if (vus.has(k)) continue; vus.add(k);
      if (!coteLibre(S, carte, j, q, r, c)) return 'Un morceau du tracé est gêné (arbre, rocher, bâtiment) ou hors de ton territoire';
      L.push([q, r, c]);
    }
    const P = portesAuto(L.length), c = coutMurs(L, P, heros);
    if (!peutPayer(res, c)) return 'Pas assez de bois';
    payer(res, c);
    L.forEach(([q, r, cc], i) => {
      const porte = P.includes(i);
      S.murs.push(poserBouts({ id: S.nid++, j, q, r, c: cc, porte, niv: 0, pv: Math.round((porte ? MUR.pvPorte : MUR.pv) * .3), ch: porte ? MUR.tPorte : MUR.t }));
    });
    indexMurs(S);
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
  if (m.t === 'rep') {
    const n = population(S, j);
    let b = Math.max(0, m.bois | 0), p = Math.max(0, m.pierre | 0), o = Math.max(0, m.or | 0);
    while (b + p + o > n) { if (o) o--; else if (p) p--; else b--; }
    S.rep[j] = { bois: b, pierre: p, or: o };
    return null;
  }
  return null;
}

// ---------------------------------------------------------------- simulation
const proie = { bois: 'a', pierre: 'r', or: 'f' };
function noeudPos(carte, k, i) { return k === 'a' ? carte.arbres[i] : k === 'r' ? carte.rochers[i] : carte.filons[i]; }

function cherche(S, carte, v, res) {
  const k = proie[res], L = k === 'a' ? carte.arbres : k === 'r' ? carte.rochers : carte.filons, st = S.noeuds[k];
  let best = -1, bd = 1e9;
  for (let i = 0; i < L.length; i++) { if (st[i] <= 0 || (v.evite && v.evite.includes(k + i))) continue; const d = Math.hypot(L[i].x - v.x, L[i].y - v.y); if (d < bd) { bd = d; best = i; } }
  return best < 0 ? null : { k, i: best };
}

function marche(v, p, arret, dt, grille, carte, S) {
  const D0 = Math.hypot(p.x - v.x, p.y - v.y);
  if (D0 <= arret) { v.bouge = false; return true; }
  if (v.detT > 0) { v.detT -= dt; p = v.det; } else if (S) p = cheminVers(S, v, p, v.j);
  const dx = p.x - v.x, dy = p.y - v.y, d = Math.hypot(dx, dy) || 1;
  const x0 = v.x, y0 = v.y;
  const s = Math.min(d - arret + 1, VIL_VITESSE * dt);
  v.x += dx / d * s; v.y += dy / d * s; v.dir = dirCol(dx, dy); v.bouge = true;
  const ox = v.x, oy = v.y;
  collisions(v, grille, carte);
  if (S) repousseMurs(S, v, v.j, 20);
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
    } else { v.stk = 0; v.stkTot = Math.max(0, (v.stkTot || 0) - dt * .5); }
  }
  return false;
}

export function pasEco(S, carte, grille, dt, heros, evts) {
  recolteHeros(S, carte, dt, evts);
  // jour, nuit, impôt à l'aube
  const cyc = Math.floor(S.t / CYCLE);
  if (cyc > S.cycle) {
    S.cycle = cyc;
    for (let j = 0; j < S.res.length; j++) { const n = impotDe(S, j, heros[j]); if (n) { S.res[j].or += n; evts.push({ t: 'impot', j, n }); } }
  }
  // formation des villageois
  for (let j = 0; j < S.form.length; j++) {
    const f = S.form[j]; if (!f.length) continue;
    f[0] -= dt;
    if (f[0] <= 0) { f.shift(); const dj = donjonDe(S, j), c = centreBat(dj); ajouterVillageois(S, j, c.x + (Math.random() - .5) * 120, c.y + 170); evts.push({ t: 'vil', j }); }
  }
  // remparts : chaque camp monte ses côtés un par un, dans l'ordre du tracé
  for (let j = 0; j < S.res.length; j++) {
    const w = (S.murs || []).find(x => x.j === j && x.ch != null);
    if (w) { w.ch -= dt; if (w.ch <= 0) { w.ch = null; w.niv = 1; w.pv = w.porte ? MUR.pvPorte : MUR.pv; S.murVer = (S.murVer || 0) + 1; if (!(S.murs || []).some(x => x.j === j && x.ch != null)) evts.push({ t: 'murs', j }); } }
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
  // répartition des villageois
  for (let j = 0; j < S.res.length; j++) {
    const L = S.vil.filter(v => v.j === j && !v.chantier), R = S.rep[j];
    let i = 0;
    for (const res of ['bois', 'pierre', 'or']) for (let k = 0; k < R[res] && i < L.length; k++) L[i++].tache = res;
    for (; i < L.length; i++) L[i].tache = null;
  }
  for (const v of S.vil) {
    v.t += dt;
    if (v.chantier) {
      const b = S.bat.find(x => x.id === v.chantier);
      if (!b || b.ch == null) { v.chantier = null; continue; }
      const c = centreBat(b);
      if (marche(v, { x: c.x, y: c.y + 70 }, 95, dt, grille, carte, S)) {
        v.etat = 'travail'; b.ch -= dt;
        if (b.ch <= 0) {
          b.ch = null; b.chT = null; b.ouvrier = null; v.chantier = null; b.niv++; b.amel = false; b.pv = BAT[b.type].pv[b.niv - 1];
          if (b.type === 'tour' && b.niv >= 2) b.arch = Math.max(b.arch || 0, 1);
          evts.push({ t: 'fini', j: b.j, type: b.type, niv: b.niv });
        }
      } else v.etat = 'marche';
      continue;
    }
    const T = v.tache;
    // rapporter ce qu'il porte
    if (v.charge > 0 && (v.charge >= chargeMax(S, v) || v.porte !== T)) {
      const d = depotLePlusProche(S, v, v.porte);
      if (!d) { v.charge = 0; continue; }
      const c = centreBat(d);
      if (marche(v, c, d.type === 'donjon' ? 150 : 150, dt, grille, carte, S)) { S.res[v.j][v.porte] += v.charge; v.charge = 0; v.porte = null; }
      v.etat = 'marche';
      continue;
    }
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

// le héros récolte aussi : immobile près d'un arbre, d'un rocher ou d'un filon, il coupe tout seul
// (un peu plus vite qu'un villageois). Comme en solo, la récolte s'empile dans ses bras
// et il la dépose en passant à son donjon (ou à l'atelier / la carrière qui accepte la ressource).
const PORTEE = { a: 80, r: 98, f: 104 }, TYPE = { a: 'bois', r: 'pierre', f: 'or' };
export function capHeros(S, j) { const d = donjonDe(S, j); return 20 + 5 * ((d ? d.niv : 1) - 1); }
export function chargeHeros(J) { const c = J.charge || {}; return (c.bois || 0) + (c.pierre || 0) + (c.or || 0); }
function recolteHeros(S, carte, dt, evts) {
  S.joueurs.forEach((J, j) => {
    if (carte.coffres) { if (!S.coffres) S.coffres = carte.coffres.map(() => 0); carte.coffres.forEach((c, i) => { if (!S.coffres[i] && Math.hypot(c.x - J.x, (c.y - J.y) * 1.3) < 80) { S.coffres[i] = j + 1; S.res[j].or += c.or; evts.push({ t: 'coffre', j, i, n: c.or }); } }); }
    const C = J.charge || (J.charge = { bois: 0, pierre: 0, or: 0 });
    // dépôt : au donjon, ou au dépôt qui accepte ce qu'il porte
    if (chargeHeros(J) > 0) {
      const k = C.bois ? 'bois' : C.pierre ? 'pierre' : 'or';
      let ici = false;
      const h = mondeVersHex(J.x, J.y);
      for (const b of S.bat) {
        if (b.j !== j || b.niv < 1) continue;
        if (b.type !== 'donjon' && !(BAT[b.type].depot || []).includes(k)) continue;
        const L = cases(b.type, b.q, b.r, b.rot || 0);
        // dès qu'on touche la zone colorée du bâtiment (ses hexagones et leurs voisins), on vide ses bras
        if (L.some(([q, r]) => (Math.abs(h.q - q) + Math.abs(h.r - r) + Math.abs(h.q - q + h.r - r)) / 2 <= 1)) { ici = true; break; }
      }
      if (ici) {
        J.depT = (J.depT || 0) - dt;
        if (J.depT <= 0) {
          J.depT = .025; C[k]--; S.res[j][k]++; J.dep = J.dep || { bois: 0, pierre: 0, or: 0 }; J.dep[k]++;
          if (!chargeHeros(J)) { evts.push({ t: 'depot', j, ...J.dep }); J.dep = null; }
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
const ETATS = { repos: 0, marche: 1, travail: 2 }, PORTE = { bois: 1, pierre: 2, or: 3 };
export function vilCompact(S) { return S.vil.map(v => [v.id, v.j, Math.round(v.x), Math.round(v.y), v.dir | 0, ETATS[v.etat] || 0, v.charge ? PORTE[v.porte] : 0]); }
export function ecoCompact(S) {
  return { res: S.res, rep: S.rep, form: S.form.map(f => f.map(x => Math.round(x * 10) / 10)), bat: S.bat.map(b => ({ id: b.id, type: b.type, j: b.j, q: b.q, r: b.r, rot: b.rot || 0, niv: b.niv, pv: b.pv, ch: b.ch == null ? null : Math.round(b.ch * 10) / 10, chT: b.chT || null, arch: b.arch || 0 })),
    coffres: S.coffres || [],
    murs: (S.murs || []).map(w => [w.id, w.j, w.q, w.r, w.c, w.porte ? 1 : 0, w.niv, Math.round(w.pv), w.ch == null ? -1 : Math.round(w.ch * 10) / 10]) };
}
export function mursDepuis(L) { return (L || []).map(([id, j, q, r, c, porte, niv, pv, ch]) => poserBouts({ id, j, q, r, c, porte: !!porte, niv, pv, ch: ch < 0 ? null : ch })); }
// grille de collisions : décor + bâtiments
export function grilleAvecBat(S, carte) {
  const g = grilleCollisions(carte);
  for (const b of S.bat) { if (b.type === 'donjon') continue; for (const [q, r] of cases(b.type, b.q, b.r, b.rot || 0)) { const c = hexVersMonde(q, r); ajouteObstacle(g, c.x, c.y, 60); } }
  return g;
}
export { HEROS };
