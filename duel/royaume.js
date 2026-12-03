// Ex Ruinis — duel, étape 2 côté navigateur : ressources, villageois, construction sur hexagones, jour et nuit.
import { HEROS } from './monde.js';
import { UNITES, TYPES_U, armee, armeeMax, coutU } from './combat.js';
import { BAT, CONSTRUCTIBLES, STOCK, CYCLE, JOUR, NUIT, VIL_COUT, hexVersMonde, mondeVersHex, coinsHex, cases, centreBat, placementOk, coutPour, peutPayer, capacite, population, impotDe, donjonDe, phaseDuJour, grilleAvecBat, DIRS, MUR, coteCanon, cleCote, bouts, coteLibre, portesAuto, coutMurs, mursDepuis, indexMurs, vueBat, nomBat, RENFORT } from './regles.js';

let D = null, envoyer = null;
const NOMS_RES = { bois: 'bois', pierre: 'pierre', or: 'or' };
const ICO = { bois: 'a/buche.webp', pierre: 'a/pierre.webp', or: 'a/ico-or.webp' };

// ---------------------------------------------------------------- styles et interface
const css = document.createElement('style');
css.textContent = `
#rhud{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 52px);display:flex;gap:6px;z-index:5;pointer-events:none}
#rhud .chip{font-size:16px}
#rhud .chip img{width:24px;height:24px}
#rjour{position:fixed;left:10px;top:calc(env(safe-area-inset-top) + 96px);z-index:5;pointer-events:none;font-size:14px}
#robj{position:fixed;left:10px;top:calc(env(safe-area-inset-top) + 132px);z-index:5;font-size:14px;max-width:min(260px,62vw);cursor:pointer;text-align:left;line-height:1.25}
#rbar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 14px);display:flex;gap:10px;z-index:6}
#rbar .btn{margin:0;font-size:18px;padding:10px 18px}
#rbar .btn.sec{background:#45386A;color:#F7EFDF}
.rpanel{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 76px);width:min(520px,94vw);max-height:58vh;overflow-y:auto;background:rgba(35,26,54,.95);border-radius:20px;padding:14px 16px;z-index:7;color:#F7EFDF;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.rpanel h3{margin:0 0 6px;font-size:20px;color:#FFE2A8}
.rpanel p{margin:4px 0;font-size:14px;color:#D9CCE8}
.rpanel .bl{display:flex;align-items:center;gap:10px;padding:8px;border-radius:14px;background:#2E2448;margin:6px 0;cursor:pointer;border:2px solid transparent;width:100%;font:inherit;color:inherit;text-align:left}
.rpanel .bl:disabled{opacity:.45;cursor:not-allowed}
.rpanel .bl img{width:62px;height:50px;object-fit:contain;flex:none}
.rpanel .bl b{display:block;font-size:16px}.rpanel .bl small{font-size:12px;opacity:.85}
.rpanel .cout{display:inline-flex;gap:8px;font-weight:700;font-size:14px}.rpanel .cout span{display:inline-flex;align-items:center;gap:3px}.rpanel .cout img{width:18px;height:18px}
.rpanel .cout .manque{color:#FF9C8A}
.btn .cout .manque{background:#7A1E14;color:#FFF3E6;border-radius:8px;padding:0 5px}
.rpanel .btn:disabled{opacity:.6;filter:grayscale(.35);cursor:not-allowed}
.rpanel p.il-manque{color:#FFB3A3;font-weight:700}
.rpanel .ligne{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0;font-size:16px}
.rpanel .pm{display:flex;align-items:center;gap:8px}.rpanel .pm button{width:40px;height:40px;border-radius:12px;border:0;background:#45386A;color:#F7EFDF;font-size:22px;font-weight:700;cursor:pointer}
.rpanel .pm b{min-width:26px;text-align:center;font-size:20px}
.rpanel .act{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.rpanel .act .btn{margin:0;font-size:16px;padding:9px 16px;white-space:normal;display:inline-flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;max-width:100%;height:auto;line-height:1.3}
.rpanel .act .btn.sec{background:#45386A;color:#F7EFDF}
.rpanel .barre{height:8px;border-radius:4px;background:#45386A;overflow:hidden;margin:6px 0}.rpanel .barre i{display:block;height:100%;background:#F0A25A}
#rplace{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 14px);display:flex;gap:8px;z-index:7;flex-wrap:wrap;justify-content:center;width:min(560px,96vw)}
#rplace .btn{margin:0;font-size:16px;padding:10px 16px}#rplace .btn.sec{background:#45386A;color:#F7EFDF}
#rplace .cout{display:inline-flex;gap:6px;margin-left:6px}#rplace .cout span{display:inline-flex;align-items:center;gap:3px}#rplace .cout img{width:18px;height:18px}#rplace .cout .manque{color:#B3261E}
#rplace .aide{width:100%;text-align:center;background:rgba(35,26,54,.88);border-radius:12px;padding:6px 10px;font-size:14px}
#rchat{position:fixed;left:10px;bottom:calc(env(safe-area-inset-bottom) + 76px);width:min(330px,70vw);z-index:6;display:flex;flex-direction:column;gap:4px;pointer-events:none}
#rchat .m{background:rgba(35,26,54,.82);border-radius:12px;padding:5px 10px;font-size:14px;color:#F7EFDF;transition:opacity .6s}
#rchat .m b{margin-right:4px}
#rchatin{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 76px);width:min(520px,94vw);background:rgba(35,26,54,.96);border-radius:18px;padding:10px;z-index:8;display:flex;flex-wrap:wrap;gap:6px}
#rchatin input{flex:1;min-width:0;font:inherit;font-size:16px;border-radius:12px;border:0;padding:10px 12px;background:#F7EFDF;color:#231A36}
#rchatin .btn{margin:0;font-size:16px;padding:9px 14px}
#rchatin .vite{background:#45386A;color:#F7EFDF;border:0;border-radius:12px;padding:7px 10px;font:inherit;font-size:14px;cursor:pointer}
`;
document.head.appendChild(css);

const mk = (html, id, cls) => { const e = document.createElement('div'); if (id) e.id = id; if (cls) e.className = cls; e.innerHTML = html; e.classList.add('hidden'); document.body.appendChild(e); return e; };
const rhud = mk('', 'rhud');
const rjour = mk('', 'rjour', 'chip');
const robj = mk('', 'robj', 'chip');
const rbar = mk('<button class="btn" id="rcons">🔨 Construire</button><button class="btn sec" id="rvil">👥 Villageois</button><button class="btn sec" id="rdrap" aria-label="Drapeau">🚩</button><button class="btn sec" id="rmsg" aria-label="Discuter">💬</button>', 'rbar');
const rchat = mk('', 'rchat'), rchatin = mk('', 'rchatin');
const panel = mk('', null, 'rpanel');
const rplace = mk('', 'rplace');

function coutHtml(c, res) {
  if (!c) return '';
  return '<span class="cout">' + Object.entries(c).map(([k, v]) => `<span class="${(res[k] || 0) < v ? 'manque' : ''}"><img src="${ICO[k]}" alt="">${v}</span>`).join('') + '</span>';
}
function manque(c, res) { if (!c) return ''; const L = Object.entries(c).filter(([k, v]) => (res[k] || 0) < v).map(([k, v]) => (v - Math.floor(res[k] || 0)) + ' ' + k); return L.length ? `<p class="il-manque">Il te manque ${L.join(', ')}.</p>` : ''; }
function moi() { return D.joueurs[D.vous]; }
function monHeros() { return moi() ? moi().heros : 'prince'; }
function mesRes() { return (D.S && D.S.res[D.vous]) || { bois: 0, pierre: 0, or: 0 }; }

