// Simulation de la campagne : un joueur automatique la joue du début à la fin (protocole de vérification).
// Usage : node outils/sim_campagne.mjs [minutes max]
// hasard rejouable : la même graine donne la même partie
{ let x = (+(process.env.GRAINE || 7) * 2654435761) >>> 0; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
let T_SIM = 0; Object.defineProperty(globalThis, 'performance', { value: { now: () => T_SIM }, configurable: true });
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
const M = await import('../duel/campagne.js'), Rg = await import('../duel/regles.js'), C = await import('../duel/combat.js'), { Bot } = await import('../duel/bot.js');
const MAX = +(process.argv[2] || 150);
const msgs = []; const ws = { onmessage: m => { const o = JSON.parse(m.data); if (['histoire', 'recit', 'msg', 'defaite', 'victoire'].includes(o.t)) msgs.push(o); } };
const salle = globalThis.__salle = new M.SalleCampagne(ws, { graine: +(process.env.GRAINE || 0) || undefined }); clearInterval(salle.boucle);
const { creerPilote } = await import('./pilote.mjs'); const pilote = creerPilote({ M, Rg, C, Bot, salle });
const S = salle.s, carte = salle.carte, J = S.joueurs[0], bot = new Bot(0);
const send = o => salle.recu(JSON.stringify(o));
const va = p => { const dx = p.x - J.x, dy = p.y - J.y, l = Math.hypot(dx, dy); if (l < 40) { J.ix = 0; J.iy = 0; return true; } J.ix = dx / l; J.iy = dy / l; return false; };
const arm = () => S.unites.filter(u => u.j === 0 && !C.UNITES[u.type].heros);
const chT = {}; let dernierCh = 0, pas = 0, morts = 0, bloques = 0, controles = 0, dernierBloque = null; const posV = new Map();
const libreProche = (type, pres) => bot.place(S, carte, type, pres);
const log = t => console.log((S.t / 60).toFixed(1).padStart(5) + "' ch" + S.ch + ' ' + t);
while (S.t < MAX * 60) {
  // les récits mettent la salle en pause : le joueur les ferme
  while (salle.pause) send({ t: 'reprendre' });
  if (salle.fini) { log('DÉFAITE'); break; }
  if (S.ch !== dernierCh) { chT[S.ch] = S.t; log('début du chapitre ' + S.ch + ' — ' + (M.CHAPITRES[S.ch] || { titre: 'fief' }).titre); dernierCh = S.ch; }
  if (S.ch >= 10) { log('VICTOIRE FINALE'); break; }
  pilote();
  const dj = Rg.donjonDe(S, 0), st = S.st;
  T_SIM += 50; salle.dernier = T_SIM - 50; salle.pas(); pas++;
  // protocole : un villageois « en marche » qui n'a pas bougé de 40 px en 20 s est bloqué
  if (pas % 400 === 0) { for (const v of S.vil) { const p = posV.get(v.id); if (p && v.etat === 'marche' && !v.chantier && Math.hypot(v.x - p.x, v.y - p.y) < 40) { bloques++; dernierBloque = [Math.round(v.x), Math.round(v.y), v.porte, v.tache, v.id]; } posV.set(v.id, { x: v.x, y: v.y }); } controles++; }
  if (pas % (20 * 60 * (+process.env.LOGM || 5)) === 0) log(`d${dj.niv} pop${Rg.population(S, 0)} armée${arm().length} bât${S.bat.filter(b => b.j === 0).length} r${Math.round(S.res[0].bois)}/${Math.round(S.res[0].pierre)}/${Math.round(S.res[0].or)} pv${Math.round(dj.pv)} libres:${st.libres.join(',')} obj:${(salle.etatObj || []).map(x => x ? 1 : 0).join('')}` + (process.env.DBG ? ` arm@${(() => { const A = arm(); if (!A.length) return '-'; return Math.round(A.reduce((a, u) => a + u.x, 0) / A.length) + ',' + Math.round(A.reduce((a, u) => a + u.y, 0) / A.length); })()} drap${J.drapeau ? Math.round(J.drapeau.x) + ',' + Math.round(J.drapeau.y) : '-'} cages${Object.entries(S.cages).map(([k, id]) => { const b = S.bat.find(x => x.id === id); return k + ':' + (b ? Math.round(b.pv) : 'X'); }).join('/')} ennemis${S.unites.filter(u => u.j === 1).length} J${Math.round(J.x)},${Math.round(J.y)} ch${dj.ch} ruine${S.ruine} tr${J.travail} in${(+J.ix).toFixed(2)},${(+J.iy).toFixed(2)} charge${JSON.stringify(J.charge)} mort${J.mort}` : ''));
}
if (process.env.FINVIL) { for (const v of S.vil) console.log(v.id, v.tache, v.cible && v.cible.k + v.cible.i, v.charge, v.porte, Math.round(v.x), Math.round(v.y), v.etat, (v.evite || []).length, v.chantier); const v0 = S.vil.find(v => v.charge && !v.cible && v.etat === 'marche'); if (v0) { const d = Rg.depotLePlusProche(S, v0, v0.porte), c = Rg.centreBat(d); console.log('dépôt', d.type, Math.round(c.x), Math.round(c.y), 'murs', S.murs.length, S.murs.filter(w => w.porte).length, 'portes; coupe', !!Rg.coupeMur(S, v0.x, v0.y, c.x, c.y, 0), 'chemin', JSON.stringify(Rg.cheminVers(S, { ...v0 }, c, 0)), 'fant', v0.fant, 'det', JSON.stringify(v0.det), v0.detT); for (const w of S.murs.filter(w => Math.hypot((w.a.x + w.b.x) / 2 - v0.x, (w.a.y + w.b.y) / 2 - v0.y) < 400)) console.log('  mur', w.a.x, w.a.y, w.b.x, w.b.y, w.porte, w.niv, w.j); }
  if (process.env.TRACE) { const v = S.vil.find(v => dernierBloque && v.id === dernierBloque[4]) || S.vil[0]; const g = salle.grille; const near = []; for (const [k, l] of g) for (const o of l) if (Math.hypot(o.x - v.x, o.y - v.y) < 220) near.push([Math.round(o.x), Math.round(o.y), o.r, o.a ? 'arbre' : '']); console.log('obstacles proches', JSON.stringify(near)); console.log('bat proches', S.bat.filter(b => Math.hypot(Rg.centreBat(b).x - v.x, Rg.centreBat(b).y - v.y) < 400).map(b => b.type + '@' + Math.round(Rg.centreBat(b).x) + ',' + Math.round(Rg.centreBat(b).y)).join(' ')); for (let i = 0; i < 30; i++) { T_SIM += 50; salle.dernier = T_SIM - 50; salle.pas(); if (i % 3 === 0) console.log(' t', Math.round(v.x), Math.round(v.y), v.etat, v.charge, v.porte, JSON.stringify(v.det), (v.detT||0).toFixed(2), (v.fant||0).toFixed(2), v.chemin && v.chemin.pts ? JSON.stringify(v.chemin.pts.map(p => [Math.round(p.x), Math.round(p.y)])) + ' i' + v.chemin.i + ' dep' + JSON.stringify(v.chemin.pts.depart) : '-', 'vise', JSON.stringify(Rg.cheminVers(S, v, Rg.centreBat(Rg.depotLePlusProche(S, v, v.porte)), 0))); } }
  console.log('rep', JSON.stringify(S.rep[0]), 'rochers restants', S.noeuds.r.filter(x => x > 0).length); }
console.log(`villageois bloqués : ${bloques} constats sur ${controles} contrôles` + (dernierBloque ? ' (dernier ' + JSON.stringify(dernierBloque) + ')' : ''));
if (process.env.DUMPU) { const cg = S.bat.find(b => b.type === 'cage'); const cc = Rg.centreBat(cg); console.log('cage', cg.id, cg.j, cg.niv, cg.pv, Math.round(cc.x), Math.round(cc.y)); for (const u of S.unites.filter(u => u.j === 0)) console.log(' u', u.type, Math.round(u.x), Math.round(u.y), u.etat, (u.blk||0).toFixed(1), u.ordre ? 'ORDRE ' + JSON.stringify(u.ordre) : '', u.ia ? 'IA' : '', Math.round(Math.hypot(u.x - cc.x, u.y - cc.y))); console.log('drapeau', JSON.stringify(J.drapeau), 'fin', JSON.stringify(S.fin), 'pause', salle.pause, salle.pauseJoueur, 'unites', S.unites.length); }
if (process.env.SIEGE) { const B2 = new Bot(0); const cdd = Rg.centreBat(Rg.donjonDe(S, 0)); const pl = B2.place(S, carte, 'siege', cdd); console.log('place siege', JSON.stringify(pl), pl ? Rg.commande(S, carte, 0, 'prince', { t: 'cons', type: 'siege', ...pl }) : '-', 'permis', JSON.stringify(S.permis), 'bat', S.bat.filter(b => b.j === 0).map(b => b.type + b.niv).join(' '), 'res', JSON.stringify(S.res[0])); }
console.log('durées des chapitres (min) :', Object.entries(chT).map(([k, t], i, A) => k + ':' + (((A[i + 1] ? A[i + 1][1] : S.t) - t) / 60).toFixed(1)).join(' '));
console.log('messages :', msgs.filter(m => m.t === 'msg').map(m => m.txt).filter((x, i, A) => A.indexOf(x) === i).slice(0, 12).join(' | '));
