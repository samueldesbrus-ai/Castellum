// Ex Ruinis — duel, étape 3 : soldats, armée qui suit le héros, drapeau, tours qui tirent,
// pillards (gardes des filons et raids de nuit), murs et bâtiments qu'on casse, donjon qui tombe.
// Partagé par le serveur (qui fait foi) et la salle hors ligne contre le bot.
import { dirCol, collisions } from './monde.js';
import { BAT, CYCLE, JOUR, centreBat, donjonDe, peutPayer, payer, cheminVers, coupeMur, repousseMurs, indexMurs, cases, hexVersMonde } from './regles.js';

export const UNITES = {
  lancier: { nom: 'Lancier', pv: 70, deg: 9, portee: 60, cd: 1.0, vit: 150, cout: { bois: 10, or: 12 }, t: 8 },
  archer: { nom: 'Archer', pv: 42, deg: 7, portee: 360, cd: 1.3, vit: 145, cout: { bois: 20, or: 10 }, t: 10, niv: 2 },
  pillard: { nom: 'Pillard', pv: 50, deg: 6, portee: 60, cd: 1.1, vit: 125 },
};
export const TYPES_U = ['lancier', 'archer', 'pillard'];
export const HEROS_C = { pv: 150, deg: 10, portee: 230, cd: .9, retour: 10 };
export const TOUR_C = { deg: 7, portee: 430, cd: 1.4 };
export function armeeMax(S, j) { const d = donjonDe(S, j); return 4 + 4 * (d ? d.niv : 1); }
export function armee(S, j) { return (S.unites || []).filter(u => u.j === j).length + (S.formU ? S.formU[j].length : 0); }
export function coutU(type, heros) { return { ...UNITES[type].cout }; }

function pvMax(type, heros) { const b = UNITES[type].pv; return type === 'lancier' && heros === 'chevalier' ? Math.round(b * 1.3) : b; }
function portee(type, heros) { const p = UNITES[type].portee; return type === 'archer' && heros === 'chasseresse' ? p * 1.25 : p; }
const d2 = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.25);

export function initCombat(S, carte, reglages) {
  S.unites = []; S.formU = S.res.map(() => []); S.fin = null;
  S.joueurs.forEach(J => { J.pv = J.pvMax = HEROS_C.pv; J.mort = 0; J.cd = 0; J.drapeau = null; });
  if (reglages && reglages.pillards) (carte.filons || []).forEach((f, i) => { for (let k = 0; k < 2; k++) S.unites.push(nouvelle(S, -1, 'pillard', f.x + (k ? 70 : -70), f.y + 60, { garde: { x: f.x, y: f.y + 60 } })); });
  S.raid = 0; S.reglagesPillards = !!(reglages && reglages.pillards);
}
function nouvelle(S, j, type, x, y, extra = {}) {
  const pv = j >= 0 ? pvMax(type, S.joueurs[j].heros) : UNITES[type].pv;
  return { id: S.nid++, j, type, x, y, pv, max: pv, dir: 0, cd: Math.random(), etat: 0, ...extra };
}

// ---------------------------------------------------------------- commandes
export function commandeCombat(S, carte, j, heros, m) {
  if (S.fin) return 'La partie est finie';
  if (m.t === 'recrue') {
    const type = m.type; if (type !== 'lancier' && type !== 'archer') return 'Soldat inconnu';
    const cas = S.bat.find(b => b.j === j && b.type === 'caserne' && b.niv >= 1);
    if (!cas) return 'Construis d\'abord une caserne';
    if (type === 'archer' && !S.bat.some(b => b.j === j && b.type === 'caserne' && b.niv >= 2)) return 'Les archers demandent une caserne niveau 2';
    if (armee(S, j) >= armeeMax(S, j)) return 'Armée au complet : améliore ton donjon';
    if (S.formU[j].length >= 4) return 'File de la caserne pleine';
    const c = coutU(type, heros); if (!peutPayer(S.res[j], c)) return 'Pas assez de ressources';
    payer(S.res[j], c); S.formU[j].push({ type, t: UNITES[type].t, cas: cas.id });
    return null;
  }
  if (m.t === 'drapeau') {
    const J = S.joueurs[j];
    if (m.rappel) { J.drapeau = null; return null; }
    const x = +m.x, y = +m.y; if (!isFinite(x) || !isFinite(y)) return 'Lieu invalide';
    J.drapeau = { x: Math.max(80, Math.min(carte.w - 80, x)), y: Math.max(80, Math.min(carte.h - 80, y)) };
    return null;
  }
  return null;
}