const charge = n => { if (IMG[n]) return; const i = new Image(); i.onload = () => { IMG[n] = i; toiles.clear(); }; i.src = 'a/' + n + '.webp'; IMG[n] = { width: 0 }; };
['duel/pieu', 'duel/porte-face', 'duel/poteau-torche', 'duel/battants', 'duel/porte-ouverte-g', 'duel/porte-ouverte-d', 'prince2', 'prince3'].forEach(charge);
['maison', 'atelier', 'carriere', 'donjon', 'tour'].forEach(t => [1, 2, 3].forEach(n => charge('bat/' + t + '-' + n)));
['bleu', 'vert', 'rouge', 'violet'].forEach(t => { SHEETS['duel/troupe-archer-' + t] = 7; });
export function initRoyaume(etat, envoi) {
  D = etat; envoyer = envoi;
  document.getElementById('rmsg').onclick = () => (rchatin.classList.contains('hidden') ? ouvrirChat() : fermerChat());
  document.getElementById('rdrap').onclick = () => {
    const me = D.h[D.vous];
    if (me && me.drapeau) { envoyer({ t: 'drapeau', rappel: true }); toast('Ton armée revient vers toi', 2); return; }
    D.drapeauMode = !D.drapeauMode; toast(D.drapeauMode ? 'Touche la carte : ton armée y marchera et attaquera tout ce qu\'elle trouve' : 'Drapeau annulé', 2.6);
  };
  // tracé des palissades au doigt
  cv0().addEventListener('pointerdown', e => { if (!D.trace) return; const w = ecranVersMonde(e.clientX, e.clientY); D.trace.doigt = true; traceVers(w, true); });
  addEventListener('pointermove', e => { if (!D.trace || !D.trace.doigt) return; traceVers(ecranVersMonde(e.clientX, e.clientY), false); });
  addEventListener('pointerup', () => { if (D.trace) { D.trace.doigt = false; majTrace(); } });
  document.getElementById('rcons').onclick = () => (D.ui === 'cons' ? fermerPanel() : menuConstruire());
  document.getElementById('rvil').onclick = () => (D.ui === 'vil' ? fermerPanel() : menuVillageois());
  // touche courte sur la carte : choisir une case ou un bâtiment
  let down = null;
  const cv = document.getElementById('c');
  cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  cv.addEventListener('pointerup', e => {
    if (!down || !D.actif) return;
    const court = performance.now() - down.t < 350 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 14; down = null;
    if (court) toucher(e.clientX, e.clientY);
  });
}

export function montrerUI(on) {
  [rhud, rjour, robj, rbar, rchat].forEach(e => e.classList.toggle('hidden', !on));
  if (on) { D.objI = null; let vu = false; try { vu = localStorage.getItem('exr-duel-but') === '1'; } catch (e) {} if (!vu) setTimeout(() => { if (D.actif) aideBut(); }, 900); }
  if (!on) { fermerPanel(); finPlacement(); finTrace(); fermerChat(); }
}

// ---------------------------------------------------------------- messages du serveur
function applique(S, eco) {
  S.res = eco.res; S.rep = eco.rep; S.form = eco.form; S.coffres = eco.coffres || S.coffres;
  const avant = S.bat ? S.bat.length : -1;
  S.bat = eco.bat;
  if (S.bat.length !== avant) D.grille = grilleAvecBat(S, D.carte);
  S.murs = mursDepuis(eco.murs); indexMurs(S);
}
export function recevoirInit(m) {
  const S = D.S = { noeuds: { a: D.carte.arbres.map(() => STOCK.bois), r: D.carte.rochers.map(() => STOCK.pierre), f: D.carte.filons.map(() => STOCK.or) } };
  applique(S, m.eco);
  noeuds(m.n || []);
  D.vil = new Map(); villageois(m.v || [], true);
  D.tt = m.tt || 0;
}
export function recevoirEco(m) { if (!D.S) return; applique(D.S, m); noeuds(m.n || []); majHud(); if (D.ui) rafraichirPanel(); }
export function recevoirEtat(m) { if (m.v) villageois(m.v, false); if (m.u) unites(m.u); if (m.tt != null) D.tt = m.tt; }
function unites(L) {
  D.uni = D.uni || new Map(); const vus = new Set(), now = performance.now();
  for (const [id, j, ty, x, y, dir, pv, etat] of L) {
    vus.add(id); let u = D.uni.get(id);
    if (!u) { u = { id, j, type: TYPES_U[ty], x, y, animT: Math.random() * 2 }; D.uni.set(id, u); }
    const dts = u.t0 ? (now - u.t0) / 1000 : 0; if (dts > .03 && dts < .6 && u.sx != null) { u.vx = (x - u.sx) / dts; u.vy = (y - u.sy) / dts; }
    u.t0 = now; u.sx = x; u.sy = y; u.dir = dir; u.pv = pv; u.etat = etat;
  }
  for (const id of [...D.uni.keys()]) if (!vus.has(id)) D.uni.delete(id);
}
export function recevoirEvt(m) {
  const mien = m.j === D.vous;
  if (m.t === 'impot' && mien) { toast('L\'aube se lève : +' + m.n + ' or d\'impôt', 2.6); if (typeof snd === 'function') snd('bourse', .6); }
  if (m.t === 'fini' && mien && typeof snd === 'function') snd('construit', .6);
  if (m.t === 'fini' && mien) toast(BAT[m.type].nom + (m.niv > 1 ? ' niveau ' + m.niv : '') + ' terminé' + (BAT[m.type].nom.endsWith('e') && m.type !== 'atelier' ? 'e' : ''), 2.2);
  const snd2 = (k, v, x, y) => { if (typeof snd === 'function') snd(k, v, x, y); };
  if (m.t === 'tir') { (D.fleches || (D.fleches = [])).push({ a: m.a, b: m.b, t: 0 }); snd2('arc', .25, m.a[0], m.a[1]); return; }
  if (m.t === 'soldat' && mien) { toast(UNITES[m.type].nom + ' prêt : il suit ton héros', 1.8); snd2('epee', .4); }
  if (m.t === 'herosTombe') { toast(mien ? 'Ton héros est tombé ! Il se relève au donjon dans 10 s' : 'Le héros adverse est tombé !', 2.6); snd2('mort', .6); }
  if (m.t === 'herosRevient' && mien) toast('Ton héros se relève', 1.6);
  if (m.t === 'batTombe') toast(mien ? 'Un de tes bâtiments est détruit !' : 'Bâtiment ennemi détruit !', 2);
  if (m.t === 'murTombe') { snd2('palissade', .5, m.x, m.y); if (mien) toast('Une brèche dans ta palissade !', 2); }
  if (m.t === 'raid' && mien) { toast('Des pillards approchent de ton royaume !', 3); snd2('cor-ennemi', .7); }
  if (m.t === 'butin' && mien) snd2('piece', .4, m.x, m.y);
  if (m.t === 'coffre' && D.S) { (D.S.coffres || (D.S.coffres = []))[m.i] = m.j + 1; if (mien) { toast('Coffre trouvé : +' + m.n + ' or', 2.2); if (typeof snd === 'function') snd('bourse', .7); } }
  if (m.t === 'vil' && mien) { toast('Un nouveau villageois rejoint ton royaume', 2.2); if (typeof snd === 'function') snd('niveau', .35); }
  if (m.t === 'murs' && mien) { toast('Palissade terminée : tes gens passent par les portes', 2.4); if (typeof snd === 'function') snd('palissade', .5); }
  if (m.t === 'plein' && mien) toast('Ton héros est chargé : rapporte tout au donjon', 2.2);
  if (m.t === 'depot' && mien) { const L = ['bois', 'pierre', 'or'].filter(k => m[k]).map(k => m[k] + ' ' + k); toast('Déposé : ' + L.join(', '), 1.8); if (typeof snd === 'function') snd('bourse', .4); }
}
function noeuds(L) {
  for (const [k, i, v] of L) {
    D.S.noeuds[k][i] = v;
    const o = k === 'a' ? D.arbres[i] : k === 'r' ? D.rochers[i] : D.filons[i];
    if (!o) continue;
    if (k === 'a') { if (o.wood > v) o.shake = .25; o.wood = v; } else { if (o.stone > v) o.shake = .2; o.stone = Math.max(0, Math.round(v / STOCK[k === 'r' ? 'pierre' : 'or'] * o.max)); if (v <= 0) o.stone = 0; }
  }
}
function villageois(L, force) {
  const vus = new Set();
  for (const [id, j, x, y, dir, etat, porte] of L) {
    vus.add(id);
    let v = D.vil.get(id);
    if (!v) { v = { id, j, x, y, dir, animT: Math.random() * 2, skin: id % 12 }; D.vil.set(id, v); }
    const now = performance.now(), dts = v.t0 ? (now - v.t0) / 1000 : 0;
    if (dts > .03 && dts < .6 && v.sx != null) { v.vx = (x - v.sx) / dts; v.vy = (y - v.sy) / dts; } else if (v.sx == null) { v.vx = 0; v.vy = 0; }
    v.t0 = now; v.sx = x; v.sy = y; v.dir = dir; v.etat = etat; v.porte = porte;
    if (force) { v.x = x; v.y = y; }
  }
  for (const id of [...D.vil.keys()]) if (!vus.has(id)) D.vil.delete(id);
}

