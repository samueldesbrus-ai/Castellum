// Ex Ruinis — duel, étape 2 côté navigateur : ressources, villageois, construction sur hexagones, jour et nuit.
import { HEROS } from './monde.js';
import { BAT, CONSTRUCTIBLES, STOCK, CYCLE, JOUR, NUIT, VIL_COUT, hexVersMonde, mondeVersHex, coinsHex, cases, centreBat, placementOk, coutPour, peutPayer, capacite, population, impotDe, donjonDe, phaseDuJour, grilleAvecBat } from './regles.js';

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
.rpanel .ligne{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0;font-size:16px}
.rpanel .pm{display:flex;align-items:center;gap:8px}.rpanel .pm button{width:40px;height:40px;border-radius:12px;border:0;background:#45386A;color:#F7EFDF;font-size:22px;font-weight:700;cursor:pointer}
.rpanel .pm b{min-width:26px;text-align:center;font-size:20px}
.rpanel .act{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.rpanel .act .btn{margin:0;font-size:16px;padding:9px 16px}
.rpanel .act .btn.sec{background:#45386A;color:#F7EFDF}
.rpanel .barre{height:8px;border-radius:4px;background:#45386A;overflow:hidden;margin:6px 0}.rpanel .barre i{display:block;height:100%;background:#F0A25A}
#rplace{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 14px);display:flex;gap:8px;z-index:7;flex-wrap:wrap;justify-content:center;width:min(560px,96vw)}
#rplace .btn{margin:0;font-size:16px;padding:10px 16px}#rplace .btn.sec{background:#45386A;color:#F7EFDF}
#rplace .cout{display:inline-flex;gap:6px;margin-left:6px}#rplace .cout span{display:inline-flex;align-items:center;gap:3px}#rplace .cout img{width:18px;height:18px}#rplace .cout .manque{color:#B3261E}
#rplace .aide{width:100%;text-align:center;background:rgba(35,26,54,.88);border-radius:12px;padding:6px 10px;font-size:14px}
`;
document.head.appendChild(css);

const mk = (html, id, cls) => { const e = document.createElement('div'); if (id) e.id = id; if (cls) e.className = cls; e.innerHTML = html; e.classList.add('hidden'); document.body.appendChild(e); return e; };
const rhud = mk('', 'rhud');
const rjour = mk('', 'rjour', 'chip');
const rbar = mk('<button class="btn" id="rcons">🔨 Construire</button><button class="btn sec" id="rvil">👥 Villageois</button>', 'rbar');
const panel = mk('', null, 'rpanel');
const rplace = mk('', 'rplace');

function coutHtml(c, res) {
  if (!c) return '';
  return '<span class="cout">' + Object.entries(c).map(([k, v]) => `<span class="${(res[k] || 0) < v ? 'manque' : ''}"><img src="${ICO[k]}" alt="">${v}</span>`).join('') + '</span>';
}
function moi() { return D.joueurs[D.vous]; }
function monHeros() { return moi() ? moi().heros : 'prince'; }
function mesRes() { return (D.S && D.S.res[D.vous]) || { bois: 0, pierre: 0, or: 0 }; }

export function initRoyaume(etat, envoi) {
  D = etat; envoyer = envoi;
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
  [rhud, rjour, rbar].forEach(e => e.classList.toggle('hidden', !on));
  if (!on) { fermerPanel(); finPlacement(); }
}

// ---------------------------------------------------------------- messages du serveur
function applique(S, eco) {
  S.res = eco.res; S.rep = eco.rep; S.form = eco.form;
  const avant = S.bat ? S.bat.length : -1;
  S.bat = eco.bat;
  if (S.bat.length !== avant) D.grille = grilleAvecBat(S, D.carte);
}
export function recevoirInit(m) {
  const S = D.S = { noeuds: { a: D.carte.arbres.map(() => STOCK.bois), r: D.carte.rochers.map(() => STOCK.pierre), f: D.carte.filons.map(() => STOCK.or) } };
  applique(S, m.eco);
  noeuds(m.n || []);
  D.vil = new Map(); villageois(m.v || [], true);
  D.tt = m.tt || 0;
}
export function recevoirEco(m) { if (!D.S) return; applique(D.S, m); noeuds(m.n || []); majHud(); if (D.ui) rafraichirPanel(); }
export function recevoirEtat(m) { if (m.v) villageois(m.v, false); if (m.tt != null) D.tt = m.tt; }
export function recevoirEvt(m) {
  const mien = m.j === D.vous;
  if (m.t === 'impot' && mien) { toast('L\'aube se lève : +' + m.n + ' or d\'impôt', 2.6); if (typeof snd === 'function') snd('bourse', .6); }
  if (m.t === 'fini' && mien) toast(BAT[m.type].nom + (m.niv > 1 ? ' niveau ' + m.niv : '') + ' terminé' + (BAT[m.type].nom.endsWith('e') && m.type !== 'atelier' ? 'e' : ''), 2.2);
  if (m.t === 'vil' && mien) toast('Un nouveau villageois rejoint ton royaume', 2.2);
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
    v.sx = x; v.sy = y; v.dir = dir; v.etat = etat; v.porte = porte;
    if (force) { v.x = x; v.y = y; }
  }
  for (const id of [...D.vil.keys()]) if (!vus.has(id)) D.vil.delete(id);
}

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
function ouvrirPanel(html, ui) { panel.innerHTML = html; panel.classList.remove('hidden'); D.ui = ui; }
function rafraichirPanel() { if (D.ui === 'vil') menuVillageois(); else if (D.ui === 'bat' && D.sel) menuBatiment(D.sel); else if (D.ui === 'cons') menuConstruire(); }

function menuConstruire() {
  finPlacement();
  const r = mesRes(), dj = donjonDe(D.S, D.vous);
  let h = '<h3>Construire</h3><p>Choisis un bâtiment, puis touche la carte pour le placer.</p>';
  for (const t of CONSTRUCTIBLES) {
    const B = BAT[t], c = coutPour(t, 0, monHeros());
    h += `<button class="bl" data-t="${t}"><img src="a/${B.img[0]}.webp" alt=""><span><b>${B.nom}</b><small>${B.texte} · ${B.forme.length} hexagone${B.forme.length > 1 ? 's' : ''}</small><br>${coutHtml(c, r)}</span></button>`;
  }
  h += `<p style="opacity:.7">Les palissades et la tour de guet arrivent bientôt. Ton donjon est niveau ${dj ? dj.niv : 1}.</p>`;
  ouvrirPanel(h, 'cons');
  panel.querySelectorAll('.bl').forEach(b => { b.onclick = () => debutPlacement(b.dataset.t); });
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
  let h = `<h3>${B.nom}${b.niv ? ' · niveau ' + b.niv : ''}</h3><p>${B.texte}</p>`;
  if (!mien) { h += `<p>Appartient à ${D.joueurs[b.j] ? D.joueurs[b.j].nom : 'l\'adversaire'}.</p>`; ouvrirPanel(h, 'bat'); return; }
  const n = B.niveaux[Math.max(0, b.niv - 1)];
  const eff = [];
  if (b.type === 'maison' && b.niv) eff.push(`impôt ${Math.round(n.impot * (monHeros() === 'duchesse' ? 1.2 : 1))} or à l'aube`, `loge ${n.loge}`);
  if (n.charge && b.niv) eff.push(`chaque villageois porte ${n.charge}`);
  if (b.type === 'donjon') eff.push(`loge ${n.loge}`, `impôt total ${impotDe(D.S, D.vous, monHeros())} or à l'aube`);
  if (eff.length) h += `<p>${eff.join(' · ')}</p>`;
  if (b.ch != null) {
    const p = b.chT ? 1 - b.ch / b.chT : 0;
    h += `<p>${b.niv ? 'Amélioration' : 'Construction'} en cours : ${Math.ceil(b.ch)} s (un villageois y travaille)</p><div class="barre"><i style="width:${Math.round(p * 100)}%"></i></div>`;
  } else if (b.niv < max) {
    const c = coutPour(b.type, b.niv, monHeros()), N = B.niveaux[b.niv];
    const bloque = b.type !== 'donjon' && b.niv >= dj.niv;
    const plus = b.type === 'maison' ? `impôt ${N.impot}, loge ${N.loge}` : N.charge ? `porte ${N.charge}` : b.type === 'donjon' ? `plafond des bâtiments niveau ${b.niv + 1}, loge ${N.loge}` : '';
    h += `<p>Niveau ${b.niv + 1} : ${plus} · ${N.t} s de chantier</p>`;
    h += `<div class="act"><button class="btn" id="ramel" ${bloque || !peutPayer(r, c) ? 'disabled' : ''}>Améliorer ${coutHtml(c, r)}</button></div>`;
    if (bloque) h += '<p>Améliore d\'abord ton donjon pour aller plus haut.</p>';
  } else h += '<p>Niveau maximum.</p>';
  if (b.type === 'donjon') h += `<div class="act"><button class="btn sec" id="rbvil">👥 Villageois</button></div>`;
  ouvrirPanel(h, 'bat');
  const a = document.getElementById('ramel'); if (a) a.onclick = () => envoyer({ t: 'amel', id: b.id });
  const v = document.getElementById('rbvil'); if (v) v.onclick = () => menuVillageois();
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

function ecranVersMonde(sx, sy) { const z = ZOOM * .92; return { x: cam.x + (sx - VW / 2) / z, y: cam.y + (sy - VH / 2) / z }; }

function toucher(sx, sy) {
  const w = ecranVersMonde(sx, sy);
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
  for (const b of D.S.bat) if (b.j === D.vous && (b.niv > 0 || b.type === 'donjon')) { const c = centreBat(b); L.push([c.x, c.y, BAT[b.type].vue * (1 - .35 * nuit)]); }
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
    const k = Math.min(1, dt * 8);
    if (Math.hypot(v.sx - v.x, v.sy - v.y) > 400) { v.x = v.sx; v.y = v.sy; }
    v.x += (v.sx - v.x) * k; v.y += (v.sy - v.y) * k; v.animT += dt;
  }
  for (const o of D.arbres) if (o.shake > 0) o.shake -= dt;
  for (const o of D.rochers) if (o.shake > 0) o.shake -= dt;
  for (const o of D.filons) if (o.shake > 0) o.shake -= dt;
  majJour();
  if ((D.hudT = (D.hudT || 0) + dt) > .25) { D.hudT = 0; majHud(); if (D.ui === 'bat' || D.ui === 'vil') rafraichirPanel(); }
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
  shadow(c.x, c.y, w * .7);
  if (b.niv === 0) drawStatic('chantier', c.x, c.y + 20, Math.min(240, w * .9), { a: .95 });
  else drawStatic(B.img[lvl], c.x, c.y + 24, w);
  if (b.ch != null && b.niv > 0) drawStatic('chantier', c.x + w * .28, c.y + 30, 110);
  if (b.ch != null && b.chT) bar(c.x, c.y - (b.niv ? w * .75 : 170), 70, 1 - b.ch / b.chT, '#F0A25A');
  if (b.niv > 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(c.x - w * .35, c.y - 40); ctx.lineTo(c.x - w * .35, c.y - 84); ctx.lineTo(c.x - w * .35 + 30, c.y - 74); ctx.lineTo(c.x - w * .35, c.y - 64); ctx.fill(); }
}

export function listeDessin(L, vis, voit) {
  if (!D.S) return;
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
  const P = D.place; if (!P || !D.S) return;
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
  ctx.save(); ctx.globalAlpha = .6; drawStatic(B.img[0], c.x, c.y + 24, B.w[0]); ctx.restore();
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
