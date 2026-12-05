// Ex Ruinis — duel, étape 3 : soldats, armée qui suit le héros, drapeau, tours qui tirent,
// pillards (gardes des filons et raids de nuit), murs et bâtiments qu'on casse, donjon qui tombe.
// Partagé par le serveur (qui fait foi) et la salle hors ligne contre le bot.
import { dirCol, collisions } from './monde.js';
import { BAT, CYCLE, JOUR, centreBat, donjonDe, peutPayer, payer, cheminVers, coupeMur, repousseMurs, indexMurs, cases, hexVersMonde, cassable, tempo, SUBITE, COR } from './regles.js';

export const UNITES = {
  lancier: { nom: 'Lancier', pv: 70, deg: 9, portee: 60, cd: 1.0, vit: 150, cout: { bois: 6, or: 10 }, t: 7, texte: 'Solide au contact, redoutable contre les cavaliers.' },
  archer: { nom: 'Archer', pv: 42, deg: 7, portee: 360, cd: 1.3, vit: 145, cout: { bois: 10, or: 12 }, t: 8, niv: 2, texte: 'Tire de loin, fragile au contact.' },
  pillard: { nom: 'Pillard', pv: 50, deg: 6, portee: 60, cd: 1.1, vit: 125 },
  cavalier: { nom: 'Cavalier', pv: 120, deg: 12, portee: 64, cd: 1.1, vit: 235, cout: { bois: 10, or: 26 }, t: 11, niv: 3, texte: 'Rapide et puissant, il fond sur les archers.' },
  catapulte: { nom: 'Catapulte', pv: 90, deg: 60, portee: 560, cd: 4.2, vit: 95, cout: { bois: 60, pierre: 30, or: 20 }, t: 16, siege: true, texte: 'Lente et fragile, elle abat murs et bâtiments de loin.' },
  pillardArcher: { nom: 'Pillard archer', pv: 36, deg: 6, portee: 320, cd: 1.5, vit: 125 },
  chefPillard: { nom: 'Chef des pillards', pv: 240, deg: 14, portee: 70, cd: 1.2, vit: 115 },
  corvin: { nom: 'Baron Corvin', pv: 1400, deg: 24, portee: 80, cd: 1.1, vit: 125, boss: true },
  // les héros libérés de la campagne : ils ne comptent pas dans l'armée et se relèvent au donjon
  elia: { nom: 'Elia la chasseresse', pv: 170, deg: 13, portee: 440, cd: .8, vit: 165, heros: true },
  brun: { nom: 'Brun le forgeron', pv: 280, deg: 19, portee: 72, cd: 1.1, vit: 150, heros: true },
  aldric: { nom: 'Aldric, le vieux capitaine', pv: 240, deg: 15, portee: 72, cd: 1.0, vit: 155, heros: true },
  sergent: { nom: 'Sergent du baron', pv: 95, deg: 10, portee: 64, cd: 1.1, vit: 135 },
  capitaine: { nom: 'Capitaine du baron', pv: 260, deg: 16, portee: 70, cd: 1.1, vit: 135 },
  arbaletrier: { nom: 'Arbalétrier', pv: 48, deg: 9, portee: 380, cd: 1.6, vit: 135 },
  // la faune de la campagne : elle reste chez elle, charge qui s'approche, et rapporte de l'or
  sanglier: { nom: 'Sanglier', pv: 55, deg: 7, portee: 58, cd: 1.0, vit: 175, bete: true, or: 5 },
  ours: { nom: 'Ours', pv: 200, deg: 15, portee: 66, cd: 1.3, vit: 140, bete: true, or: 14 },
};
export const TYPES_U = ['lancier', 'archer', 'pillard', 'cavalier', 'catapulte', 'pillardArcher', 'chefPillard', 'corvin', 'elia', 'brun', 'aldric', 'sergent', 'capitaine', 'arbaletrier', 'sanglier', 'ours'];
export const RECRUES = ['lancier', 'archer', 'cavalier'];
// qui bat qui : les lanciers arrêtent les cavaliers, les cavaliers fondent sur les archers, les archers usent les lanciers
const RANG = { lancier: 0, sergent: 0, cavalier: 1, archer: 2, arbaletrier: 2, catapulte: 3 };
const BONUS = { lancier: { cavalier: 2 }, cavalier: { archer: 1.6, pillardArcher: 1.6, catapulte: 2 }, archer: { lancier: 1.25 } };
export const HEROS_C = { pv: 150, deg: 10, portee: 230, cd: .9, retour: 10 };
// le héros grandit avec son donjon : plus de vie, plus de force
export const herosStade = (S, j) => { const d = donjonDe(S, j); return d ? d.niv : 1; };
export const TOUR_C = { deg: 7, portee: 430, cd: 1.4 };
export function armeeMax(S, j) { const d = donjonDe(S, j); return 4 + 4 * (d ? d.niv : 1) + (j === 0 && S.bonusArmee || 0); }
// l'armée (soldats, en formation compris) ; les engins de siège ont leur propre limite
export function armee(S, j) { return (S.unites || []).filter(u => u.j === j && !UNITES[u.type].heros && !UNITES[u.type].siege).length + (S.formU && S.formU[j] ? S.formU[j].filter(f => f.lieu !== 'siege').length : 0); }
export const MAX_SIEGE = 3;
export function engins(S, j) { return (S.unites || []).filter(u => u.j === j && UNITES[u.type].siege).length + (S.formU && S.formU[j] ? S.formU[j].filter(f => f.lieu === 'siege').length : 0); }
// la garnison des tours : 2 places (tour de guet), 3 (tour d'archers), 4 (tour de pierre)
export const placesTour = b => (b.niv || 1) + 1;
export function garnison(S, b) { return (S.unites || []).filter(u => u.j === b.j && (u.tour === b.id || u.versTour === b.id)); }
function sortirTour(S, u) { const b = S.bat.find(x => x.id === u.tour); u.tour = null; if (b) { const c = centreBat(b); u.x = c.x + ((u.id % 3) - 1) * 50; u.y = c.y + 90; } }
export function coutU(type, heros) { return { ...UNITES[type].cout }; }