// ---------------------------------------------------------------- chat
const VITE = ['Bien joué !', 'Attention !', 'Bonne chance', 'J\'arrive…', 'Pause ?', 'Revanche ?'];
function ouvrirChat() {
  fermerPanel();
  rchatin.innerHTML = '<input id="rtxt" maxlength="120" placeholder="Écris un message…" autocomplete="off"><button class="btn" id="renv">Envoyer</button>' + VITE.map(t => `<button class="vite">${t}</button>`).join('');
  rchatin.classList.remove('hidden');
  const inp = document.getElementById('rtxt');
  const go = t => { t = (t || '').trim(); if (!t) return; envoyer({ t: 'chat', txt: t }); fermerChat(); };
  document.getElementById('renv').onclick = () => go(inp.value);
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(inp.value); if (e.key === 'Escape') fermerChat(); };
  inp.onkeyup = e => e.stopPropagation();
  rchatin.querySelectorAll('.vite').forEach(b => b.onclick = () => go(b.textContent));
  setTimeout(() => inp.focus(), 50);
}
function fermerChat() { rchatin.classList.add('hidden'); rchatin.innerHTML = ''; }
export function recevoirChat(m) {
  const p = D.joueurs[m.j], col = p ? HEROS[p.heros].couleur : '#ccc', nom = p ? p.nom : '?';
  const e = document.createElement('div'); e.className = 'm';
  e.innerHTML = `<b style="color:${col}">${nom.replace(/[<>&]/g, '')}</b>`; e.appendChild(document.createTextNode(m.txt));
  rchat.appendChild(e); while (rchat.children.length > 5) rchat.firstChild.remove();
  setTimeout(() => { e.style.opacity = '0'; setTimeout(() => e.remove(), 700); }, 9000);
  if (m.j !== D.vous && typeof snd === 'function') snd('piece', .3);
}

// ---------------------------------------------------------------- le but, et des objectifs pour savoir quoi faire
const mes = t => (D.S ? D.S.bat.filter(b => b.j === D.vous && b.type === t) : []);
const OBJ = [
  ['Construis une maison', 'Elle loge 2 villageois et paie l\'impôt en or à chaque aube.', () => mes('maison').some(b => b.niv >= 1)],
  ['Construis un atelier près d\'une forêt', 'Tes bûcherons y déposent le bois sans revenir au donjon.', () => mes('atelier').some(b => b.niv >= 1)],
  ['Forme un villageois au donjon', 'Touche « Villageois », puis « Former ». Plus de bras, plus de ressources.', () => population({ vil: [...D.vil.values()] }, D.vous) >= 4],
  ['Construis une carrière près des rochers', 'La pierre sert aux améliorations et aux tours.', () => mes('carriere').some(b => b.niv >= 1)],
  ['Améliore ton donjon au niveau 2', 'Touche ton donjon. Son niveau débloque celui de tous tes bâtiments.', () => { const d = donjonDe(D.S, D.vous); return d && d.niv >= 2; }],
  ['Trouve un coffre d\'or sur la carte', 'Des coffres attendent loin de ton camp : marche dessus pour les ouvrir.', () => (D.S.coffres || []).some(x => x === D.vous + 1)],
  ['Entoure ton village d\'une palissade', '« Construire » → « Palissade », puis glisse le doigt de coin en coin.', () => (D.S.murs || []).filter(w => w.j === D.vous && w.niv >= 1).length >= 10],
  ['Bâtis une tour d\'archers', 'Une tour de guet voit loin ; améliorée, elle reçoit un archer.', () => mes('tour').some(b => b.niv >= 2)],
  ['Construis une caserne', 'Elle forme lanciers et archers. Ton armée suit ton héros.', () => mes('caserne').some(b => b.niv >= 1)],
  ['Lève une armée de 5 soldats', 'Touche la caserne pour former des soldats. Le niveau du donjon fixe la taille de l\'armée.', () => [...(D.uni || new Map()).values()].filter(u => u.j === D.vous).length >= 5],
  ['Prends le donjon adverse', 'Touche 🚩 puis le donjon ennemi : ton armée y marche, casse les murs et attaque. Le donjon tombé, tu as gagné.', () => false],
];
function aideBut() {
  ouvrirPanel(`<h3>Le but du duel</h3><p>Deux seigneurs, une vallée. Bâtis un royaume plus fort que celui d'en face : villageois, bâtiments, remparts, tours.</p><p><b>Pour gagner</b> : lever une armée à la caserne et prendre le donjon adverse. Gare aux pillards qui gardent les filons et attaquent certaines nuits.</p><p><b>En attendant</b>, suis les objectifs en haut à gauche : ils montrent quoi faire, dans l'ordre. Touche-les pour un conseil.</p><div class="act"><button class="btn" id="rbut">C'est parti</button></div>`, 'aide');
  document.getElementById('rbut').onclick = () => { try { localStorage.setItem('exr-duel-but', '1'); } catch (e) {} fermerPanel(); };
}
function majObjectif() {
  if (!D.S || !D.vil) return;
  let i = OBJ.findIndex(o => !o[2]());
  if (D.objI != null && i > D.objI) { toast('Objectif atteint : ' + OBJ[D.objI][0], 2.4); if (typeof snd === 'function') snd('decouverte', .5); }
  D.objI = i;
  const txt = i < 0 ? '🎯 À l\'assaut !' : `🎯 ${OBJ[i][0]} (${i + 1}/${OBJ.length})`;
  if (robj.textContent !== txt) robj.textContent = txt;
}
robj.onclick = () => { const i = D.objI; if (i == null || i < 0) aideBut(); else toast(OBJ[i][1], 4); };

// ---------------------------------------------------------------- HUD
export function majHud() {
  if (!D.S) return;
  const r = mesRes(), j = D.vous;
  const pop = population({ vil: [...D.vil.values()] }, j), cap = capacite(D.S, j);
  const html = ['bois', 'pierre', 'or'].map(k => `<div class="chip"><img src="${ICO[k]}" alt="">${Math.floor(r[k])}</div>`).join('') +
    `<div class="chip"><img src="a/ico-recrue.webp" alt="">${pop}/${cap}</div>`;
  if (rhud.innerHTML !== html) rhud.innerHTML = html;
}
function majJour() {
  const p = phaseDuJour(D.tt || 0);
  const s = Math.ceil(p.reste), txt = (p.nuit ? '🌙 Nuit · aube dans ' : '☀️ Jour · nuit dans ') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  if (rjour.textContent !== txt) rjour.textContent = txt;
}