// ---------------------------------------------------------------- simulation
function ennemis(S, j) {
  const L = [];
  for (const u of S.unites) if (u.j !== j && u.pv > 0) L.push(u);
  S.joueurs.forEach((J, i) => { if (i !== j && !J.mort) L.push({ hero: i, x: J.x, y: J.y }); });
  return L;
}
function batiments(S, j) { return S.bat.filter(b => b.j !== j && b.j >= 0 && (b.niv > 0 || b.ch != null)); }
function plusProche(p, L, R) { let best = null, bd = R; for (const o of L) { const d = d2(p, o); if (d < bd) { bd = d; best = o; } } return best; }
function frappe(S, cible, deg, j, evts) {
  if (cible.hero != null) {
    const J = S.joueurs[cible.hero]; if (J.mort) return;
    J.pv -= deg; if (J.pv <= 0) { J.pv = 0; J.mort = HEROS_C.retour; J.charge = { bois: 0, pierre: 0, or: 0 }; J.drapeau = null; evts.push({ t: 'herosTombe', j: cible.hero }); }
    return;
  }
  if (cible.mur) { const w = cible.mur; w.pv -= deg; if (w.pv <= 0) { S.murs = S.murs.filter(x => x !== w); indexMurs(S); evts.push({ t: 'murTombe', j: w.j, x: Math.round((w.a.x + w.b.x) / 2), y: Math.round((w.a.y + w.b.y) / 2) }); } return; }
  if (cible.bat) {
    const b = cible.bat; b.pv -= deg;
    if (b.pv <= 0) {
      if (b.type === 'donjon') { b.pv = 0; S.fin = { gagnant: j, perdant: b.j }; evts.push({ t: 'fin', gagnant: j, perdant: b.j }); }
      else { S.bat = S.bat.filter(x => x !== b); S.batChange = true; evts.push({ t: 'batTombe', j: b.j, type: b.type }); }
    }
    return;
  }
  cible.pv -= deg;
  if (cible.pv <= 0 && cible.type === 'pillard' && j >= 0) { S.res[j].or += 5; evts.push({ t: 'butin', j, n: 5, x: Math.round(cible.x), y: Math.round(cible.y) }); }
}
function cibleBat(p, S, j, R) {
  let best = null, bd = R;
  for (const b of batiments(S, j)) { const c = centreBat(b); const d = d2(p, c) - (b.type === 'donjon' ? 140 : 60); if (d < bd) { bd = d; best = { bat: b, x: c.x, y: c.y }; } }
  return best;
}
function marcheU(S, u, p, arret, dt, grille, carte, vit) {
  const D0 = Math.hypot(p.x - u.x, p.y - u.y); if (D0 <= arret) { u.etat = 0; return true; }
  const q = cheminVers(S, u, p, u.j);
  const dx = q.x - u.x, dy = q.y - u.y, d = Math.hypot(dx, dy) || 1, s = Math.min(D0 - arret + 1, vit * dt);
  u.x += dx / d * s; u.y += dy / d * s; u.dir = dirCol(dx, dy); u.etat = 1;
  collisions(u, grille, carte); repousseMurs(S, u, u.j, 20);
  return false;
}

