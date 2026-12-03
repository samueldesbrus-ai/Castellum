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
    img: ['donjon-bois', 'donjon-pierre', 'chateau'], w: [250, 270, 380],
    niveaux: [{ loge: 3, charge: 5 }, { cout: { bois: 120, pierre: 80, or: 40 }, t: 45, loge: 5, charge: 6 }, { cout: { bois: 220, pierre: 180, or: 100 }, t: 70, loge: 7, charge: 7 }],
    texte: 'Cœur du royaume. Son niveau fixe le niveau maximum des autres bâtiments.',
  },
  maison: {
    nom: 'Maison', forme: [[0, 0]], pv: [120, 180, 260], vue: 450, img: ['chaumiere-a', 'chaumiere-b', 'chaumiere-c'], w: [240, 210, 250],
    niveaux: [{ cout: { bois: 30 }, t: 12, impot: 4, loge: 2 }, { cout: { bois: 40, pierre: 20 }, t: 20, impot: 7, loge: 3 }, { cout: { bois: 60, pierre: 40, or: 20 }, t: 30, impot: 11, loge: 4 }],
    texte: 'Paie l\'impôt à chaque aube et loge des villageois.',
  },
  atelier: {
    nom: 'Atelier de bûcheron', forme: [[0, 0], [1, 0]], depot: ['bois'], pv: [150, 220, 300], vue: 500, img: ['cabane-bucheron', 'cabane-bucheron', 'cabane-bucheron'], w: [260, 280, 300],
    niveaux: [{ cout: { bois: 25 }, t: 10, charge: 6 }, { cout: { bois: 40, pierre: 15 }, t: 18, charge: 8 }, { cout: { bois: 70, pierre: 35 }, t: 28, charge: 10 }],
    texte: 'Dépôt de bois : à poser près d\'une forêt. Les villageois y portent plus à chaque niveau.',
  },
  carriere: {
    nom: 'Carrière', forme: [[0, 0], [1, 0]], depot: ['pierre', 'or'], pv: [150, 220, 300], vue: 500, img: ['carriere', 'carriere', 'carriere'], w: [280, 300, 320],
    niveaux: [{ cout: { bois: 35 }, t: 12, charge: 6 }, { cout: { bois: 50, pierre: 15 }, t: 20, charge: 8 }, { cout: { bois: 80, pierre: 40 }, t: 30, charge: 10 }],
    texte: 'Dépôt de pierre et d\'or : à poser près des rochers ou d\'un filon.',
  },
};
export const CONSTRUCTIBLES = ['maison', 'atelier', 'carriere'];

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

// ---------------------------------------------------------------- état initial de l'économie
export function initEco(S, carte) {
  S.res = [{ bois: 30, pierre: 0, or: 15 }, { bois: 30, pierre: 0, or: 15 }];
  S.rep = [{ bois: 1, pierre: 1, or: 0 }, { bois: 1, pierre: 1, or: 0 }];
  S.form = [[], []];
  S.noeuds = { a: carte.arbres.map(() => STOCK.bois), r: carte.rochers.map(() => STOCK.pierre), f: carte.filons.map(() => STOCK.or) };
  S.bat = []; S.vil = []; S.nid = 1; S.cycle = 0;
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
  for (let i = 0; i < L.length; i++) { if (st[i] <= 0) continue; const d = Math.hypot(L[i].x - v.x, L[i].y - v.y); if (d < bd) { bd = d; best = i; } }
  return best < 0 ? null : { k, i: best };
}

function marche(v, p, arret, dt, grille, carte) {
  const dx = p.x - v.x, dy = p.y - v.y, d = Math.hypot(dx, dy);
  if (d <= arret) { v.bouge = false; return true; }
  const s = Math.min(d - arret + 1, VIL_VITESSE * dt);
  v.x += dx / d * s; v.y += dy / d * s; v.dir = dirCol(dx, dy); v.bouge = true;
  const ox = v.x, oy = v.y;
  collisions(v, grille, carte);
  // coincé contre un obstacle : on glisse sur le côté
  if (Math.hypot(v.x - ox, v.y - oy) > s * .6) { v.x += -dy / d * s * .7; v.y += dx / d * s * .7; }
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
      if (marche(v, { x: c.x, y: c.y + 70 }, 95, dt, grille, carte)) {
        v.etat = 'travail'; b.ch -= dt;
        if (b.ch <= 0) {
          b.ch = null; b.chT = null; b.ouvrier = null; v.chantier = null; b.niv++; b.amel = false; b.pv = BAT[b.type].pv[b.niv - 1];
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
      if (marche(v, c, d.type === 'donjon' ? 150 : 150, dt, grille, carte)) { S.res[v.j][v.porte] += v.charge; v.charge = 0; v.porte = null; }
      v.etat = 'marche';
      continue;
    }
    if (!T) {
      const dj = donjonDe(S, v.j), c = centreBat(dj);
      v.etat = marche(v, { x: c.x + ((v.id % 5) - 2) * 60, y: c.y + 200 }, 30, dt, grille, carte) ? 'repos' : 'marche';
      continue;
    }
    if (!v.cible || v.cible.res !== T || S.noeuds[v.cible.k][v.cible.i] <= 0) { const c = cherche(S, carte, v, T); v.cible = c && { ...c, res: T }; v.t = 0; }
    if (!v.cible) { v.etat = 'repos'; continue; }
    const p = noeudPos(carte, v.cible.k, v.cible.i);
    if (marche(v, p, v.cible.k === 'a' ? 60 : 78, dt, grille, carte)) {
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
    const C = J.charge || (J.charge = { bois: 0, pierre: 0, or: 0 });
    // dépôt : au donjon, ou au dépôt qui accepte ce qu'il porte
    if (chargeHeros(J) > 0) {
      const k = C.bois ? 'bois' : C.pierre ? 'pierre' : 'or';
      let ici = false;
      for (const b of S.bat) {
        if (b.j !== j || b.niv < 1) continue;
        if (b.type !== 'donjon' && !(BAT[b.type].depot || []).includes(k)) continue;
        const c = centreBat(b), R = b.type === 'donjon' ? 230 : 170;
        if (Math.hypot(J.x - c.x, (J.y - c.y) * 1.3) < R) { ici = true; break; }
      }
      if (ici) {
        J.depT = (J.depT || 0) - dt;
        if (J.depT <= 0) {
          J.depT = .05; C[k]--; S.res[j][k]++; J.dep = J.dep || { bois: 0, pierre: 0, or: 0 }; J.dep[k]++;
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
  return { res: S.res, rep: S.rep, form: S.form.map(f => f.map(x => Math.round(x * 10) / 10)), bat: S.bat.map(b => ({ id: b.id, type: b.type, j: b.j, q: b.q, r: b.r, rot: b.rot || 0, niv: b.niv, pv: b.pv, ch: b.ch == null ? null : Math.round(b.ch * 10) / 10, chT: b.chT || null })) };
}
// grille de collisions : décor + bâtiments
export function grilleAvecBat(S, carte) {
  const g = grilleCollisions(carte);
  for (const b of S.bat) { if (b.type === 'donjon') continue; for (const [q, r] of cases(b.type, b.q, b.r, b.rot || 0)) { const c = hexVersMonde(q, r); ajouteObstacle(g, c.x, c.y, 60); } }
  return g;
}
export { HEROS };