// ---------------------------------------------------------------- panneaux
function fermerPanel() { panel.classList.add('hidden'); D.ui = null; D.sel = null; }
// Le panneau se redessine plusieurs fois par seconde (compte à rebours, ressources) : on met à jour
// les textes et l'état des boutons sur place, sans remplacer les boutons, sinon un toucher tombe
// pendant le remplacement et le bouton « ne marche pas ».
function memeForme(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || a.childNodes.length !== b.childNodes.length) return false;
  for (let i = 0; i < a.childNodes.length; i++) if (!memeForme(a.childNodes[i], b.childNodes[i])) return false;
  return true;
}
function recopie(a, b) {
  if (a.nodeType === 3) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  if (a.nodeType === 1) {
    for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
    for (const at of [...b.attributes]) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    if ('disabled' in a) a.disabled = b.disabled;
  }
  for (let i = 0; i < a.childNodes.length; i++) recopie(a.childNodes[i], b.childNodes[i]);
}
function ouvrirPanel(html, ui) {
  const t = document.createElement('div'); t.innerHTML = html;
  if (D.ui === ui && !panel.classList.contains('hidden') && memeForme(panel, t)) for (let i = 0; i < panel.childNodes.length; i++) recopie(panel.childNodes[i], t.childNodes[i]);
  else panel.innerHTML = html;
  panel.classList.remove('hidden'); D.ui = ui;
}
function rafraichirPanel() { if (D.ui === 'vil') menuVillageois(); else if (D.ui === 'bat' && D.sel) menuBatiment(D.sel); else if (D.ui === 'cons') menuConstruire(); }

function menuConstruire() {
  finPlacement();
  const r = mesRes(), dj = donjonDe(D.S, D.vous);
  let h = '<h3>Construire</h3><p>Choisis un bâtiment, puis touche la carte pour le placer.</p>';
  for (const t of CONSTRUCTIBLES) {
    const B = BAT[t], c = coutPour(t, 0, monHeros());
    h += `<button class="bl" data-t="${t}"><img src="a/${B.img[0]}.webp" alt=""><span><b>${B.nom}</b><small>${B.texte} · ${B.forme.length} hexagone${B.forme.length > 1 ? 's' : ''}</small><br>${coutHtml(c, r)}</span></button>`;
  }
  h = h.replace('<p>Choisis', `<button class="bl" data-t="mur"><img src="a/duel/pieu.webp" alt="" style="object-fit:contain"><span><b>Palissade</b><small>Glisse le doigt de coin en coin. Une porte est posée automatiquement tous les quelques côtés.</small><br>${coutHtml(MUR.cout, r)} par côté · porte ${coutHtml(MUR.porte, r)}</span></button><p>Choisis`);
  h += `<p style="opacity:.7">Ton donjon est niveau ${dj ? dj.niv : 1} : il fixe le niveau maximum des autres bâtiments.</p>`;
  ouvrirPanel(h, 'cons');
  panel.querySelectorAll('.bl').forEach(b => { b.onclick = () => (b.dataset.t === 'mur' ? debutTrace() : debutPlacement(b.dataset.t)); });
}

function menuVillageois() {
  const j = D.vous, R = D.S.rep[j], pop = population({ vil: [...D.vil.values()] }, j), cap = capacite(D.S, j);
  const occupes = R.bois + R.pierre + R.or, file = D.S.form[j] || [];
  const ch = D.S.bat.filter(b => b.j === j && b.ch != null).length;
  let h = `<h3>Villageois · ${pop}/${cap}</h3><p>Répartis le travail. Chacun va à la ressource la plus proche et rapporte au dépôt le plus proche.${ch ? ` ${ch} chantier${ch > 1 ? 's' : ''} en cours : un villageois par chantier quitte sa tâche.` : ''}</p>`;
  for (const k of ['bois', 'pierre', 'or']) {
    h += `<div class="ligne"><span><img src="${ICO[k]}" alt="" style="width:22px;vertical-align:middle"> ${k === 'or' ? 'Or (filons éloignés, risqué)' : k[0].toUpperCase() + k.slice(1)}</span><span class="pm"><button data-k="${k}" data-d="-1">−</button><b>${R[k]}</b><button data-k="${k}" data-d="1">+</button></span></div>`;
  }
  h += `<p>${Math.max(0, pop - occupes)} au repos près du donjon.</p>`;
  const plein = pop + file.length >= cap;
  h += `<div class="act"><button class="btn" id="rform" ${plein || !peutPayer(mesRes(), VIL_COUT) || file.length >= 3 ? 'disabled' : ''}>Former un villageois ${coutHtml(VIL_COUT, mesRes())}</button></div>`;
  if (file.length) h += `<p>En formation : ${file.length} (prochain dans ${Math.ceil(file[0])} s)</p>`;
  if (plein) h += '<p>Plus de place : construis ou améliore une maison.</p>';
  ouvrirPanel(h, 'vil');
  panel.querySelectorAll('.pm button').forEach(b => b.onclick = () => {
    const n = { ...D.S.rep[j] }; const k = b.dataset.k, d = +b.dataset.d;
    if (d > 0 && n.bois + n.pierre + n.or >= pop) { const autre = ['bois', 'pierre', 'or'].filter(x => x !== k).sort((a, c) => n[c] - n[a])[0]; if (n[autre] > 0) n[autre]--; else return; }
    n[k] = Math.max(0, n[k] + d); D.S.rep[j] = n; envoyer({ t: 'rep', ...n }); menuVillageois();
  });
  const f = document.getElementById('rform'); if (f) f.onclick = () => envoyer({ t: 'form' });
}