function pvMax(type, heros) { const b = UNITES[type].pv; return (type === 'lancier' || type === 'cavalier') && heros === 'chevalier' ? Math.round(b * 1.3) : b; }
function portee(type, heros) { const p = UNITES[type].portee; return type === 'archer' && heros === 'chasseresse' ? p * 1.25 : p; }
const d2 = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.25);

export function initCombat(S, carte, reglages) {
  S.unites = []; S.formU = S.res.map(() => []); S.fin = null;
  S.joueurs.forEach(J => { J.pv = J.pvMax = HEROS_C.pv; J.mort = 0; J.cd = 0; J.drapeau = null; });
  if (reglages && reglages.pillards) (carte.filons || []).forEach((f, i) => { ['pillard', 'pillardArcher'].forEach((t, k) => S.unites.push(nouvelle(S, -1, t, f.x + (k ? 80 : -80), f.y + 70, { garde: { x: f.x + (k ? 80 : -80), y: f.y + 70, f: i } }))); });
  S.camps = (carte.filons || []).map(() => (reglages && reglages.pillards ? 1 : 0));
  S.raid = 0; S.reglagesPillards = !!(reglages && reglages.pillards);
}
export function nouvelle(S, j, type, x, y, extra = {}) {
  const pv = Math.round((j >= 0 ? pvMax(type, S.joueurs[j].heros) : UNITES[type].pv) * (j === 0 && S.forge && !UNITES[type].heros ? 1.2 : 1));
  return { id: S.nid++, j, type, x, y, pv, max: pv, dir: 0, cd: Math.random(), etat: 0, ...extra };
}