export function pasCombat(S, carte, grille, dt, heros, evts) {
  if (!S.unites) return;
  S.joueurs.forEach(J => { if (J.pv == null) { J.pv = J.pvMax = HEROS_C.pv; J.mort = 0; J.cd = 0; J.drapeau = null; } });
  while (S.formU.length < S.joueurs.length) S.formU.push([]);
  if (S.fin) return;
  // formation à la caserne
  S.formU.forEach((F, j) => {
    if (!F.length) return; F[0].t -= dt;
    if (F[0].t <= 0) {
      const f = F.shift(), cas = S.bat.find(b => b.id === f.cas) || S.bat.find(b => b.j === j && b.type === 'caserne'), c = cas ? centreBat(cas) : centreBat(donjonDe(S, j));
      S.unites.push(nouvelle(S, j, f.type, c.x + (Math.random() - .5) * 80, c.y + 120)); evts.push({ t: 'soldat', j, type: f.type });
    }
  });
  // raids de pillards certaines nuits
  const cyc = Math.floor(S.t / CYCLE), nuit = S.t % CYCLE >= JOUR;
  if (S.reglagesPillards && nuit && cyc >= 1 && cyc % 2 === 1 && S.raid < cyc) {
    S.raid = cyc;
    S.joueurs.forEach((J, j) => {
      const dj = centreBat(donjonDe(S, j)), n = 2 + cyc;
      const a = Math.atan2(carte.h / 2 - dj.y, carte.w / 2 - dj.x) + (Math.random() - .5) * 1.2;
      for (let k = 0; k < n; k++) S.unites.push(nouvelle(S, -1, 'pillard', Math.max(100, Math.min(carte.w - 100, dj.x + Math.cos(a) * 1500 + k * 30)), Math.max(100, Math.min(carte.h - 100, dj.y + Math.sin(a) * 1100)), { raid: j }));
      evts.push({ t: 'raid', j, n });
    });
  }
  // héros : retour au donjon, soin près du feu, attaque automatique
  S.joueurs.forEach((J, j) => {
    if (J.mort) {
      J.mort -= dt; J.ix = 0; J.iy = 0;
      const c = carte.camps[j]; J.x = c.x + (j ? -150 : 150); J.y = c.y + 220;
      if (J.mort <= 0) { J.mort = 0; J.pv = J.pvMax; evts.push({ t: 'herosRevient', j }); }
      return;
    }
    const c = carte.camps[j]; if (Math.hypot(J.x - c.x - 150, J.y - c.y - 110) < 260) J.pv = Math.min(J.pvMax, J.pv + 12 * dt);
    J.cd -= dt; if (J.cd > 0) return;
    const e = plusProche(J, ennemis(S, j), HEROS_C.portee);
    if (e) { J.cd = HEROS_C.cd; frappe(S, e, HEROS_C.deg, j, evts); evts.push({ t: 'tir', a: [Math.round(J.x), Math.round(J.y - 60)], b: [Math.round(e.x), Math.round(e.y - 50)] }); }
  });
  // tours d'archers
  for (const b of S.bat) {
    if (b.type !== 'tour' || b.niv < 2 || b.j < 0) continue;
    b.cdT = (b.cdT || 0) - dt; if (b.cdT > 0) continue;
    const c = centreBat(b), e = plusProche(c, ennemis(S, b.j), TOUR_C.portee + (b.niv - 2) * 60);
    if (e) { b.cdT = TOUR_C.cd; frappe(S, e, TOUR_C.deg * (b.arch || 1), b.j, evts); evts.push({ t: 'tir', a: [Math.round(c.x), Math.round(c.y - 170)], b: [Math.round(e.x), Math.round(e.y - 50)] }); }
  }
  // soldats et pillards
  for (const u of S.unites) {
    if (u.pv <= 0) continue;
    const U = UNITES[u.type], R = u.j >= 0 ? portee(u.type, heros[u.j]) : U.portee;
    u.cd -= dt;
    let ordre = null, aggro = 280;
    if (u.j >= 0) {
      const J = S.joueurs[u.j];
      if (J.drapeau) { ordre = J.drapeau; aggro = 330; }
      else if (!J.mort) { ordre = { x: J.x + ((u.id % 5) - 2) * 45, y: J.y + 70 + (u.id % 3) * 35 }; aggro = 260; }
      else { const c = centreBat(donjonDe(S, u.j)); ordre = { x: c.x + ((u.id % 5) - 2) * 50, y: c.y + 230 }; }
    } else if (u.raid != null) { const c = centreBat(donjonDe(S, u.raid)); ordre = c; aggro = 320; }
    else { ordre = u.garde; aggro = 260; }
    // une cible vivante près de moi (ou de mon point d'ordre)
    let e = plusProche(u, ennemis(S, u.j), Math.max(R, aggro));
    if (!e && u.j >= 0 && S.joueurs[u.j].drapeau) e = cibleBat(u, S, u.j, 420);
    if (!e && u.raid != null) e = cibleBat(u, S, u.j, 2000);
    if (e) {
      const dist = d2(u, e) - (e.bat ? (e.bat.type === 'donjon' ? 140 : 60) : 0);
      if (dist <= R) { u.etat = 2; u.dir = dirCol(e.x - u.x, e.y - u.y); if (u.cd <= 0) { u.cd = U.cd; frappe(S, e, U.deg, u.j, evts); if (u.type === 'archer') evts.push({ t: 'tir', a: [Math.round(u.x), Math.round(u.y - 50)], b: [Math.round(e.x), Math.round(e.y - 50)] }); } continue; }
      // un mur sur le chemin : on le casse
      const w = coupeMur(S, u.x, u.y, e.x, e.y, u.j);
      if (w && !cheminLibre(S, u, e)) { const m = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 }; if (Math.hypot(m.x - u.x, m.y - u.y) < R + 40) { u.etat = 2; if (u.cd <= 0) { u.cd = U.cd; frappe(S, { mur: w, x: m.x, y: m.y }, U.deg, u.j, evts); } continue; } marcheU(S, u, m, 30, dt, grille, carte, U.vit); continue; }
      marcheU(S, u, e, R * .85, dt, grille, carte, U.vit); continue;
    }
    if (ordre) marcheU(S, u, ordre, 40, dt, grille, carte, U.vit * (u.j >= 0 && !S.joueurs[u.j].drapeau ? 1.25 : 1));
    else u.etat = 0;
  }
  S.unites = S.unites.filter(u => u.pv > 0);
}
// y a-t-il un passage par une porte (chemin trouvé) ?
function cheminLibre(S, u, e) { const p = cheminVers(S, u, e, u.j); return !(p === e && coupeMur(S, u.x, u.y, e.x, e.y, u.j)); }

// vue compacte pour le réseau : [id, j, type, x, y, dir, pv %, état]
export function uniCompact(S) { return (S.unites || []).map(u => [u.id, u.j, TYPES_U.indexOf(u.type), Math.round(u.x), Math.round(u.y), u.dir | 0, Math.round(u.pv / u.max * 100), u.etat | 0]); }