function menuBatiment(id) {
  const b = D.S.bat.find(x => x.id === id); if (!b) return fermerPanel();
  D.sel = id;
  const B = BAT[b.type], r = mesRes(), dj = donjonDe(D.S, D.vous), mien = b.j === D.vous;
  const max = B.niveaux.length;
  let h = `<h3>${nomBat(b)}${b.niv ? ' · niveau ' + b.niv : ''}</h3><p>${B.texte}</p>`;
  if (!mien) { h += `<p>Appartient à ${D.joueurs[b.j] ? D.joueurs[b.j].nom : 'l\'adversaire'}.</p>`; ouvrirPanel(h, 'bat'); return; }
  const n = B.niveaux[Math.max(0, b.niv - 1)];
  const eff = [];
  if (b.type === 'maison' && b.niv) eff.push(`impôt ${Math.round(n.impot * (monHeros() === 'duchesse' ? 1.2 : 1))} or à l'aube`, `loge ${n.loge}`);
  if (n.charge && b.niv) eff.push(`chaque villageois porte ${n.charge}`);
  if (b.type === 'donjon') eff.push(`loge ${n.loge}`, `impôt total ${impotDe(D.S, D.vous, monHeros())} or à l'aube`);
  if (b.type === 'tour' && b.niv) eff.push(`vue ${vueBat(b)}`, b.niv >= 2 ? `archers ${b.arch || 1}/2` : 'pas encore d\'archer');
  if (eff.length) h += `<p>${eff.join(' · ')}</p>`;
  if (b.ch != null) {
    const p = b.chT ? 1 - b.ch / b.chT : 0;
    h += `<p>${b.niv ? 'Amélioration' : 'Construction'} en cours : ${Math.ceil(b.ch)} s (un villageois y travaille)</p><div class="barre"><i style="width:${Math.round(p * 100)}%"></i></div>`;
  } else if (b.niv < max) {
    const c = coutPour(b.type, b.niv, monHeros()), N = B.niveaux[b.niv];
    const bloque = b.type !== 'donjon' && b.niv >= dj.niv;
    const plus = b.type === 'maison' ? `impôt ${N.impot}, loge ${N.loge}` : b.type === 'donjon' ? `bâtiments jusqu'au niveau ${b.niv + 1}, loge ${N.loge}, villageois portent ${N.charge}` : N.charge ? `porte ${N.charge}` : b.type === 'tour' ? BAT.tour.noms[b.niv] + (N.archers ? ', livrée avec un archer' : '') : '';
    h += `<p>Niveau ${b.niv + 1} : ${plus} · ${N.t} s de chantier</p>`;
    h += `<div class="act"><button class="btn" id="ramel" ${bloque || !peutPayer(r, c) ? 'disabled' : ''}>Améliorer ${coutHtml(c, r)}</button></div>` + (bloque ? '' : manque(c, r));
    if (bloque) h += '<p>Améliore d\'abord ton donjon pour aller plus haut.</p>';
  } else h += '<p>Niveau maximum.</p>';
  if (b.type === 'donjon') h += `<div class="act"><button class="btn sec" id="rbvil">👥 Villageois</button></div>`;
  if (b.type === 'caserne' && b.niv >= 1) {
    const max = armeeMax(D.S, D.vous);
    h += `<p>Armée : ${[...(D.uni || new Map()).values()].filter(u => u.j === D.vous).length} soldats (maximum ${max}, plus avec le donjon).</p><div class="act">`;
    for (const t of ['lancier', 'archer']) { const U = UNITES[t], c = coutU(t), ok = !U.niv || b.niv >= U.niv; h += `<button class="btn" data-u="${t}" ${ok && peutPayer(r, c) ? '' : 'disabled'}>${U.nom} ${coutHtml(c, r)}</button>`; }
    h += '</div>' + (b.niv < 2 ? '<p>Archers : caserne niveau 2.</p>' : '') + '<p>Ton armée suit ton héros. Avec 🚩, plante un drapeau : elle y marche et attaque. Touche 🚩 encore pour la rappeler.</p>';
  }
  if (b.type === 'tour' && b.niv >= 2 && (b.arch || 1) < 2) h += `<div class="act"><button class="btn sec" id="rrenf" ${peutPayer(r, RENFORT) ? '' : 'disabled'}>🏹 Poster un 2e archer en renfort ${coutHtml(RENFORT, r)}</button></div>`;
  ouvrirPanel(h, 'bat');
  const a = document.getElementById('ramel'); if (a) a.onclick = () => envoyer({ t: 'amel', id: b.id });
  const v = document.getElementById('rbvil'); if (v) v.onclick = () => menuVillageois();
  const rf = document.getElementById('rrenf'); if (rf) rf.onclick = () => envoyer({ t: 'renfort', id: b.id });
  panel.querySelectorAll('[data-u]').forEach(x => x.onclick = () => envoyer({ t: 'recrue', type: x.dataset.u }));
}

// ---------------------------------------------------------------- placement sur les hexagones
function debutPlacement(type) {
  fermerPanel();
  D.place = { type, rot: 0, q: null, r: null };
  majPlacement();
  rplace.classList.remove('hidden'); rbar.classList.add('hidden');
}
function finPlacement() { if (!D) return; D.place = null; rplace.classList.add('hidden'); if (D.actif) rbar.classList.remove('hidden'); }
function majPlacement() {
  const P = D.place; if (!P) return;
  const B = BAT[P.type], c = coutPour(P.type, 0, monHeros()), r = mesRes();
  const ok = P.q != null && placementOk(D.S, D.carte, D.vous, P.type, P.q, P.r, P.rot).every(Boolean);
  rplace.innerHTML = `<div class="aide">${P.q == null ? 'Touche la carte là où tu veux poser : ' + B.nom.toLowerCase() : ok ? 'Emplacement libre ✓' : 'Emplacement gêné (en rouge) ou hors de ton territoire'}</div>` +
    (B.forme.length > 1 ? '<button class="btn sec" id="prot">↻ Tourner</button>' : '') +
    `<button class="btn" id="pok" ${ok && peutPayer(r, c) ? '' : 'disabled'}>Poser ${coutHtml(c, r)}</button><button class="btn sec" id="pno">Annuler</button>`;
  const t = document.getElementById('prot'); if (t) t.onclick = () => { P.rot = (P.rot + 1) % 6; majPlacement(); };
  document.getElementById('pok').onclick = () => { envoyer({ t: 'cons', type: P.type, q: P.q, r: P.r, rot: P.rot }); finPlacement(); };
  document.getElementById('pno').onclick = finPlacement;
}

// ---------------------------------------------------------------- tracé des palissades
const cv0 = () => document.getElementById('c');
function debutTrace() {
  fermerPanel(); finPlacement();
  D.trace = { pts: [], cotes: [], doigt: false };
  rbar.classList.add('hidden'); rplace.classList.remove('hidden'); majTrace();
}
function finTrace() { if (!D || !D.trace) return; D.trace = null; rplace.classList.add('hidden'); if (D.actif) rbar.classList.remove('hidden'); }
const proche = (a, b) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
function coinProche(w) {
  const h = mondeVersHex(w.x, w.y); let best = null, bd = 1e9;
  for (const p of coinsHex(h.q, h.r)) { const d = Math.hypot(p.x - w.x, (p.y - w.y) / .62); if (d < bd) { bd = d; best = p; } }
  return { p: best, d: bd };
}
function coteEntre(A, B) {
  const m = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }, h = mondeVersHex(m.x, m.y);
  for (const [dq, dr] of [[0, 0], ...DIRS]) for (let c = 0; c < 6; c++) {
    const [a, b] = bouts(h.q + dq, h.r + dr, c);
    if ((proche(a, A) && proche(b, B)) || (proche(a, B) && proche(b, A))) return coteCanon(h.q + dq, h.r + dr, c);
  }
  return null;
}
function traceVers(w, debut) {
  const T = D.trace, { p, d } = coinProche(w);
  if (debut) { if (!T.pts.length || !proche(T.pts[T.pts.length - 1], p)) { if (T.pts.length) { /* nouveau départ : on repart de là */ T.pts = [p]; T.cotes = []; } else T.pts = [p]; } majTrace(); return; }
  if (d > 70) return;
  const last = T.pts[T.pts.length - 1]; if (!last || proche(last, p)) return;
  const c = coteEntre(last, p); if (!c) return;
  const k = cleCote(...c);
  if (T.cotes.length && cleCote(...T.cotes[T.cotes.length - 1]) === k) { T.cotes.pop(); T.pts.pop(); }
  else if (T.cotes.length < MUR.max && !T.cotes.some(x => cleCote(...x) === k)) { T.cotes.push(c); T.pts.push(p); }
  majTrace();
}
function majTrace() {
  const T = D.trace; if (!T) return;
  const P = portesAuto(T.cotes.length), c = coutMurs(T.cotes, P, monHeros()), r = mesRes();
  const ok = T.cotes.length > 0 && T.cotes.every(([q, rr, cc]) => coteLibre(D.S, D.carte, D.vous, q, rr, cc));
  const aide = !T.cotes.length ? 'Pose le doigt sur un coin d\'hexagone, puis glisse de coin en coin' : ok ? `${T.cotes.length} côté${T.cotes.length > 1 ? 's' : ''} · ${P.length} porte${P.length > 1 ? 's' : ''} automatique${P.length > 1 ? 's' : ''}` : 'Un morceau est gêné (en rouge) : reviens en arrière en glissant';
  const html = `<div class="aide">${aide}</div><button class="btn" id="tok" ${ok && peutPayer(r, c) ? '' : 'disabled'}>Bâtir ${coutHtml(c, r)}</button><button class="btn sec" id="tclr">Effacer</button><button class="btn sec" id="tno">Annuler</button>`;
  if (rplace.dataset.h !== html) {
    rplace.innerHTML = html; rplace.dataset.h = html;
    document.getElementById('tok').onclick = () => { envoyer({ t: 'mur', cotes: T.cotes }); finTrace(); };
    document.getElementById('tclr').onclick = () => { T.pts = []; T.cotes = []; majTrace(); };
    document.getElementById('tno').onclick = finTrace;
  }
}
export function traceActif() { return !!(D && D.trace); }