// ---------------------------------------------------------------- commandes
export function commandeCombat(S, carte, j, heros, m) {
  if (S.fin) return 'La partie est finie';
  if (m.t === 'recrue') {
    const type = m.type, U = UNITES[type]; if (!U || !U.cout) return 'Soldat inconnu';
    const lieu = U.siege ? 'siege' : 'caserne';
    const cas = S.bat.filter(b => b.j === j && b.type === lieu && b.niv >= 1).sort((a, b) => b.niv - a.niv)[0];
    if (!cas) return lieu === 'siege' ? 'Construis d\'abord un atelier de siège' : 'Construis d\'abord une caserne';
    if (U.niv && cas.niv < U.niv) return U.nom + ' : caserne niveau ' + U.niv;
    if (U.siege ? engins(S, j) >= MAX_SIEGE : armee(S, j) >= armeeMax(S, j)) return U.siege ? 'Trois engins de siège au plus' : 'Armée au complet : améliore ton donjon';
    if (S.formU[j].filter(f => (f.lieu || 'caserne') === lieu).length >= 4) return 'File pleine';
    const c = coutU(type, heros); if (!peutPayer(S.res[j], c)) return 'Pas assez de ressources';
    payer(S.res[j], c); S.formU[j].push({ type, t: U.t, cas: cas.id, lieu });
    return null;
  }
  if (m.t === 'ordre') {
    const x = +m.x, y = +m.y; if (!isFinite(x) || !isFinite(y)) return 'Lieu invalide';
    const ids = (Array.isArray(m.ids) ? m.ids : [m.id]).slice(0, 40), J = S.joueurs[j]; let n = 0;
    // une de mes tours sous le doigt : les soldats y montent (places selon son niveau)
    const tour = S.bat.find(b => b.j === j && b.type === 'tour' && b.niv >= 1 && Math.hypot(centreBat(b).x - x, (centreBat(b).y - y) * 1.3) < 170);
    // touché mon héros : ils reviennent le suivre
    const versHeros = !J.mort && Math.hypot(J.x - x, J.y - 50 - y) < 120;
    let libres = tour ? placesTour(tour) - garnison(S, tour).length : 0;
    for (const id of ids) {
      const u = S.unites.find(o => o.id === id && o.j === j); if (!u) continue; n++;
      const U = UNITES[u.type];
      if (u.tour != null) sortirTour(S, u);
      u.versTour = null;
      if (tour && !U.siege && !U.heros && libres > 0) { libres--; u.versTour = tour.id; const c = centreBat(tour); u.ordre = { x: Math.round(c.x), y: Math.round(c.y + 70) }; continue; }
      if (versHeros) { u.ordre = null; continue; }
      u.ordre = { x: Math.round(x), y: Math.round(y) };
    }
    return n ? null : 'Recrue introuvable';
  }
  if (m.t === 'sortie') {
    const b = S.bat.find(x => x.id === m.id && x.j === j && x.type === 'tour'); if (!b) return 'Tour introuvable';
    for (const u of garnison(S, b)) { sortirTour(S, u); u.versTour = null; u.ordre = null; }
    return null;
  }
  if (m.t === 'drapeau') {
    const J = S.joueurs[j];
    for (const u of S.unites) if (u.j === j && u.tour == null && u.versTour == null) u.ordre = null;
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
  for (const u of S.unites) if (u.j !== j && u.pv > 0 && u.tour == null) L.push(u);
  S.joueurs.forEach((J, i) => { if (i !== j && !J.mort && !J.absent) L.push({ hero: i, x: J.x, y: J.y }); });
  return L;
}
function batiments(S, j) { return S.bat.filter(b => b.j !== j && b.j >= 0 && !BAT[b.type].decor && (b.niv > 0 || b.ch != null) && !(S.mode === 'campagne' && j === -1 && b.j === 1)); }
function plusProche(p, L, R) { let best = null, bd = R; for (const o of L) { const d = d2(p, o); if (d < bd) { bd = d; best = o; } } return best; }
function frappe(S, cible, deg, j, evts, type) {
  if (type && cible.type && BONUS[type] && BONUS[type][cible.type]) deg *= BONUS[type][cible.type];
  if (type === 'catapulte' && !cible.bat && !cible.mur) deg *= .35;
  if (cible.hero != null) {
    const J = S.joueurs[cible.hero]; if (J.mort) return;
    J.pv -= deg; if (J.pv <= 0) { J.pv = 0; J.mort = HEROS_C.retour; J.charge = { bois: 0, pierre: 0, or: 0 }; J.drapeau = null; evts.push({ t: 'herosTombe', j: cible.hero }); }
    return;
  }
  if (cible.mur) { const w = cible.mur; w.pv -= deg; if (w.pv <= 0) { S.murs = S.murs.filter(x => x !== w); indexMurs(S); evts.push({ t: 'murTombe', j: w.j, x: Math.round((w.a.x + w.b.x) / 2), y: Math.round((w.a.y + w.b.y) / 2) }); } return; }
  if (cible.bat) {
    const b = cible.bat;
    // les pillards pillent : ils volent des ressources au donjon mais ne peuvent pas le prendre
    // campagne : les hommes du baron et les Écorcheurs pillent eux aussi le donjon du prince sans pouvoir le prendre
    if ((j === -1 || (S.mode === 'campagne' && b.j === 0)) && b.type === 'donjon') {
      const r = S.res[b.j], k = ['or', 'bois', 'pierre'].sort((x, y) => r[y] - r[x])[0], n = Math.min(r[k], j === -1 ? 3 : 2);
      r[k] -= n; if (n) evts.push({ t: 'pille', j: b.j, k, n });
      b.pv = Math.max(BAT.donjon.pv[b.niv - 1] * .4, b.pv - deg); return;
    }
    b.pv -= j === -1 ? deg * .5 : deg;
    if (b.pv <= 0) {
      if (b.type === 'donjon') { b.pv = 0; S.fin = { gagnant: j, perdant: b.j }; evts.push({ t: 'fin', gagnant: j, perdant: b.j }); }
      else { S.bat = S.bat.filter(x => x !== b); S.batChange = true; const c = centreBat(b); evts.push({ t: 'batTombe', j: b.j, type: b.type, x: Math.round(c.x), y: Math.round(c.y) }); }
    }
    return;
  }
  cible.pv -= deg;
  // campagne : chaque soldat du baron abattu lâche un peu d'or (comme dans l'ancienne campagne)
  if (cible.pv <= 0 && S.mode === 'campagne' && cible.j === 1 && j === 0 && !cible.paye) { cible.paye = 1; const n = cible.type === 'capitaine' ? 8 : cible.type === 'corvin' ? 40 : 3; S.res[0].or += n; evts.push({ t: 'butin', j, n, x: Math.round(cible.x), y: Math.round(cible.y) }); }
  if (cible.pv <= 0 && cible.j === -1 && j >= 0) {
    const n = UNITES[cible.type].or || (cible.type === 'chefPillard' ? 20 : 5); S.res[j].or += n; evts.push({ t: 'butin', j, n, x: Math.round(cible.x), y: Math.round(cible.y) });
    // le dernier garde d'un camp tombé : le butin du camp revient au vainqueur
    const g = cible.garde; if (g && S.camps && S.camps[g.f] && !S.unites.some(u => u !== cible && u.pv > 0 && u.garde && u.garde.f === g.f)) { S.camps[g.f] = 0; S.res[j].or += 25; evts.push({ t: 'camp', j, f: g.f, n: 25 }); }
  }
}
function cibleBat(p, S, j, R) {
  let best = null, bd = R;
  for (const b of batiments(S, j)) { const c = centreBat(b); const d = d2(p, c) - (b.type === 'donjon' ? 140 : 60); if (d < bd) { bd = d; best = { bat: b, x: c.x, y: c.y }; } }
  return best;
}
function marcheU(S, u, p, arret, dt, grille, carte, vit) {
  const D0 = Math.hypot(p.x - u.x, p.y - u.y); if (D0 <= arret) { u.etat = 0; u.detT = 0; return true; }
  let q = cheminVers(S, u, p, u.j);
  // un détour franc sur le côté quand on bute contre une forêt ou un bâtiment (alterné à chaque blocage)
  if (u.detT > 0) { u.detT -= dt; q = u.det; }
  const dx = q.x - u.x, dy = q.y - u.y, d = Math.hypot(dx, dy) || 1, s = Math.max(0, Math.min(q === p ? D0 - arret + 1 : d + 1, vit * dt));
  const x0 = u.x, y0 = u.y;
  u.x += dx / d * s; u.y += dy / d * s; u.dir = dirCol(dx, dy); u.etat = 1;
  collisions(u, grille, carte, true); repousseMurs(S, u, u.j, 20);
  // bloqué contre un obstacle : on le note (au contact, il frappera quand même par-dessus)
  if (Math.hypot(u.x - x0, u.y - y0) < s * .25) {
    u.blk = (u.blk || 0) + dt; u.blk2 = (u.blk2 || 0) + dt;
    if (u.blk2 > .6) { u.blk2 = 0; u.cote = -(u.cote || 1); const tx = (p.x - u.x) / D0, ty = (p.y - u.y) / D0, L = 160 + Math.random() * 120; u.det = { x: u.x - ty * u.cote * L - tx * 40, y: u.y + tx * u.cote * L - ty * 40 }; u.detT = .9; }
  } else { u.blk = 0; u.blk2 = Math.max(0, (u.blk2 || 0) - dt); }
  return false;
}

export function pasCombat(S, carte, grille, dt, heros, evts) {
  if (!S.unites) return;
  S.joueurs.forEach(J => { if (J.pv == null) { J.pv = J.pvMax = HEROS_C.pv; J.mort = 0; J.cd = 0; J.drapeau = null; } });
  while (S.formU.length < S.joueurs.length) S.formU.push([]);
  if (S.fin) return;
  // formation à la caserne
  if (S.mode === 'duel' && S.t >= COR && !S.cor) { S.cor = true; evts.push({ t: 'cor' }); }
  if (S.mode === 'duel' && S.t >= SUBITE) {
    if (!S.subite) { S.subite = true; evts.push({ t: 'subite' }); }
    // mort subite : les donjons s'effritent, le plus abîmé tombe le premier
    const D = S.joueurs.map((J, j) => donjonDe(S, j));
    D.forEach(d => { d.pv -= BAT.donjon.pv[d.niv - 1] * .008 * dt; });
    const morts = D.filter(d => d.pv <= 0);
    if (morts.length) {
      let perdant = morts[0].j;
      if (morts.length > 1) { const gl = j => S.bat.filter(b => b.j === j).reduce((s, b) => s + b.niv, 0) + (S.unites || []).filter(u => u.j === j).length; const r = j => { const x = S.res[j]; return x.bois + x.pierre + x.or; }; perdant = gl(0) !== gl(1) ? (gl(0) < gl(1) ? 0 : 1) : r(0) !== r(1) ? (r(0) < r(1) ? 0 : 1) : (Math.random() < .5 ? 0 : 1); }
      D.forEach(d => { if (d.j !== perdant) d.pv = Math.max(1, d.pv); });
      const dp = D[perdant]; dp.pv = 0; S.fin = { gagnant: 1 - perdant, perdant, subite: true }; evts.push({ t: 'fin', gagnant: 1 - perdant, perdant, subite: true }); return;
    }
  }
  S.formU.forEach((F, j) => {
    if (!F.length) return;
    // une file par lieu (caserne, atelier de siège) : chacune avance de son côté
    for (const lieu of ['caserne', 'siege']) {
      const k = F.findIndex(f => (f.lieu || 'caserne') === lieu); if (k < 0) continue;
      F[k].t -= dt * tempo(S);
    }
    const k = F.findIndex(f => f.t <= 0);
    if (k >= 0) {
      const f = F.splice(k, 1)[0], cas = S.bat.find(b => b.id === f.cas) || S.bat.find(b => b.j === j && b.type === 'caserne'), c = cas ? centreBat(cas) : centreBat(donjonDe(S, j));
      S.unites.push(nouvelle(S, j, f.type, c.x + (Math.random() - .5) * 80, c.y + 120)); evts.push({ t: 'soldat', j, type: f.type });
    }
  });
  // raids de pillards certaines nuits
  const cyc = Math.floor(S.t / CYCLE), nuit = S.t % CYCLE >= JOUR;
  if (S.reglagesPillards && S.mode !== 'campagne' && nuit && cyc >= 2 && cyc % 2 === 0 && S.raid < cyc) {
    S.raid = cyc;
    S.joueurs.forEach((J, j) => {
      if (J.camp === false) return;
      const dj = centreBat(donjonDe(S, j)), n = Math.min(8, 1 + cyc / 2);
      const a = Math.atan2(carte.h / 2 - dj.y, carte.w / 2 - dj.x) + (Math.random() - .5) * 1.2;
      for (let k = 0; k < n; k++) { const t = k === 0 && cyc >= 6 ? 'chefPillard' : k % 3 === 2 ? 'pillardArcher' : 'pillard'; S.unites.push(nouvelle(S, -1, t, Math.max(100, Math.min(carte.w - 100, dj.x + Math.cos(a) * 1500 + k * 30)), Math.max(100, Math.min(carte.h - 100, dj.y + Math.sin(a) * 1100)), { raid: j })); }
      evts.push({ t: 'raid', j, n });
    });
  }
  // héros : retour au donjon, soin près du feu, attaque automatique
  S.joueurs.forEach((J, j) => {
    if (J.absent) return;
    if (J.mort) {
      J.mort -= dt; J.ix = 0; J.iy = 0;
      const c = carte.camps[j]; if (J.mort > HEROS_C.retour - .1) { J.x = c.x + (j ? -150 : 150); J.y = c.y + 220; } J.ix = 0; J.iy = 0;
      if (J.mort <= 0) { J.mort = 0; J.pv = J.pvMax; evts.push({ t: 'herosRevient', j }); }
      return;
    }
    const st = herosStade(S, j), pm = Math.round(HEROS_C.pv * (1 + .35 * (st - 1)));
    if (J.pvMax !== pm) { J.pv += pm - (J.pvMax || pm); J.pvMax = pm; }
    const c = carte.camps[j]; if (Math.hypot(J.x - c.x - 150, J.y - c.y - 110) < 260) J.pv = Math.min(J.pvMax, J.pv + 12 * dt);
    J.cd -= dt; if (J.cd > 0) return;
    const e = plusProche(J, ennemis(S, j), HEROS_C.portee);
    if (e) { J.cd = HEROS_C.cd; J.frappe = .3; frappe(S, e, HEROS_C.deg + 4 * (st - 1), j, evts); evts.push({ t: 'tir', a: [Math.round(J.x), Math.round(J.y - 60)], b: [Math.round(e.x), Math.round(e.y - 50)] }); }
  });
  // tours d'archers, et la garnison du donjon
  for (const b of S.bat) {
    const dj = b.type === 'donjon';
    if (!(dj || (b.type === 'tour' && b.niv >= 2)) || b.j < 0 || b.pv <= 0) continue;
    b.cdT = (b.cdT || 0) - dt; if (b.cdT > 0) continue;
    const c = centreBat(b), e = plusProche(c, ennemis(S, b.j), dj ? 480 : TOUR_C.portee + (b.niv - 2) * 60);
    if (e) { b.cdT = TOUR_C.cd; frappe(S, e, dj ? 3 + 2 * b.niv : TOUR_C.deg * (b.arch || 1), b.j, evts); evts.push({ t: 'tir', a: [Math.round(c.x), Math.round(c.y - 170)], b: [Math.round(e.x), Math.round(e.y - 50)] }); }
  }
  // l'armée se range : un rang de lanciers devant, les cavaliers, puis les archers ; chacun garde sa place
  const groupes = new Map();
  for (const u of S.unites) {
    if (u.pv <= 0 || u.j < 0 || u.ia || u.tour != null || u.versTour != null || UNITES[u.type].heros) continue;
    const J = S.joueurs[u.j], k = u.j + ':' + (u.ordre ? u.ordre.x + ',' + u.ordre.y : J.drapeau ? 'd' : J.mort ? 'dj' : 'h');
    if (!groupes.has(k)) groupes.set(k, []); groupes.get(k).push(u);
  }
  for (const L of groupes.values()) {
    L.sort((a, b) => (RANG[a.type] ?? 1) - (RANG[b.type] ?? 1) || a.id - b.id);
    const n = L.length, cols = Math.max(3, Math.ceil(Math.sqrt(n * 1.8))), rangs = Math.ceil(n / cols);
    L.forEach((u, i) => { const r = Math.floor(i / cols), dans = Math.min(cols, n - r * cols); u.fx = Math.round(((i % cols) - (dans - 1) / 2) * 66); u.fy = r * 58; u.fh = (rangs - 1) * 58; });
  }
  // soldats et pillards
  for (const u of S.unites) {
    if (u.pv <= 0) continue;
    const U = UNITES[u.type], R = u.j >= 0 ? portee(u.type, heros[u.j]) : U.portee;
    u.cd -= dt;
    // en garnison : à l'abri dans la tour, il tire de là-haut (les archers mieux que les autres)
    if (u.tour != null) {
      const b = S.bat.find(x => x.id === u.tour);
      if (!b || b.pv <= 0) { sortirTour(S, u); u.ordre = null; continue; }
      const c = centreBat(b); u.x = c.x; u.y = c.y; u.etat = 3;
      const e = plusProche(c, ennemis(S, u.j), TOUR_C.portee + (b.niv - 1) * 60);
      if (e && u.cd <= 0) { const tireur = U.portee > 200; u.cd = tireur ? U.cd : 1.6; frappe(S, e, tireur ? U.deg * 1.15 : U.deg * .6, u.j, evts, tireur ? u.type : null); evts.push({ t: 'tir', a: [Math.round(c.x), Math.round(c.y - 150)], b: [Math.round(e.x), Math.round(e.y - 50)] }); }
      continue;
    }
    if (u.versTour != null) {
      const b = S.bat.find(x => x.id === u.versTour && x.j === u.j);
      if (!b || b.pv <= 0) { u.versTour = null; u.ordre = null; }
      else { const c = centreBat(b); if (Math.hypot(u.x - c.x, (u.y - c.y - 70) * 1.2) < 95) { u.tour = b.id; u.versTour = null; u.ordre = null; evts.push({ t: 'garnison', j: u.j, id: b.id }); continue; } }
    }
    let ordre = null, aggro = 280;
    if (u.j >= 0 && u.ia) { ordre = u.ia; aggro = 360; }
    else if (u.j >= 0) {
      const J = S.joueurs[u.j];
      const fx = u.fx || 0, fy = (u.fy || 0) - (u.fh || 0) / 2;
      if (u.versTour != null) { ordre = u.ordre; aggro = 200; }
      else if (u.ordre) { ordre = { x: u.ordre.x + fx, y: u.ordre.y + fy }; aggro = 360; }
      else if (J.drapeau) { ordre = { x: J.drapeau.x + fx, y: J.drapeau.y + fy }; aggro = 420; }
      else if (!J.mort) { ordre = { x: J.x + fx, y: J.y + 90 + (u.fy || 0) }; aggro = 260; }
      else { const c = centreBat(donjonDe(S, u.j)); ordre = { x: c.x + fx, y: c.y + 230 + (u.fy || 0) }; }
    } else if (u.raid != null) { const c = centreBat(donjonDe(S, u.raid)); ordre = c; aggro = 320; }
    else if (u.repli) { ordre = u.repli; aggro = 150; }
    else { ordre = u.garde; aggro = 260; }
    // une bête ne quitte pas son gîte : elle charge ce qui s'approche, puis revient flâner
    if (U.bete) {
      const g = u.gite || u.garde, e0 = plusProche(u, ennemis(S, u.j), 240);
      if (e0 && Math.hypot(e0.x - g.x, e0.y - g.y) < 480) {
        if (!u.fonce) { u.fonce = 1; evts.push({ t: 'grogne', type: u.type, x: Math.round(u.x), y: Math.round(u.y) }); }
        const dist = d2(u, e0);
        if (dist <= R) { u.etat = 2; u.dir = dirCol(e0.x - u.x, e0.y - u.y); if (u.cd <= 0) { u.cd = U.cd; u.frappe = .35; frappe(S, e0, U.deg, u.j, evts, u.type); } continue; }
        marcheU(S, u, e0, R * .6, dt, grille, carte, U.vit); continue;
      }
      u.fonce = 0;
      u.flane = (u.flane || 0) - dt;
      if (u.flane <= 0 || !u.but) { u.flane = 4 + (u.id % 5); const a = (u.id * 2.39 + S.t * .37) % 6.28, r = 60 + (u.id * 37 + Math.floor(S.t)) % 110; u.but = { x: g.x + Math.cos(a) * r, y: g.y + Math.sin(a) * r * .7 }; }
      if (Math.hypot(u.x - u.but.x, u.y - u.but.y) > 30) marcheU(S, u, u.but, 20, dt, grille, carte, U.vit * .35); else u.etat = 0;
      continue;
    }
    // une cible vivante près de moi (ou de mon point d'ordre) ; la catapulte vise d'abord les bâtiments
    let e = U.siege ? cibleBat(u, S, u.j, R + 40) : null;
    if (!e) e = plusProche(u, ennemis(S, u.j), Math.max(R, aggro));
    if (!e && u.j >= 0 && (S.joueurs[u.j].drapeau || u.ia || U.siege)) e = cibleBat(u, S, u.j, U.siege ? R + 260 : 420);
    if (!e && u.raid != null) e = cibleBat(u, S, u.j, 2000);
    if (e) {
      const dist = d2(u, e) - (e.bat ? (e.bat.type === 'donjon' ? 140 : 60) : 0);
      if (dist <= R + (u.blk > .8 ? 75 : 0)) { u.etat = 2; u.dir = dirCol(e.x - u.x, e.y - u.y); if (u.cd <= 0) { u.cd = U.cd; u.frappe = .35; frappe(S, e, U.deg, u.j, evts, u.type); if (U.portee > 200) evts.push({ t: U.siege ? 'boulet' : 'tir', a: [Math.round(u.x), Math.round(u.y - 50)], b: [Math.round(e.x), Math.round(e.y - (e.bat ? 80 : 50))] }); } continue; }
      // un mur sur le chemin : on le casse
      const w = coupeMur(S, u.x, u.y, e.x, e.y, u.j, x => cassable(x, u.j));
      if (w && !cheminLibre(S, u, e)) { const m = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 }; if (Math.hypot(m.x - u.x, m.y - u.y) < R + 40) { u.etat = 2; if (u.cd <= 0) { u.cd = U.cd; frappe(S, { mur: w, x: m.x, y: m.y }, U.deg, u.j, evts); } continue; } marcheU(S, u, m, U.siege ? R * .8 : 30, dt, grille, carte, U.vit); continue; }
      marcheU(S, u, e, R * .6, dt, grille, carte, U.vit); continue; // (assez près pour que la portée, mesurée en perspective, soit atteinte)
    }
    if (ordre && u.blk > 1.5 && Math.hypot(u.x - ordre.x, u.y - ordre.y) < 150) u.etat = 0;
    else if (ordre) marcheU(S, u, ordre, 30, dt, grille, carte, U.vit * (u.j >= 0 && !S.joueurs[u.j].drapeau ? 1.25 : 1));
    else u.etat = 0;
  }
  for (const u of S.unites) if (u.pv <= 0 && UNITES[u.type].heros && u.j >= 0) { (S.relever || (S.relever = [])).push({ type: u.type, j: u.j, t: 30 }); evts.push({ t: 'herosAllie', type: u.type }); }
  if (S.relever) for (const r of S.relever) { r.t -= dt; if (r.t <= 0) { const c = centreBat(donjonDe(S, r.j)); S.unites.push(nouvelle(S, r.j, r.type, c.x, c.y + 200)); evts.push({ t: 'herosRevient2', type: r.type }); } }
  if (S.relever) S.relever = S.relever.filter(r => r.t > 0);
  S.unites = S.unites.filter(u => u.pv > 0);
}
// y a-t-il un passage par une porte (chemin trouvé) ?
function cheminLibre(S, u, e) { const p = cheminVers(S, u, e, u.j); return !(p === e && coupeMur(S, u.x, u.y, e.x, e.y, u.j)); }
export const MAX_ARMEE = 30;

// vue compacte pour le réseau : [id, j, type, x, y, dir, pv %, état]
export function uniCompact(S) { return (S.unites || []).map(u => [u.id, u.j, TYPES_U.indexOf(u.type), Math.round(u.x), Math.round(u.y), u.dir | 0, Math.round(u.pv / u.max * 100), u.etat | 0]); }