function ecranVersMonde(sx, sy) { const z = ZOOM * .92; return { x: cam.x + (sx - VW / 2) / z, y: cam.y + (sy - VH / 2) / z }; }

function toucher(sx, sy) {
  const w = ecranVersMonde(sx, sy);
  if (D.trace) return;
  if (D.drapeauMode) { D.drapeauMode = false; envoyer({ t: 'drapeau', x: Math.round(w.x), y: Math.round(w.y) }); toast('Drapeau planté : ton armée y marche', 2); if (typeof snd === 'function') snd('c-cor', .5); return; }
  if (D.place) { const h = mondeVersHex(w.x, w.y); D.place.q = h.q; D.place.r = h.r; majPlacement(); return; }
  // un bâtiment sous le doigt ?
  const h = mondeVersHex(w.x, w.y + 40);
  for (const b of D.S.bat) {
    if (cases(b.type, b.q, b.r, b.rot).some(([q, r]) => q === h.q && r === h.r)) {
      if (b.j !== D.vous && !voitBat(b)) continue;
      menuBatiment(b.id); return;
    }
  }
  if (D.ui) fermerPanel();
}

// ---------------------------------------------------------------- dessin
function voitBat(b) {
  if (b.j === D.vous || !D.reglages.brouillard) return true;
  const c = centreBat(b), cx = Math.floor(c.x / 160), cy = Math.floor(c.y / 160);
  return !!(D.vu && D.vu[cy * D.fogCols + cx]);
}
export function sourcesVue() {
  const L = [];
  if (!D.S) return L;
  const nuit = nuitForce();
  for (const b of D.S.bat) if (b.j === D.vous && (b.niv > 0 || b.type === 'donjon')) { const c = centreBat(b); L.push([c.x, c.y, vueBat(b) * (1 - .35 * nuit)]); }
  return L;
}
export function nuitForce() {
  const x = (D.tt || 0) % CYCLE;
  if (x < JOUR - 12) return x < 8 ? 1 - x / 8 : 0;   // l'aube
  if (x < JOUR) return (x - (JOUR - 12)) / 12;      // le crépuscule
  return 1;
}

export function avancer(dt) {
  if (!D.S) return;
  D.tt += dt;
  for (const v of D.vil.values()) {
    const age = Math.min(.25, (performance.now() - (v.t0 || 0)) / 1000), mv = v.etat === 1;
    const tx = v.sx + (mv ? (v.vx || 0) * age : 0), ty = v.sy + (mv ? (v.vy || 0) * age : 0);
    if (Math.hypot(tx - v.x, ty - v.y) > 400) { v.x = tx; v.y = ty; }
    const k = Math.min(1, dt * 12); v.x += (tx - v.x) * k; v.y += (ty - v.y) * k; v.animT += dt;
  }
  if (D.uni) for (const u of D.uni.values()) {
    const age = Math.min(.25, (performance.now() - (u.t0 || 0)) / 1000), mv = u.etat === 1;
    const tx = u.sx + (mv ? (u.vx || 0) * age : 0), ty = u.sy + (mv ? (u.vy || 0) * age : 0);
    if (Math.hypot(tx - u.x, ty - u.y) > 400) { u.x = tx; u.y = ty; }
    const k = Math.min(1, dt * 12); u.x += (tx - u.x) * k; u.y += (ty - u.y) * k; u.animT += dt;
  }
  if (D.fleches) { D.fleches.forEach(f => f.t += dt / .35); D.fleches = D.fleches.filter(f => f.t < 1); }
  for (const o of D.arbres) if (o.shake > 0) o.shake -= dt;
  for (const o of D.rochers) if (o.shake > 0) o.shake -= dt;
  for (const o of D.filons) if (o.shake > 0) o.shake -= dt;
  majJour();
  if ((D.hudT = (D.hudT || 0) + dt) > .25) { D.hudT = 0; majHud(); majObjectif(); if (D.ui === 'bat' || D.ui === 'vil') rafraichirPanel(); }
}

const PORTE_ICO = [null, 'buche', 'pierre', 'piece'];
function dessinerVil(v, col) {
  shadow(v.x, v.y, 40);
  ctx.save(); ctx.globalAlpha = .5; ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(v.x, v.y + 2, 22, 8, 0, 0, 7); ctx.stroke(); ctx.restore();
  const o = { skin: v.skin, dir: v.dir };
  if (v.etat === 2) { const side = [0, 1, 1, 1, 0, -1, -1, -1][v.dir || 0] || 1; drawVil(o, 'repos', 0, v.x, v.y, .86, Math.max(0, Math.sin(v.animT * 8.6)) * .2 * side - .04 * side); }
  else if (v.etat === 1) drawVil(o, 'marche', Math.floor(v.animT * 10), v.x, v.y, .86);
  else drawVil(o, 'repos', reposFrame(v.animT), v.x, v.y, .86);
  if (v.porte && PORTE_ICO[v.porte]) drawStatic(PORTE_ICO[v.porte], v.x + 4, v.y - 112, v.porte === 3 ? 26 : 34, { foot: .5 });
}

function dessinerBat(b, col) {
  const B = BAT[b.type], c = centreBat(b);
  const lvl = Math.max(0, b.niv - 1), w = B.w[lvl];
  ctx.save(); ctx.globalAlpha = .3; ctx.fillStyle = col;
  for (const [q, r] of cases(b.type, b.q, b.r, b.rot)) { const k = coinsHex(q, r); ctx.beginPath(); k.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  if (b.type === 'donjon') return; // le donjon est dessiné avec le camp
  if (!B.socle || b.niv === 0) shadow(c.x, c.y, w * .7);
  if (b.niv === 0) drawStatic('chantier', c.x, c.y + 20, Math.min(240, w * .9), { a: .95 });
  else if (B.socle) drawStatic(B.img[lvl], c.x, c.y + 80, w, { foot: .985 });
  else drawStatic(B.img[lvl], c.x, c.y + 30, w);
  if (b.ch != null && b.niv > 0) drawStatic('chantier', c.x + w * .28, c.y + 30, 110);
  if (b.ch != null && b.chT) bar(c.x, c.y - (b.niv ? w * .75 : 170), 70, 1 - b.ch / b.chT, '#F0A25A');
  if (b.type === 'tour' && b.niv >= 2) {
    const p = D.joueurs[b.j], sh = 'duel/troupe-archer-' + (p ? HEROS[p.heros].teinte : 'bleu'), top = c.y + 30 - w * (b.niv === 2 ? .93 : 1.0);
    if (IMG[sh] && IMG[sh].width) for (let k = 0; k < (b.arch || 1); k++) drawCell(sh, 0, 0, c.x + (k ? 22 : (b.arch > 1 ? -18 : 0)), top, .5);
    else charge(sh);
  }
  if (b.niv > 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(c.x - w * .35, c.y - 40); ctx.lineTo(c.x - w * .35, c.y - 84); ctx.lineTo(c.x - w * .35 + 30, c.y - 74); ctx.lineTo(c.x - w * .35, c.y - 64); ctx.fill(); }
}

// ---------------------------------------------------------------- remparts
// Une toile par orientation et par état, dessinée une fois : des pieux debout plantés le long du côté,
// des traverses dans la pente, et pour les portes les battants de face ou en biais.
const toiles = new Map(), K = 2, SW = 24, SH = SW * 219 / 64;
function toile(c, kind) {
  const cle = c + kind; if (toiles.has(cle)) return toiles.get(cle);
  const [A0, B0] = bouts(0, 0, c), M = { x: (A0.x + B0.x) / 2, y: (A0.y + B0.y) / 2 };
  const A = { x: A0.x - M.x, y: A0.y - M.y }, B = { x: B0.x - M.x, y: B0.y - M.y };
  const ox = Math.min(A.x, B.x) - 46, oy = Math.min(A.y, B.y) - 150, W = Math.abs(A.x - B.x) + 92, H = Math.abs(A.y - B.y) + 170;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(W * K); cv.height = Math.ceil(H * K);
  const g = cv.getContext('2d'); g.scale(K, K); g.translate(-ox, -oy);
  const at = t => ({ x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t });
  const img = n => IMG['duel/' + n] && IMG['duel/' + n].width ? IMG['duel/' + n] : null;
  const face = c === 1, pieu = img('pieu');
  const pieux = (t0, t1, n) => {
    if (!pieu) return;
    const L = []; for (let i = 0; i <= n; i++) L.push({ ...at(t0 + (t1 - t0) * i / n), i });
    L.sort((p, q) => p.y - q.y).forEach(p => { g.save(); g.translate(p.x, p.y + 3); if (p.i % 2) g.scale(-1, 1); g.drawImage(pieu, -SW / 2, -SH, SW, SH); g.restore(); });
    // traverses : deux bandes de bois cloutées qui suivent la pente
    const a = at(t0), b = at(t1);
    for (const hh of [SH * .6, SH * .2]) {
      g.lineCap = 'round';
      g.strokeStyle = '#5A2E14'; g.lineWidth = 8; g.beginPath(); g.moveTo(a.x, a.y - hh + 1); g.lineTo(b.x, b.y - hh + 1); g.stroke();
      g.strokeStyle = '#9A5528'; g.lineWidth = 6; g.beginPath(); g.moveTo(a.x, a.y - hh); g.lineTo(b.x, b.y - hh); g.stroke();
      g.strokeStyle = 'rgba(214,140,80,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a.x, a.y - hh - 2); g.lineTo(b.x, b.y - hh - 2); g.stroke();
      for (let i = 0; i <= n; i++) { const p = at(t0 + (t1 - t0) * i / n); g.fillStyle = '#E8B33A'; g.beginPath(); g.arc(p.x, p.y - hh, 1.9, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,180,.9)'; g.beginPath(); g.arc(p.x - .5, p.y - hh - .6, .7, 0, 7); g.fill(); }
    }
  };
  if (kind === 'mur') pieux(0, 1, face ? 5 : 4);
  else if (face) {
    const pf = img('porte-face'); const k = (Math.abs(B.x - A.x) + 18) / 407;
    if (kind === 'ferme' && pf) g.drawImage(pf, -pf.width * k / 2, -340 * k + 4, pf.width * k, 340 * k);
    else { const og = img('porte-ouverte-g'), od = img('porte-ouverte-d'); const xa = Math.min(A.x, B.x) - 9, xb = Math.max(A.x, B.x) + 9;
      if (og) g.drawImage(og, xa, -343 * k + 4, 125 * k, 343 * k); if (od) g.drawImage(od, xb - 125 * k, -342 * k + 4, 125 * k, 342 * k); }
  } else {
    // porte vue en biais : deux poteaux à torche, et les battants planche par planche
    const po = img('poteau-torche'), ba = img('battants'), k = 141 / 407;
    const poteau = p => { if (po) g.drawImage(po, p.x - 30 * k, p.y - 340 * k + 4, 60 * k, 340 * k); };
    const [ar, av] = A.y < B.y ? [0, 1] : [1, 0];
    poteau(at(ar));
    if (kind === 'ferme' && ba) { const m = 10, cw = ba.width / m; const L = []; for (let i = 0; i < m; i++) L.push({ i, ...at(.1 + .8 * (i + .5) / m) }); L.sort((p, q) => p.y - q.y).forEach(p => g.drawImage(ba, p.i * cw, 0, cw, ba.height, p.x - cw * k * .6, p.y - ba.height * k + 2, cw * k * 1.2, ba.height * k)); }
    poteau(at(av));
  }
  const o = { cv, ox, oy, W, H }; if (pieu) toiles.set(cle, o); return o;
}
function dessinerMur(w) {
  const M = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 };
  let kind = 'mur';
  if (w.porte) { const amis = [D.h[w.j], ...[...D.vil.values()].filter(v => v.j === w.j)]; kind = amis.some(u => u && Math.hypot(u.x - M.x, u.y - M.y) < 150) ? 'ouverte' : 'ferme'; }
  if (w.porte && w.ouv !== (kind === 'ouverte')) { if (w.ouv != null && typeof snd === 'function') snd(kind === 'ouverte' ? 'porte-ouvre' : 'porte-ferme', .4, M.x, M.y); w.ouv = kind === 'ouverte'; }
  const t = toile(w.c, kind);
  ctx.save(); if (w.niv < 1) ctx.globalAlpha = .42;
  ctx.drawImage(t.cv, M.x + t.ox, M.y + t.oy, t.W, t.H); ctx.restore();
  if (w.niv >= 1 && w.pv < (w.porte ? MUR.pvPorte : MUR.pv)) bar(M.x, M.y - SH - 14, 50, w.pv / (w.porte ? MUR.pvPorte : MUR.pv), '#E8B33A');
}
// le tracé en cours : vert (ou rouge s'il est gêné), portes marquées
export function dessinerTrace() {
  const T = D && D.trace; if (!T) return;
  const P = portesAuto(T.cotes.length);
  ctx.save(); ctx.lineCap = 'round';
  T.cotes.forEach(([q, r, c], i) => {
    const [a, b] = bouts(q, r, c), ok = coteLibre(D.S, D.carte, D.vous, q, r, c);
    ctx.strokeStyle = ok ? 'rgba(80,220,110,.9)' : 'rgba(235,70,60,.95)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    if (P.includes(i)) { ctx.fillStyle = '#FFE2A8'; ctx.strokeStyle = '#231A36'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc((a.x + b.x) / 2, (a.y + b.y) / 2, 13, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#231A36'; ctx.font = 'bold 15px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('P', (a.x + b.x) / 2, (a.y + b.y) / 2 + 5); }
  });
  for (const p of T.pts) { ctx.fillStyle = '#F7EFDF'; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, 7); ctx.fill(); }
  ctx.restore();
}

function dessinerUnite(u) {
  const p = D.joueurs[u.j], teinte = p ? HEROS[p.heros].teinte : null;
  const sh = u.type === 'pillard' ? 'sergent' : 'duel/troupe-' + u.type + '-' + (teinte || 'rouge');
  if (!IMG[sh]) charge(sh);
  shadow(u.x, u.y, 36);
  if (u.j >= 0) { ctx.save(); ctx.globalAlpha = .5; ctx.strokeStyle = HEROS[p.heros].couleur; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(u.x, u.y + 2, 20, 8, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  const fr = u.etat === 1 ? [1, 2, 3, 4, 5, 6][Math.floor(u.animT * 12) % 6] : 0, lunge = u.etat === 2 ? Math.max(0, Math.sin(u.animT * 9)) * 6 : 0;
  drawCell(sh, u.dir || 0, fr, u.x, u.y - lunge, u.type === 'pillard' ? .78 : .74);
  if (u.pv < 100) bar(u.x, u.y - 92, 40, u.pv / 100, u.j === D.vous ? '#7BC86C' : '#E8573E');
}
export function dessinerFleches() {
  if (!D || !D.fleches) return;
  ctx.save(); ctx.strokeStyle = '#3A2A1A'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const f of D.fleches) {
    const t = f.t, x = f.a[0] + (f.b[0] - f.a[0]) * t, y = f.a[1] + (f.b[1] - f.a[1]) * t - Math.sin(t * Math.PI) * 60;
    const ang = Math.atan2(f.b[1] - f.a[1] - Math.cos(t * Math.PI) * 60 * Math.PI, f.b[0] - f.a[0]);
    ctx.beginPath(); ctx.moveTo(x - Math.cos(ang) * 14, y - Math.sin(ang) * 14); ctx.lineTo(x + Math.cos(ang) * 14, y + Math.sin(ang) * 14); ctx.stroke();
  }
  ctx.restore();
}

export function listeDessin(L, vis, voit) {
  if (!D.S) return;
  if (D.uni) for (const u of D.uni.values()) { if (!vis(u.x, u.y)) continue; if (u.j !== D.vous && !voit(u.x, u.y)) continue; L.push([u.y, () => dessinerUnite(u)]); }
  const me = D.h[D.vous]; if (me && me.drapeau && vis(me.drapeau.x, me.drapeau.y)) { const f = me.drapeau, n = 'duel/banniere-' + D.joueurs[D.vous].heros; L.push([f.y, () => { shadow(f.x, f.y, 30); if (IMG[n] && IMG[n].width) drawStatic(n, f.x, f.y + 4, 70); }]); }
  for (const w of D.S.murs || []) {
    const mx = (w.a.x + w.b.x) / 2, my = (w.a.y + w.b.y) / 2; if (!vis(mx, my)) continue;
    if (w.j !== D.vous && !voit(mx, my)) continue;
    L.push([my + 2, () => dessinerMur(w)]);
  }
  for (const b of D.S.bat) {
    const c = centreBat(b); if (!vis(c.x, c.y)) continue;
    if (!voitBat(b)) continue;
    const p = D.joueurs[b.j]; const col = p ? HEROS[p.heros].couleur : '#ccc';
    L.push([c.y, () => dessinerBat(b, col)]);
  }
  for (const v of D.vil.values()) {
    if (!vis(v.x, v.y)) continue;
    if (v.j !== D.vous && !voit(v.x, v.y)) continue;
    const p = D.joueurs[v.j]; const col = p ? HEROS[p.heros].couleur : '#ccc';
    L.push([v.y, () => dessinerVil(v, col)]);
  }
}

export function niveauDonjon(j) { const d = D.S && donjonDe(D.S, j); return d ? d.niv : 1; }

// grille d'hexagones pendant le placement (au sol, sous le décor)
export function dessinerGrille(vx0, vy0, vx1, vy1) {
  const P = D.place || (D.trace && { type: 'maison', rot: 0, q: null, r: null }); if (!P || !D.S) return;
  const me = D.h[D.vous]; const ctr = P.q != null ? hexVersMonde(P.q, P.r) : me ? { x: me.x, y: me.y } : { x: cam.x, y: cam.y };
  const h0 = mondeVersHex(ctr.x, ctr.y), R = 7;
  const cle = [h0.q, h0.r, P.type, P.q, P.r, P.rot, D.S.bat.length, Math.floor(D.tt * 2)].join(',');
  if (!D.gc || D.gc.cle !== cle) D.gc = { cle, m: new Map() };
  const libreEn = (q, r) => { const k = q + ',' + r; if (!D.gc.m.has(k)) D.gc.m.set(k, placementOk(D.S, D.carte, D.vous, 'maison', q, r, 0)[0]); return D.gc.m.get(k); };
  const pied = P.q != null ? cases(P.type, P.q, P.r, P.rot) : [];
  const okPied = P.q != null ? placementOk(D.S, D.carte, D.vous, P.type, P.q, P.r, P.rot) : [];
  ctx.save(); ctx.lineWidth = 2.5;
  for (let dq = -R; dq <= R; dq++) for (let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++) {
    const q = h0.q + dq, r = h0.r + dr;
    const c = hexVersMonde(q, r); if (c.x < vx0 - 200 || c.x > vx1 + 200 || c.y < vy0 - 100 || c.y > vy1 + 100) continue;
    const k = pied.findIndex(([a, b]) => a === q && b === r);
    const libre = k >= 0 ? okPied[k] : libreEn(q, r);
    const pts = coinsHex(q, r);
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
    const fade = Math.max(.25, 1 - Math.hypot(dq, dr + dq / 2) / (R + 1));
    if (k >= 0) { ctx.fillStyle = libre ? 'rgba(80,220,110,.55)' : 'rgba(235,70,60,.6)'; ctx.fill(); ctx.strokeStyle = libre ? 'rgba(220,255,220,.95)' : 'rgba(255,210,200,.95)'; ctx.stroke(); }
    else { ctx.fillStyle = libre ? `rgba(80,220,110,${.13 * fade})` : `rgba(235,70,60,${.16 * fade})`; ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${.35 * fade})`; ctx.stroke(); }
  }
  ctx.restore();
}

// fantôme du bâtiment à poser (au-dessus du décor)
export function dessinerFantome() {
  const P = D.place; if (!P || P.q == null) return;
  const b = { type: P.type, q: P.q, r: P.r, rot: P.rot, niv: 1 }, c = centreBat(b), B = BAT[P.type];
  ctx.save(); ctx.globalAlpha = .6; drawStatic(B.img[0], c.x, c.y + (B.socle ? 80 : 30), B.w[0], B.socle ? { foot: .985 } : {}); ctx.restore();
}

// la nuit : obscurité bleutée, éclairée autour du héros, des feux et des maisons
let nuitC = null;
export function dessinerNuit() {
  const f = nuitForce(); if (f <= 0.01 || !D.S) return;
  if (!nuitC) nuitC = document.createElement('canvas');
  if (nuitC.width !== Math.ceil(VW / 2) || nuitC.height !== Math.ceil(VH / 2)) { nuitC.width = Math.ceil(VW / 2); nuitC.height = Math.ceil(VH / 2); }
  const n = nuitC.getContext('2d'), z = ZOOM * .92, s = .5;
  n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, nuitC.width, nuitC.height);
  n.fillStyle = `rgba(16,18,52,${.62 * f})`; n.fillRect(0, 0, nuitC.width, nuitC.height);
  n.globalCompositeOperation = 'destination-out';
  const trou = (x, y, r) => { const sx = ((x - cam.x) * z + VW / 2) * s, sy = ((y - cam.y) * z + VH / 2) * s, rr = r * z * s; const g = n.createRadialGradient(sx, sy, 0, sx, sy, rr); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = g; n.beginPath(); n.arc(sx, sy, rr, 0, 7); n.fill(); };
  const me = D.h[D.vous]; if (me) trou(me.x, me.y - 40, 420);
  D.carte.camps.forEach(c => trou(c.x + 150, c.y + 100, 380));
  for (const b of D.S.bat) if (b.niv > 0 && b.type !== 'donjon' && (b.j === D.vous || voitBat(b))) { const c = centreBat(b); trou(c.x, c.y, 260); }
  ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.drawImage(nuitC, 0, 0, VW, VH); ctx.restore();
}

export function miniCarte(m, ox, oy, sc) {
  if (!D.S) return;
  for (const b of D.S.bat) {
    if (b.type === 'donjon' || !voitBat(b)) continue;
    const p = D.joueurs[b.j]; if (!p) continue; const c = centreBat(b);
    m.fillStyle = HEROS[p.heros].couleur; m.fillRect(ox + c.x * sc - 3, oy + c.y * sc - 3, 6, 6);
  }
}
