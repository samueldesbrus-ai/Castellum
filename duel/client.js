// Ex Ruinis — duel : salon, connexion au serveur et affichage de la partie à deux.
// S'appuie sur les outils de dessin du jeu solo (IMG, drawStatic, drawTree, drawCell, cam, ZOOM…).
import { HEROS, ORDRE_HEROS, TAILLES, VERSION, genCarte, grilleCollisions, pasHeros, codeValide, nouveauCode } from './monde.js';
import { BAT, capHeros } from './regles.js';
import { socketLocal } from './local.js';
import { montrerCarte, initRoyaume, montrerUI, recevoirInit, recevoirEco, recevoirEtat, recevoirEvt, recevoirChat, avancer, listeDessin, dessinerChamps, dessinerGrille, dessinerFantome, dessinerTrace, dessinerFleches, dessinerNuit, sourcesVue, nuitForce, miniCarte, niveauDonjon, traceActif, fermerPanneau } from './royaume.js';
import { repousseMurs, donjonDe, centreBat, phaseDuJour } from './regles.js';
import { socketCampagne, infoCampagne, aubeDispo, effaceCampagne } from './campagne.js';
import { initRecit, recevoirCampagne, borne, dessinerLimite, avancerCampagne, dessinCampagne, imageDonjon, positionDonjon, pontCasse, feuAllume, pause as pauseCampagne, brancherUI, fermerTout, nomChapitre, texteObjectif, panneauObjectifs, prochaineAttaque } from './recit.js';

const Q = new URLSearchParams(location.search);
const SERVEUR = Q.get('serveur') || (/^(localhost|127\.)/.test(location.hostname) ? 'http://127.0.0.1:8787' : 'https://ex-ruinis.samuel-desbrus.workers.dev');
const WS = SERVEUR.replace(/^http/, 'ws');
// fréquentation anonyme (voir /stats sur le serveur) : un identifiant tiré au hasard, gardé sur l'appareil
export function signal(e, extra) {
  try {
    if (Q.has('bot') || window.DUEL_BOT || /^(localhost|127\.)/.test(location.hostname)) return;
    let id = localStorage.getItem('exr-id'); if (!id) { id = Math.random().toString(36).slice(2, 12); localStorage.setItem('exr-id', id); }
    navigator.sendBeacon(SERVEUR + '/stats/evt', JSON.stringify({ id, e, nom: memo.get('nom', ''), ...(extra || {}) }));
  } catch (x) {}
}
try { if (!sessionStorage.getItem('exr-vu')) { sessionStorage.setItem('exr-vu', '1'); setTimeout(() => signal('visite'), 1500); } } catch (x) {}
window.EXR_SIGNAL = signal;
const LIEN = location.origin + location.pathname;
const LOCAL0 = Q.has('bot') || !!window.DUEL_BOT; let LOCAL = LOCAL0; // duel hors ligne contre un bot (aussi : « S'entraîner contre un bot »)

const memo = {
  get(k, d) { try { const v = localStorage.getItem('exruinis-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('exruinis-' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem('exruinis-' + k); } catch (e) {} },
};
let MON_ID = memo.get('id', null);
if (!MON_ID) { MON_ID = 'j' + Math.random().toString(36).slice(2, 12); memo.set('id', MON_ID); }

// feuilles du héros teintées à la couleur de chaque héros
ORDRE_HEROS.forEach(h => { SHEETS['duel/heros-' + h + '-a'] = 7; SHEETS['duel/heros-' + h + '-b'] = 7; });
const chargees = {};
function chargeHeros(h) {
  return Promise.all(['heros-' + h + '-a', 'heros-' + h + '-b', 'banniere-' + h].map(b => {
    const n = 'duel/' + b; if (chargees[n]) return chargees[n];
    return chargees[n] = new Promise(r => { const i = new Image(); i.onload = () => { IMG[n] = i; r(); }; i.onerror = r; i.src = 'a/' + n + '.webp'; });
  }));
}
// la planche du héros selon le niveau de son donjon (3 stades), course (a) ou actions (b)
const charge1 = n => { if (IMG[n]) return; IMG[n] = { width: 0 }; const i = new Image(); i.onload = () => { IMG[n] = i; }; i.src = 'a/' + n + '.webp'; };
const feuille = (h, j, b) => {
  const nv = j != null ? niveauDonjon(j) : 1;
  const L = h === 'prince' ? ['prince' + nv + (b ? 'b' : ''), 'prince1' + (b ? 'b' : ''), 'duel/heros-prince-' + (b ? 'b' : 'a')]
    : h === 'corvin' ? ['corvin'] : [nv >= 2 ? `duel/heros-${h}-${nv}-${b ? 'b' : 'a'}` : null, 'duel/heros-' + h + '-' + (b ? 'b' : 'a')];
  for (const n of L) { if (!n) continue; if (!IMG[n]) charge1(n); if (IMG[n] && IMG[n].width) return n; }
  return b ? null : 'seigneur';
};
// lignes d'actions : les planches du pack (stades 2-3 et prince) ont l'arc en 0-1, l'épée en 2-3, la hache en 4-5 ; les premières l'arc en 0-2, la hache en 3-5
const ACTIONS = n => /^prince\db$|-[23]-b$/.test(n) ? { tir: [0, 1], frappe: [2, 3], hache: [4, 5, 5, 4] } : { tir: [0, 1, 2], frappe: [0, 1, 2], hache: [3, 4, 4, 5] };
const blason = (h, t = 20) => `<img src="a/duel/blason-${h}.webp" alt="" style="width:${t}px;height:${t}px;vertical-align:middle;margin-right:5px">`;

// ---------------------------------------------------------------- salon
const css = document.createElement('style');
css.textContent = `
#duel{z-index:20;overflow-y:auto;justify-content:flex-start;padding:calc(env(safe-area-inset-top) + 18px) 14px 24px}
#duel .box{width:min(560px,100%);margin:auto 0}
#duel h2{margin:0 0 6px;font-size:30px;color:#FFE2A8}
#duel .sous{font-size:15px;color:#D9CCE8;margin:0 0 10px}
#duel .ligne{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:10px 0}
#duel .heros{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:10px 0}
#duel .h{background:#2E2448;border:3px solid transparent;border-radius:16px;padding:8px;cursor:pointer;display:flex;gap:8px;align-items:center;text-align:left;color:#F7EFDF;font:inherit}
#duel .h img{width:58px;height:87px;object-fit:cover;border-radius:8px;flex:none;box-shadow:0 3px 8px rgba(0,0,0,.4)}
#duel .h b{display:block;font-size:15px}#duel .h small{font-size:12px;opacity:.85}
#duel .h.choisi{border-color:var(--c);background:#3A2E5C}
#duel .h:disabled{opacity:.35;cursor:not-allowed}
#duel .pill{background:#2E2448;color:#F7EFDF;border:2px solid #4B3D70;border-radius:20px;padding:7px 14px;font:inherit;font-size:15px;cursor:pointer}
#duel .pill.on{background:#F0A25A;color:#231A36;border-color:#F0A25A;font-weight:700}
#duel label.t{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#BFAEDB;margin-top:12px}
#duel input{font:inherit;font-size:20px;padding:9px 12px;border-radius:12px;border:2px solid #4B3D70;background:#1E1733;color:#F7EFDF;text-align:center;width:min(260px,100%)}
#duel input.code{font-size:34px;letter-spacing:.3em;text-transform:uppercase;width:200px}
#duel .btn2{font:inherit;font-size:16px;font-weight:700;background:#45386A;color:#F7EFDF;border:0;border-radius:14px;padding:10px 18px;cursor:pointer;margin-top:10px}
#duel .grandcode{font-size:56px;font-weight:800;letter-spacing:.25em;color:#FFE2A8;margin:4px 0}
#duel .err{color:#FF9C8A;min-height:20px;font-size:15px}
#duel .joueurs{margin:10px 0;font-size:16px}#duel .joueurs div{margin:4px 0}
.pastille{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px;vertical-align:middle}
#dhud{position:fixed;left:10px;top:calc(env(safe-area-inset-top) + 8px);display:flex;gap:6px;align-items:center;z-index:5}
#dhud .chip{gap:8px}
#dmini{position:fixed;left:auto;bottom:auto;right:10px;top:calc(env(safe-area-inset-top) + 8px);width:170px;height:auto;border-radius:12px;pointer-events:auto;cursor:pointer;z-index:5;transition:width .2s,height .2s,border-radius .2s}
#dmini.replie{width:52px!important;height:52px!important;border-radius:50%;object-fit:cover;border:2px solid rgba(255,226,168,.6);box-shadow:0 3px 8px rgba(0,0,0,.45)}
@media (max-width:600px){#dmini{width:120px;top:calc(env(safe-area-inset-top) + 100px)}}
`;
document.head.appendChild(css);

const el = document.createElement('div');
el.id = 'duel'; el.className = 'overlay hidden';
el.innerHTML = '<div class="box"></div>';
document.body.appendChild(el);
const box = el.querySelector('.box');

const hud = document.createElement('div');
hud.id = 'dhud'; hud.className = 'hidden';
hud.innerHTML = '<button class="hbtn" id="dquit" title="Quitter" style="width:auto;padding:0 12px;font-size:15px">✕</button><button class="hbtn" id="dpause" title="Pause" style="width:auto;padding:0 12px;font-size:15px;display:none">⏸</button><div class="chip" id="dinfo"></div>';
document.body.appendChild(hud);
const mini = document.createElement('canvas'); mini.id = 'dmini'; mini.width = 340; mini.height = 220; mini.className = 'hidden';
// la minicarte se replie en petite boussole ronde (repliée d'office sur téléphone) : un toucher l'ouvre ou la referme
{ let r = null; try { r = localStorage.getItem('exr-mini'); } catch (e) {} if (r === '1' || (r == null && innerWidth < 600)) mini.classList.add('replie'); }
mini.addEventListener('pointerdown', e => e.stopPropagation());
mini.addEventListener('click', e => { e.stopPropagation(); const on = mini.classList.toggle('replie'); try { localStorage.setItem('exr-mini', on ? '1' : '0'); } catch (x) {} });
document.body.appendChild(mini);

const choix = { nom: memo.get('nom', ''), heros: memo.get('heros', 'prince'), taille: 'moyenne', brouillard: true, pillards: true, riviere: true };

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function grilleHeros(pris = []) {
  const g = document.createElement('div'); g.className = 'heros';
  if (pris.includes(choix.heros)) choix.heros = ORDRE_HEROS.find(h => !pris.includes(h));
  ORDRE_HEROS.forEach(h => {
    const H = HEROS[h];
    const b = document.createElement('button'); b.className = 'h' + (choix.heros === h ? ' choisi' : ''); b.style.setProperty('--c', H.couleur);
    b.disabled = pris.includes(h);
    b.innerHTML = `<img src="a/duel/carte-${H.carte || h}.webp" alt=""><span><b style="color:${H.couleur}">${H.nom}</b><small>${pris.includes(h) ? 'Déjà pris' : H.atout}</small></span>`;
    b.onclick = () => { choix.heros = h; g.querySelectorAll('.h').forEach(x => x.classList.remove('choisi')); b.classList.add('choisi'); };
    g.appendChild(b);
  });
  return g;
}

function champNom() {
  const w = document.createElement('div');
  w.innerHTML = '<label class="t">Ton nom</label><input id="dnom" maxlength="18" placeholder="Ton prénom">';
  const i = w.querySelector('input'); i.value = choix.nom; i.oninput = () => { choix.nom = i.value; };
  return w;
}

function pills(titre, options, cle) {
  const w = document.createElement('div');
  w.innerHTML = `<label class="t">${titre}</label><div class="ligne"></div>`;
  const l = w.querySelector('.ligne');
  options.forEach(([v, txt]) => {
    const b = document.createElement('button'); b.className = 'pill' + (choix[cle] === v ? ' on' : ''); b.textContent = txt;
    b.onclick = () => { choix[cle] = v; l.querySelectorAll('.pill').forEach(x => x.classList.remove('on')); b.classList.add('on'); };
    l.appendChild(b);
  });
  return w;
}

function bouton(txt, fn, cls = 'btn') { const b = document.createElement('button'); b.className = cls; b.textContent = txt; b.onclick = fn; return b; }

function ouvrir() { el.classList.remove('hidden'); }
function fermer() { el.classList.add('hidden'); }

function ecranAccueil() {
  LOCAL = LOCAL0; // revenir à l'accueil du duel annule « S'entraîner contre un bot »
  if (LOCAL) {
    box.innerHTML = '<h2>⚔️ Duel contre un bot</h2><p class="sous">Pour tester le duel sans connexion : un adversaire automatique bâtit son royaume en face de toi.</p>';
    box.appendChild(bouton('Préparer le duel', ecranCreer)); box.appendChild(document.createElement('br'));
    box.appendChild(bouton('Retour', fermer, 'btn2')); ouvrir(); return;
  }
  box.innerHTML = '<h2>⚔️ Duel</h2><p class="sous">Deux héros face à face. On gagne en prenant le donjon de l\'autre.</p>';
  const der = memo.get('dernier', null);
  if (der && codeValide(der.code)) box.appendChild(bouton('Reprendre la partie ' + der.code, () => connecter(der.code, { reprise: true })));
  box.appendChild(document.createElement('br'));
  box.appendChild(bouton('Créer une partie', ecranCreer, der ? 'btn2' : 'btn'));
  box.appendChild(document.createElement('br'));
  box.appendChild(bouton('Rejoindre avec un code', () => ecranRejoindre(''), 'btn2'));
  box.appendChild(document.createElement('br'));
  box.appendChild(bouton('🤖 S\'entraîner contre un bot', () => { LOCAL = true; ecranCreer(); }, 'btn2'));
  box.appendChild(document.createElement('br'));
  box.appendChild(bouton('Retour', () => { fermer(); history.replaceState(null, '', LIEN); }, 'btn2'));
  ouvrir();
}

function ecranCreer() {
  box.innerHTML = '<h2>Créer une partie</h2><p class="sous">Choisis ton héros et les règles du duel.</p>';
  box.appendChild(champNom());
  box.appendChild(grilleHeros());
  box.appendChild(pills('Taille de la carte', Object.entries(TAILLES).map(([k, v]) => [k, v.nom]), 'taille'));
  box.appendChild(pills('Brouillard de guerre', [[true, 'Oui'], [false, 'Non']], 'brouillard'));
  box.appendChild(pills('Pillards (gardent les filons, raids certaines nuits)', [[false, 'Non'], [true, 'Oui']], 'pillards'));
  box.appendChild(pills('Rivière (on la passe aux ponts)', [[true, 'Oui'], [false, 'Non']], 'riviere'));
  const err = document.createElement('div'); err.className = 'err'; box.appendChild(err);
  box.appendChild(bouton(LOCAL ? 'Lancer contre le bot' : 'Créer la partie', () => { connecter(nouveauCode(), { creer: true }); }));
  box.appendChild(document.createElement('br'));
  box.appendChild(bouton('Retour', ecranAccueil, 'btn2'));
}

async function ecranRejoindre(code) {
  box.innerHTML = '<h2>Rejoindre</h2><p class="sous">Entre le code que ton adversaire t\'a envoyé.</p>';
  const w = document.createElement('div'); w.innerHTML = '<input class="code" maxlength="4" autocomplete="off" autocapitalize="characters">';
  const inp = w.querySelector('input'); inp.value = code || ''; box.appendChild(w);
  const err = document.createElement('div'); err.className = 'err'; box.appendChild(err);
  const suite = document.createElement('div'); box.appendChild(suite);
  const verifier = async () => {
    const c = inp.value.toUpperCase().replace(/[^A-Z]/g, '').replace(/[IO]/g, ''); inp.value = c;
    suite.innerHTML = ''; err.textContent = '';
    if (!codeValide(c)) { if (c.length === 4) err.textContent = 'Code invalide'; return; }
    err.textContent = 'Recherche de la partie…';
    let info;
    try { info = await (await fetch(SERVEUR + '/salle/' + c + '/info', { cache: 'no-store' })).json(); }
    catch (e) { err.textContent = 'Serveur injoignable. Vérifie ta connexion.'; return; }
    err.textContent = '';
    if (!info.existe) { err.textContent = 'Aucune partie avec ce code.'; return; }
    if (info.version !== VERSION) { err.textContent = 'Le jeu a été mis à jour : recharge la page.'; return; }
    const pris = info.joueurs.map(j => j.heros);
    const adv = info.joueurs[0];
    suite.innerHTML = adv ? `<p class="sous">Adversaire : <b style="color:${HEROS[adv.heros].couleur}">${esc(adv.nom)}</b> (${HEROS[adv.heros].nom}) · carte ${TAILLES[info.reglages.taille].nom.toLowerCase()}${info.reglages.brouillard ? ', brouillard' : ''}</p>` : '';
    if (info.joueurs.length >= 2) {
      suite.appendChild(document.createTextNode('Cette partie est complète. Si c\'est la tienne, tu peux tenter de la reprendre :'));
      suite.appendChild(document.createElement('br'));
      suite.appendChild(bouton('Reprendre', () => connecter(c, { reprise: true }), 'btn2'));
      return;
    }
    suite.appendChild(champNom());
    suite.appendChild(grilleHeros(pris));
    suite.appendChild(bouton('Rejoindre la partie', () => connecter(c, {})));
  };
  inp.oninput = () => { if (inp.value.replace(/[^A-Za-z]/g, '').length >= 4) verifier(); };
  box.appendChild(bouton('Retour', ecranAccueil, 'btn2'));
  ouvrir();
  if (code) verifier(); else setTimeout(() => inp.focus(), 50);
}

function ecranAttente() {
  const code = D.code;
  const url = LIEN + '?duel=' + code;
  const txt = `Viens m'affronter sur Ex Ruinis ⚔️ ${url} (code ${code})`;
  box.innerHTML = `<h2>En attente de ton adversaire</h2><p class="sous">Envoie-lui le lien. S'il a déjà le jeu ouvert, il peut aussi taper le code :</p><div class="grandcode">${code}</div>`;
  const l = document.createElement('div'); l.className = 'ligne';
  l.appendChild(bouton('WhatsApp', () => { open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); }, 'btn2'));
  if (navigator.share) l.appendChild(bouton('Partager', () => { navigator.share({ title: 'Ex Ruinis — duel', text: txt, url }).catch(() => {}); }, 'btn2'));
  l.appendChild(bouton('Copier le lien', async e => { try { await navigator.clipboard.writeText(url); e.target.textContent = 'Lien copié ✓'; } catch (x) { prompt('Copie ce lien :', url); } }, 'btn2'));
  box.appendChild(l);
  const j = document.createElement('div'); j.className = 'joueurs'; j.id = 'djoueurs'; box.appendChild(j);
  majJoueurs();
  box.appendChild(bouton('Annuler', () => { quitter(); ecranAccueil(); }, 'btn2'));
  ouvrir();
}

function majJoueurs() {
  const j = document.getElementById('djoueurs'); if (j && D.joueurs) {
    j.innerHTML = D.joueurs.map((p, i) => `<div>${blason(p.heros, 26)}<b>${esc(p.nom)}</b> — ${HEROS[p.heros].nom}${i === D.vous ? ' (toi)' : ''}${p.enLigne ? '' : ' · <i>absent</i>'}</div>`).join('') +
      (D.joueurs.length < 2 ? '<div style="opacity:.75">… en attente du second joueur</div>' : '');
  }
  majHud();
}

// ---------------------------------------------------------------- réseau
const D = { mode: 'duel', actif: false, ws: null, code: null, carte: null, grille: null, joueurs: [], vous: 0, phase: 'attente', h: [], volontaire: false, essais: 0, dernierEnvoi: 0, envoye: { x: 0, y: 0 }, vu: null, fx: [] };

function connecter(code, opt) {
  quitter(true);
  D.mode = 'duel'; D.code = code; D.volontaire = false;
  memo.set('nom', choix.nom); memo.set('heros', choix.heros);
  const p = new URLSearchParams({ v: VERSION, id: MON_ID, heros: choix.heros, nom: choix.nom || '' });
  if (opt.creer) { p.set('creer', '1'); p.set('taille', choix.taille); p.set('brouillard', choix.brouillard ? '1' : '0'); p.set('pillards', choix.pillards ? '1' : '0'); p.set('riviere', choix.riviere ? '1' : '0'); }
  D.params = p;
  box.innerHTML = '<h2>Connexion…</h2><p class="sous">Partie ' + code + '</p>'; ouvrir();
  ouvrirSocket();
}

function ouvrirSocket() {
  const ws = D.mode === 'campagne' ? socketCampagne(D.optsCampagne || {}) : LOCAL ? socketLocal(D.code, D.params) : new WebSocket(WS + '/salle/' + D.code + '?' + D.params);
  D.ws = ws;
  ws.onmessage = e => { if (D.ws === ws) recevoir(JSON.parse(e.data)); };
  ws.onopen = () => { D.essais = 0; };
  ws.onclose = ev => {
    if (D.ws !== ws) return;
    D.ws = null;
    if (D.volontaire || D.refus) return;
    if (D.mode === 'campagne') return;
    if (!D.carte) { box.innerHTML = '<h2>Connexion impossible</h2><p class="sous">Le serveur de duel ne répond pas. Réessaie dans un instant.</p>'; box.appendChild(bouton('Retour', ecranAccueil, 'btn2')); return; }
    D.essais++; majHud();
    setTimeout(() => { if (!D.ws && !D.volontaire) ouvrirSocket(); }, Math.min(8000, 600 * 2 ** D.essais));
  };
}

const RAISONS = { pris: 'Ce héros est déjà pris : choisis-en un autre.', complet: 'Cette partie est déjà complète.', inconnue: 'Cette partie n\'existe plus.', version: 'Le jeu a été mis à jour : recharge la page.', heros: 'Choisis un héros.' };

function recevoir(m) {
  if (D.mode === 'campagne' && recevoirCampagne(m)) { if (m.t === 'histoire') majHud(); return; }
  if (m.t === 'refus') {
    D.refus = true;
    if (m.raison === 'inconnue' || m.raison === 'complet') { const der = memo.get('dernier', null); if (der && der.code === D.code) memo.del('dernier'); }
    box.innerHTML = '<h2>Oups</h2><p class="sous">' + (RAISONS[m.raison] || 'Connexion refusée.') + '</p>';
    if (m.raison === 'pris') box.appendChild(bouton('Choisir un autre héros', () => ecranRejoindre(D.code)));
    box.appendChild(document.createElement('br'));
    box.appendChild(bouton('Retour', ecranAccueil, 'btn2'));
    sortirJeu(); ouvrir();
    return;
  }
  if (m.t === 'init') {
    D.refus = false;
    D.vous = m.vous; D.joueurs = m.joueurs; D.phase = m.phase;
    if (m.mode === 'campagne') D.code = 'C' + m.graine;
    else if (!LOCAL) memo.set('dernier', { code: D.code });
    if (!D.carte || D.graine !== m.graine) {
      D.graine = m.graine; D.reglages = m.reglages;
      D.carte = genCarte(m.graine, m.reglages); D.grille = grilleCollisions(D.carte);
      D.arbres = D.carte.arbres.map(a => ({ ...a, wood: 5, shake: 0 }));
      D.rochers = D.carte.rochers.map(r => ({ ...r, stone: 6, max: 6, shake: 0 }));
      D.filons = D.carte.filons.map(f => ({ ...f, stone: 14, max: 14, shake: 0, filon: true }));
      const cols = Math.ceil(D.carte.w / BROUILLARD), rows = Math.ceil(D.carte.h / BROUILLARD);
      D.vu = memo.get('vu-' + D.code, null);
      D.vu = D.vu && D.vu.length === cols * rows ? Uint8Array.from(D.vu) : new Uint8Array(cols * rows);
      D.fogCols = cols; D.fogRows = rows;
      D.h = [];
    }
    appliquerEtat(m.etat, true);
    recevoirInit(m);
    m.joueurs.forEach(p => { if (p.heros !== 'corvin') chargeHeros(p.heros); });
    if (D.phase === 'jeu') entrerJeu(); else ecranAttente();
    return;
  }
  if (m.t === 'joueurs') {
    const avant = D.joueurs.length;
    const absentAvant = D.joueurs[1 - D.vous] && !D.joueurs[1 - D.vous].enLigne;
    D.joueurs = m.joueurs; D.phase = m.phase;
    m.joueurs.forEach(p => { if (p.heros !== 'corvin') chargeHeros(p.heros); });
    const adv = D.joueurs[1 - D.vous];
    if (D.actif && adv) {
      if (avant === 2 && !adv.enLigne && !absentAvant) toast(adv.nom + ' s\'est absenté : son royaume continue', 3);
      if (avant === 2 && adv.enLigne && absentAvant) toast(adv.nom + ' est de retour', 2.2);
    }
    if (D.phase === 'jeu' && !D.actif) { toast((adv ? adv.nom : 'Ton adversaire') + ' est arrivé : que le duel commence !', 3); entrerJeu(); }
    majJoueurs();
    return;
  }
  if (m.t === 'e') { appliquerEtat(m.j, false); recevoirEtat(m); if (m.fin && !D.fin) finDuel(m.fin); return; }
  if (m.t === 'eco') { recevoirEco(m); return; }
  if (m.t === 'evt') { recevoirEvt(m); return; }
  if (m.t === 'chat') { recevoirChat(m); return; }
  if (m.t === 'msg') { toast(m.txt, 2.4); return; }
  // les événements de partie arrivent avec leur propre type ({ t: 'evt', ...e } : le type de l'événement l'emporte)
  recevoirEvt(m);
}

function appliquerEtat(j, force) {
  if (!j) return;
  j.forEach((s, i) => {
    let H = D.h[i];
    if (!H) H = D.h[i] = { x: s[0], y: s[1], dir: s[2], bouge: !!s[3], animT: 0, ix: 0, iy: 0 };
    const now = performance.now(), dts = H.t0 ? (now - H.t0) / 1000 : 0;
    if (dts > .03 && dts < .6 && H.sx != null) { H.vx = (s[0] - H.sx) / dts; H.vy = (s[1] - H.sy) / dts; }
    H.t0 = now; H.sx = s[0]; H.sy = s[1]; H.sdir = s[2]; H.sbouge = s[3] === 1; H.travail = s[3] === 2; H.charge = { bois: s[4] | 0, pierre: s[5] | 0, or: s[6] | 0 }; H.pv = s[7] == null ? 100 : s[7]; H.mort = s[8] | 0; H.drapeau = s[9] >= 0 ? { x: s[9], y: s[10] } : null;
    if (force) { H.x = s[0]; H.y = s[1]; H.dir = s[2]; }
  });
}

function envoyer(o) { if (D.ws && D.ws.readyState === 1) D.ws.send(JSON.stringify(o)); }

// ---------------------------------------------------------------- partie
const BROUILLARD = 160, VUE_HEROS = 950, VUE_CAMP = 1250;
let fogC = null;

function entrerJeu() {
  if (D.mode !== 'campagne' && !LOCAL && D.code) { try { const k = 'exr-duel-compte-' + D.code; if (!sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); signal('duel'); } } catch (x) {} }
  fermer();
  D.actif = true;
  running = false;
  $('start').classList.add('hidden'); $('end').classList.add('hidden'); $('hud').classList.add('hidden');
  hud.classList.remove('hidden'); mini.classList.remove('hidden'); montrerUI(true); if (typeof mm !== 'undefined') mm.style.display = 'none';
  const me = D.h[D.vous]; if (me) { cam.x = me.x; cam.y = me.y - 70; }
  G = { t: 0, over: false, hero: { x: 0, y: 0, dead: 0 }, fx: [], fire: { x: 0, y: 0, lit: true }, fireT: 0, phase: 'jour', ch: 0, night: 0, enemies: [], fort: { x: -1e6, y: -1e6 }, light: 0 };
  if (typeof sndInit === 'function') { sndInit(); try { SND.ctx && SND.ctx.resume(); } catch (e) {} }
  if (typeof SND !== 'undefined') { SND.cur = undefined; SND.dayT = 8; SND.dayMode = 'silence'; }
  majHud();
  if (LOCAL) { const adv = D.joueurs[1 - D.vous]; if (adv) toast('Ton adversaire : ' + adv.nom + ', ' + HEROS[adv.heros].nom.toLowerCase(), 3.2); }
  else history.replaceState(null, '', LIEN);
}

function sortirJeu() {
  if (!D.actif) return;
  D.actif = false;
  hud.classList.add('hidden'); mini.classList.add('hidden'); montrerUI(false); if (typeof mm !== 'undefined') mm.style.display = '';
  G = null;
  if (typeof newGame === 'function' && IMG.herbe) { newGame(); cam.x = G.hero.x; cam.y = G.hero.y - 70; }
}

function quitter(silence) {
  D.volontaire = true;
  if (D.ws) { try { D.ws.close(1000); } catch (e) {} D.ws = null; }
  if (D.code && D.vu) memo.set('vu-' + D.code, Array.from(D.vu));
  if (!silence) { sortirJeu(); }
  D.carte = null; D.joueurs = []; D.h = []; D.refus = false;
}

function majHud() {
  const i = document.getElementById('dinfo'); if (!i || !D.code) return;
  const bp = document.getElementById('dpause'); if (bp) bp.style.display = D.mode === 'campagne' ? '' : 'none';
  if (D.mode === 'campagne') { const t = nomChapitre(D.ch || 1); if (i.textContent !== t) i.textContent = t; return; }
  const adv = D.joueurs[1 - D.vous];
  const etat = !D.ws ? '<span style="color:#FFB36B">reconnexion…</span>' : adv ? `${blason(adv.heros)}${esc(adv.nom)}${adv.enLigne ? '' : ' <i style="opacity:.7">(absent)</i>'}` : 'seul';
  i.innerHTML = `Duel ${D.code} · ${etat}`;
}

document.getElementById('dquit').onclick = () => {
  const b = document.getElementById('dquit');
  if (!b.dataset.sur) { b.dataset.sur = '1'; b.textContent = D.mode === 'campagne' ? 'Quitter ? La partie est sauvegardée' : 'Quitter ? Ton royaume continue'; setTimeout(() => { b.dataset.sur = ''; b.textContent = '✕'; }, 3500); return; }
  b.dataset.sur = ''; b.textContent = '✕';
  quitter(); refreshStart(); $('start').classList.remove('hidden');
};

function majBrouillard() {
  const me = D.h[D.vous]; if (!me || !D.vu) return;
  const cols = D.fogCols, rows = D.fogRows;
  if (!fogC) { fogC = document.createElement('canvas'); }
  if (fogC.width !== cols || fogC.height !== rows) { fogC.width = cols; fogC.height = rows; D.fogImg = fogC.getContext('2d').createImageData(cols, rows); }
  const camp = D.carte.camps[D.vous];
  const nf = nuitForce();
  const sources = [[me.x, me.y, VUE_HEROS * (1 - .4 * nf)], [camp.x, camp.y, VUE_CAMP * (1 - .35 * nf)], ...sourcesVue()];
  const vis = D.visible || (D.visible = new Uint8Array(cols * rows)); vis.fill(0);
  for (const [x, y, r] of sources) {
    const c0 = Math.max(0, Math.floor((x - r) / BROUILLARD)), c1 = Math.min(cols - 1, Math.floor((x + r) / BROUILLARD));
    const r0 = Math.max(0, Math.floor((y - r) / BROUILLARD)), r1 = Math.min(rows - 1, Math.floor((y + r) / BROUILLARD));
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const px = (cx + .5) * BROUILLARD, py = (cy + .5) * BROUILLARD;
      if (Math.hypot(px - x, (py - y) * 1.25) < r) { vis[cy * cols + cx] = 1; D.vu[cy * cols + cx] = 1; }
    }
  }
  const d = D.fogImg.data;
  for (let k = 0; k < cols * rows; k++) { d[k * 4] = 18; d[k * 4 + 1] = 12; d[k * 4 + 2] = 32; d[k * 4 + 3] = vis[k] ? 0 : D.vu[k] ? 105 : 236; }
  fogC.getContext('2d').putImageData(D.fogImg, 0, 0);
}

function voit(x, y) {
  if (!D.reglages.brouillard || !D.visible) return true;
  const cx = Math.floor(x / BROUILLARD), cy = Math.floor(y / BROUILLARD);
  return !!D.visible[cy * D.fogCols + cx];
}

function image(dt) {
  if (!D.actif || !D.carte) return;
  G.t += dt;
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) toastEl.classList.remove('on'); }
  const me = D.h[D.vous];
  // mon héros : je l'anime tout de suite (prédiction), le serveur reste l'arbitre
  const v = inputVec();
  if (me && me.mort) { me.x = me.sx; me.y = me.sy; me.bouge = false; me.animT += dt; }
  else if (me) {
    me.ix = v.x; me.iy = v.y;
    if ((v.x || v.y) && !D.bougeait) fermerPanneau(); // le héros repart : le panneau se range
    D.bougeait = !!(v.x || v.y); if (D.bougeait) D.aMarche = true;
    me.monture = !!(D.mode === 'campagne' && D.camp && D.camp.monture && D.camp.monture.pris);
    pasHeros(me, dt, D.grille, D.carte);
    if (D.S) repousseMurs(D.S, me, D.vous);
    if (D.mode === 'campagne') borne(me);
    if (me.sx != null) {
      const e = Math.hypot(me.sx - me.x, me.sy - me.y);
      if (e > 220) { me.x = me.sx; me.y = me.sy; }
      else if (!me.bouge) { me.x += (me.sx - me.x) * Math.min(1, dt * 6); me.y += (me.sy - me.y) * Math.min(1, dt * 6); }
    }
    me.animT += dt;
  }
  sonsDuel(dt, me);
  // la première bête croisée : sa carte
  if (me && D.mode === 'campagne' && D.uni && !D.beteVue) for (const u of D.uni.values()) if ((u.type === 'sanglier' || u.type === 'ours') && Math.hypot(u.x - me.x, u.y - me.y) < 560) { D.beteVue = u.type; montrerCarte(u.type); break; }
  if (me && D.carte.riviere && !D.rivVue && Math.abs(me.y - D.carte.riviere.pts[0].y) < 900) { D.rivVue = true; montrerCarte('riviere'); }
  const now = performance.now();
  const dv = Math.hypot(v.x - D.envoye.x, v.y - D.envoye.y);
  if (dv > 0.08 || (now - D.dernierEnvoi > 300 && (v.x || v.y))) { envoyer({ t: 'in', x: +v.x.toFixed(2), y: +v.y.toFixed(2) }); D.envoye = { x: v.x, y: v.y }; D.dernierEnvoi = now; }
  // l'adversaire : lissé vers la dernière position reçue
  D.h.forEach((H, i) => {
    if (i === D.vous || H.sx == null) return;
    const age = Math.min(.25, (now - (H.t0 || now)) / 1000), tx = H.sx + (H.sbouge ? (H.vx || 0) * age : 0), ty = H.sy + (H.sbouge ? (H.vy || 0) * age : 0);
    if (Math.hypot(tx - H.x, ty - H.y) > 600) { H.x = tx; H.y = ty; }
    const k = Math.min(1, dt * 12); H.x += (tx - H.x) * k; H.y += (ty - H.y) * k; H.dir = H.sdir; H.bouge = H.sbouge; H.animT += dt;
  });
  if (me) { cam.x += (me.x - cam.x) * Math.min(1, dt * 6); cam.y += (me.y - 70 - cam.y) * Math.min(1, dt * 6); G.hero.x = me.x; G.hero.y = me.y; }
  G.fx = G.fx.filter(f => (f.t += dt) < f.d); G.fx.forEach(f => { f.x += f.vx * dt; f.y += f.vy * dt; });
  avancer(dt);
  if (D.mode === 'campagne') avancerCampagne(dt);
  if (D.reglages.brouillard) majBrouillard();
  dessiner();
  dessinerMini();
  if ((G.t % 10) < dt && D.vu) memo.set('vu-' + D.code, Array.from(D.vu));
}

function dessinerHeros(H, p, moi) {
  const t = HEROS[p.heros].teinte;
  const sheet = feuille(p.heros, D.joueurs.indexOf(p));
  const fr = H.bouge ? [1, 2, 3, 4, 5, 6][Math.floor(H.animT * 12) % 6] : 0;
  ctx.save(); ctx.globalAlpha = .55; ctx.strokeStyle = HEROS[p.heros].couleur; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(H.x, H.y + 2, 34, 13, 0, 0, 7); ctx.stroke(); ctx.restore();
  shadow(H.x, H.y, 44);
  if (H.mort) { ctx.save(); ctx.globalAlpha = .35; drawCell(sheet, 0, 0, H.x, H.y, .82); ctx.restore(); if (moi) { ctx.font = 'bold 22px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = '#231A36'; ctx.fillStyle = '#FFE2A8'; const t = 'Tu te relèves dans ' + H.mort + ' s'; ctx.strokeText(t, H.x, H.y - 150); ctx.fillText(t, H.x, H.y - 150); } return; }
  if (H.pv != null && H.pv < 100) bar(H.x, H.y - 118, 64, H.pv / 100, H.pv < 35 ? '#E8573E' : '#7BC86C');
  const b = feuille(p.heros, D.joueurs.indexOf(p), true), A = b && ACTIONS(b);
  if (A && H.atkT > 0 && !H.bouge) { H.atkT -= 1 / 60; const T = p.heros === 'chevalier' || p.heros === 'duchesse' ? A.frappe : A.tir; drawCell(b, H.sdir || 0, T[Math.min(T.length - 1, Math.floor((.45 - H.atkT) / .45 * T.length))], H.x, H.y, .82); }
  else if (A && H.travail && !H.bouge) drawCell(b, H.sdir || 0, A.hache[Math.floor(H.animT * 7) % A.hache.length], H.x, H.y, .82);
  else drawCell(sheet, H.dir || 0, fr, H.x, H.y, .82);
  // la récolte s'empile dans ses bras, comme en solo
  const C = H.charge; const n = C ? C.bois + C.pierre + C.or : 0;
  if (n > 0) {
    let k = 0;
    // une petite brassée (au plus 6), le compteur dit le reste
    const tot = C.bois + C.pierre + C.or, vis = n => Math.ceil(n / tot * Math.min(6, tot));
    const pile = (ico, nb, w) => { for (let i = 0; i < vis(nb) && k < 6; i++, k++) drawStatic(ico, H.x - 6 + (k % 2) * 12, H.y - 108 - Math.floor(k / 2) * 13, w, { foot: .5 }); };
    pile('buche', C.bois, 36); pile('pierre', C.pierre, 26); pile('piece', C.or, 24);
    if (moi && D.S) {
      const cap = capHeros(D.S, D.vous), ty = H.y - 150;
      ctx.font = 'bold 18px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#231A36'; ctx.fillStyle = n >= cap ? '#FFB36B' : '#F7EFDF';
      ctx.strokeText(n + '/' + cap, H.x + 42, ty); ctx.fillText(n + '/' + cap, H.x + 42, ty);
    }
  }
  ctx.font = 'bold 16px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(35,26,54,.9)'; ctx.fillStyle = HEROS[p.heros].couleur;
  const nom = (p.nom || HEROS[p.heros].nom) + (moi ? '' : p.enLigne ? '' : ' (absent)');
  ctx.strokeText(nom, H.x, H.y + 30); ctx.fillStyle = '#FFF4E0'; ctx.fillText(nom, H.x, H.y + 30);
  ctx.fillStyle = HEROS[p.heros].couleur; ctx.fillRect(H.x - ctx.measureText(nom).width / 2, H.y + 34, ctx.measureText(nom).width, 3);
}

// drapeau aux couleurs du héros, qui ondule
function drapeau(x, y, col) {
  shadow(x, y, 40);
  ctx.fillStyle = '#5A3A22'; ctx.fillRect(x - 4, y - 170, 8, 172);
  ctx.fillStyle = '#E8C46A'; ctx.beginPath(); ctx.arc(x, y - 172, 7, 0, 7); ctx.fill();
  const t = G.t, L = 78, Hh = 52;
  ctx.beginPath(); ctx.moveTo(x + 4, y - 160);
  for (let k = 0; k <= 10; k++) { const u = k / 10; ctx.lineTo(x + 4 + u * L, y - 160 + Math.sin(t * 5 - u * 4) * 5 * u); }
  ctx.lineTo(x + 4 + L * .78, y - 160 + Hh / 2 + Math.sin(t * 5 - 3) * 4);
  for (let k = 10; k >= 0; k--) { const u = k / 10; ctx.lineTo(x + 4 + u * L, y - 160 + Hh + Math.sin(t * 5 - u * 4) * 5 * u); }
  ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(35,26,54,.55)'; ctx.stroke();
}

const LARG_DONJON = { ruine1: 360, 'bat/chateau-corvin': 600, 'bat/camp-tente': 330 };
function dessinerCamp(c, i) {
  const p = D.joueurs[i]; const col = p ? HEROS[p.heros].couleur : '#ccc';
  const camp = D.mode === 'campagne';
  if (camp && i !== D.vous) { const q = positionDonjon(i); if (!q || q.cache) return []; if (Math.hypot(q.x - c.x, q.y - c.y) > 400) c = { x: q.x - 40, y: q.y + 72 }; }
  return [
    [c.y, () => {
      ctx.save(); ctx.globalAlpha = .35; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(c.x, c.y + 10, 190, 80, 0, 0, 7); ctx.fill(); ctx.restore();
      const nv = niveauDonjon(i) - 1, im = camp && imageDonjon(i, nv); if (im && !IMG[im]) { IMG[im] = { width: 0 }; const x = new Image(); x.onload = () => { IMG[im] = x; }; x.src = 'a/' + im + '.webp'; }
      shadow(c.x, c.y, 200); drawStatic(im || BAT.donjon.img[nv], c.x, c.y, im ? LARG_DONJON[im] || 400 : BAT.donjon.w[nv]);
      if (camp && D.S) { const b = donjonDe(D.S, i); if (b && b.pv < b.max * .999 && b.max) bar(c.x, c.y - 330, 110, b.pv / b.max, i === D.vous ? '#7BC86C' : '#E8573E'); else if (b && !b.max && b.pv < BAT.donjon.pv[b.niv - 1]) bar(c.x, c.y - 330, 110, b.pv / BAT.donjon.pv[b.niv - 1], i === D.vous ? '#7BC86C' : '#E8573E'); }
    }],
    ...(camp && i !== D.vous ? [] : [[c.y + 110, () => { G.fire.x = c.x + 150; G.fire.y = c.y + 110; G.fire.lit = !camp || feuAllume(); drawFire(); }]]),
    [c.y + 40, () => { const n = p && 'duel/banniere-' + p.heros; if (n && IMG[n] && IMG[n].width) { shadow(c.x - 165, c.y + 40, 40); drawStatic(n, c.x - 165, c.y + 44, 96); } else drapeau(c.x - 165, c.y + 40, col); }],
  ];
}

// ---------------------------------------------------------------- son : musique jour/nuit, ambiance, bruitages
function sonsDuel(dt, me) {
  if (typeof SND === 'undefined' || !G) return;
  if (me) { G.hero.x = me.x; G.hero.y = me.y; }
  const n = nuitForce(); G.light = n; G.phase = n > .5 ? 'nuit' : 'jour'; G.night = Math.floor((D.tt || 0) / 210);
  const c = D.carte && D.carte.camps[D.vous]; if (c) { G.fire.x = c.x + 150; G.fire.y = c.y + 110; }
  // la musique épique seulement quand l'ennemi est là (près de moi ou de mon donjon) ; sinon le calme
  const dj = D.S && D.S.bat && D.S.bat.find(b => b.j === D.vous && b.type === 'donjon'), cdj = dj ? centreBat(dj) : null;
  const pres = (x, y) => (me && Math.hypot(x - me.x, y - me.y) < 1300) || (cdj && Math.hypot(x - cdj.x, y - cdj.y) < 1500);
  let menace = false;
  for (const u of (D.uni || new Map()).values()) if (u.j !== D.vous && pres(u.x, u.y)) { menace = true; break; }
  if (!menace && D.h) D.h.forEach((h, i) => { if (h && i !== D.vous && !h.mort && pres(h.x, h.y)) menace = true; });
  if (menace) D.menaceT = 12; else D.menaceT = Math.max(0, (D.menaceT || 0) - dt);
  G.menace = D.menaceT > 0;
  if (typeof sndUpdate === 'function') sndUpdate(dt);
  if (!me || typeof snd !== 'function') return;
  // pas du héros, coups de hache ou de pioche
  D.sonT = (D.sonT || 0) - dt;
  if (D.sonT <= 0) {
    if (me.bouge) { snd('pas-herbe', .22); D.sonT = .34; }
    else if (me.travail) { snd(me.travail === 'bois' ? 'hache' : 'pioche', .5); D.sonT = .55; }
    else D.sonT = .1;
  }
  // les villageois au travail autour de toi
  D.sonV = (D.sonV || 0) - dt;
  if (D.sonV <= 0 && D.vil) {
    D.sonV = .45;
    for (const v of D.vil.values()) if (v.etat === 2 && Math.hypot(v.x - me.x, v.y - me.y) < 700 && Math.random() < .35) { snd(Math.random() < .7 ? 'hache' : 'pioche', .22, v.x, v.y); break; }
  }
}

// ---------------------------------------------------------------- fin de partie
function finDuel(f) {
  D.fin = f; const gagne = f.gagnant === D.vous, adv = D.joueurs[1 - D.vous];
  const o = document.createElement('div'); o.id = 'dfin';
  o.style.cssText = 'position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(20,14,34,.72)';
  o.innerHTML = `<div style="background:#2E2448;border-radius:22px;padding:24px 22px;max-width:340px;text-align:center;color:#F7EFDF;box-shadow:0 12px 40px rgba(0,0,0,.6)"><h2 style="margin:0 0 8px;font-size:30px;color:${gagne ? '#FFE2A8' : '#FF9C8A'}">${gagne ? 'Victoire !' : 'Défaite…'}</h2><p style="margin:0 0 16px;font-size:16px">${f.subite ? (gagne ? 'Mort subite : le donjon d\'en face s\'est effondré le premier. ' : 'Mort subite : ton donjon s\'est effondré le premier. ') : ''}${gagne ? 'Le donjon de ' + (adv ? adv.nom : 'ton adversaire') + ' est tombé. La vallée est à toi.' : 'Ton donjon est tombé. ' + (adv ? adv.nom : 'Ton adversaire') + ' règne sur la vallée.'}</p><button class="btn" id="dfinok">Retour à l'accueil</button></div>`;
  document.body.appendChild(o);
  document.getElementById('dfinok').onclick = () => { o.remove(); location.href = location.pathname + (LOCAL ? '?bot' : '?duel'); };
  if (typeof musicNow === 'function') musicNow(gagne ? 'victoire' : 'defaite');
}

function dessiner() {
  const me = D.h[D.vous];
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#1b4d48'; ctx.fillRect(0, 0, VW, VH);
  const z = ZOOM * .92 * (D.zk || 1), sx = D.sec ? (Math.random() - .5) * D.sec : 0, sy = D.sec ? (Math.random() - .5) * D.sec : 0;
  ctx.setTransform(DPR * z, 0, 0, DPR * z, DPR * (VW / 2 - cam.x * z + sx), DPR * (VH / 2 - cam.y * z + sy));
  const vx0 = cam.x - VW / 2 / z - 50, vx1 = cam.x + VW / 2 / z + 50, vy0 = cam.y - VH / 2 / z - 50, vy1 = cam.y + VH / 2 / z + 300;
  if (!D.pat && IMG.herbe && IMG.herbe.width) { D.pat = ctx.createPattern(IMG.herbe, 'repeat'); if (D.pat.setTransform) D.pat.setTransform(new DOMMatrix().scale(.62)); } // l'herbe plus fine : de près, ses touffes ressemblaient à des souches
  ctx.fillStyle = D.pat || '#7fa64f'; ctx.fillRect(Math.max(0, vx0), Math.max(0, vy0), Math.min(D.carte.w, vx1) - Math.max(0, vx0), Math.min(D.carte.h, vy1) - Math.max(0, vy0));
  for (const p of D.carte.taches) { if (p.x + p.rx < vx0 || p.x - p.rx > vx1 || p.y + p.ry < vy0 || p.y - p.ry > vy1) continue; ctx.fillStyle = ['rgba(34,80,28,.16)', 'rgba(205,235,130,.13)', 'rgba(196,170,88,.12)', 'rgba(150,200,90,.14)'][p.c || 0]; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, 7); ctx.fill(); }
  const vis = (x, y) => x > vx0 - 200 && x < vx1 + 200 && y > vy0 && y < vy1 + 100;
  for (const o of D.carte.sol || []) if (!o.haut && o.x + o.w > vx0 && o.x - o.w < vx1 && o.y + o.w > vy0 && o.y - o.w < vy1) drawStatic('sol/' + o.k, o.x, o.y, o.w, { foot: .5, a: .92 });
  if (D.carte.riviere) dessinerRiviere(D.carte.riviere, vx0, vy0, vx1, vy1);
  dessinerChamps(vx0, vy0, vx1, vy1);
  dessinerGrille(vx0, vy0, vx1, vy1);
  const L = [];
  listeDessin(L, vis, voit);
  for (const f of D.carte.flore) if (vis(f.x, f.y)) L.push([f.y - 40, () => drawStatic(f.k, f.x, f.y, f.w)]);
  for (const o of D.carte.sol || []) if (o.haut && vis(o.x, o.y)) L.push([o.y, () => drawStatic('sol/' + o.k, o.x, o.y, o.w)]);
  if (D.carte.riviere) D.carte.riviere.ponts.forEach((p, i) => { if (vis(p.x, p.y)) L.push([p.y - D.carte.riviere.larg / 2 - 40, () => dessinerPont(p, D.carte.riviere, pontCasse(i))]); });
  for (const t of D.arbres) if (vis(t.x, t.y)) L.push([t.y, () => drawTree(t)]);
  for (const r of D.rochers) if (vis(r.x, r.y)) L.push([r.y, () => drawRock(r)]);
  for (const r of D.filons) if (vis(r.x, r.y)) L.push([r.y, () => drawRock(r)]);
  // un coffre ouvert reste visible un instant, puis disparaît (comme tout ce qui a servi)
  (D.carte.coffres || []).forEach((c, i) => {
    if (!vis(c.x, c.y) || !voit(c.x, c.y)) return; const ouvert = D.S && D.S.coffres && D.S.coffres[i], t0 = D.coffreT && D.coffreT[i];
    if (ouvert && (t0 == null || G.t - t0 > 3)) return;
    const a = ouvert ? Math.max(0, 1 - Math.max(0, G.t - t0 - 1.8) / 1.2) : 1;
    L.push([c.y, () => { ctx.save(); ctx.globalAlpha = a; shadow(c.x, c.y, 60); drawStatic(ouvert ? 'coffre-ouvert' : 'coffre', c.x, c.y, 82, { s: ouvert ? 1 + (G.t - t0) * .05 : 1 + Math.sin(G.t * 2.4 + i) * .03 }); ctx.restore(); }]);
  });
  D.carte.camps.forEach((c, i) => { if (vis(c.x, c.y)) L.push(...dessinerCamp(c, i)); });
  D.h.forEach((H, i) => {
    const p = D.joueurs[i]; if (!p || p.heros === 'corvin') return;
    if (i !== D.vous && !voit(H.x, H.y)) return;
    if (vis(H.x, H.y)) L.push([H.y, () => dessinerHeros(H, p, i === D.vous)]);
  });
  if (D.mode === 'campagne') dessinCampagne(L, vis, voit);
  L.sort((a, b) => a[0] - b[0]); L.forEach(f => f[1]());
  dessinerFantome();
  dessinerTrace();
  dessinerFleches();
  G.fx.forEach(f => { ctx.save(); ctx.globalAlpha = 1 - f.t / f.d; ctx.fillStyle = f.c; ctx.translate(f.x, f.y); ctx.fillRect(-f.r / 2, -f.r / 2, f.r, f.r * .7); ctx.restore(); });
  // mon héros reste visible en transparence derrière les arbres
  if (me && D.joueurs[D.vous]) { ctx.save(); ctx.globalAlpha = .28; const s = feuille(D.joueurs[D.vous].heros, D.vous); drawCell(s, me.dir || 0, me.bouge ? [1, 2, 3, 4, 5, 6][Math.floor(me.animT * 12) % 6] : 0, me.x, me.y, .82); ctx.restore(); }
  // bords de la carte
  ctx.fillStyle = 'rgba(20,14,34,.85)';
  if (vx0 < 0) ctx.fillRect(vx0, vy0, -vx0, vy1 - vy0);
  if (vx1 > D.carte.w) ctx.fillRect(D.carte.w, vy0, vx1 - D.carte.w, vy1 - vy0);
  if (vy0 < 0) ctx.fillRect(vx0, vy0, vx1 - vx0, -vy0);
  if (vy1 > D.carte.h) ctx.fillRect(vx0, D.carte.h, vx1 - vx0, vy1 - D.carte.h);
  grade(vx0, vy0, vx1, vy1);
  if (D.reglages.brouillard && fogC) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(fogC, 0, 0, D.fogCols, D.fogRows, 0, 0, D.fogCols * BROUILLARD, D.fogRows * BROUILLARD); ctx.restore(); }
  if (D.mode === 'campagne') dessinerLimite(vx0, vy0, vx1, vy1);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  dessinerNuit();
  vignette();
  if (joy.on) { ctx.globalAlpha = .35; ctx.fillStyle = '#F7EFDF'; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 48, 0, 7); ctx.fill(); ctx.globalAlpha = .7; const dx = joy.x - joy.ox, dy = joy.y - joy.oy, m = Math.min(48, Math.hypot(dx, dy)) / (Math.hypot(dx, dy) || 1); ctx.beginPath(); ctx.arc(joy.ox + dx * m, joy.oy + dy * m, 22, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  // campagne, tout début : tant que le feu est éteint, une flèche vers lui et le geste à faire
  if (D.mode === 'campagne' && D.camp && D.camp.feu === false && me) {
    const c0 = D.carte.camps[D.vous], fx = (c0.x + 150 - me.x), fy = (c0.y + 110 - me.y), a = Math.atan2(fy, fx), r = 110 + Math.sin(G.t * 5) * 8;
    if (Math.hypot(fx, fy) > 160) { const hx = VW / 2 + (me.x - cam.x) * z, hy = VH / 2 + (me.y - 60 - cam.y) * z; ctx.save(); ctx.translate(hx + Math.cos(a) * r, hy + Math.sin(a) * r); ctx.rotate(a); ctx.fillStyle = '#FFD25A'; ctx.strokeStyle = '#231A36'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-12, -16); ctx.lineTo(-4, 0); ctx.lineTo(-12, 16); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    if (!D.aMarche) { const t = VW < 400 ? 'Glisse le doigt jusqu\'au feu' : 'Glisse le doigt pour marcher jusqu\'au feu', y = VH - 150; ctx.save(); ctx.font = `bold ${VW < 360 ? 15 : 17}px Trebuchet MS, sans-serif`; ctx.textAlign = 'center'; const w = ctx.measureText(t).width + 30; ctx.fillStyle = 'rgba(35,26,54,.88)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(VW / 2 - w / 2, y - 24, w, 38, 19) : ctx.rect(VW / 2 - w / 2, y - 24, w, 38); ctx.fill(); ctx.fillStyle = '#FFE2A8'; ctx.fillText(t, VW / 2, y + 2); const k = (G.t % 1.6) / 1.6; ctx.globalAlpha = 1 - k; ctx.fillStyle = '#F7EFDF'; ctx.beginPath(); ctx.arc(VW / 2 - 40 + k * 80, y + 50, 12, 0, 7); ctx.fill(); ctx.restore(); }
  }
  // flèche vers mon donjon quand il est hors de l'écran
  const camp = D.carte.camps[D.vous];
  const dkx = camp.x - cam.x, dky = camp.y - cam.y;
  if (Math.abs(dkx) * z > VW / 2 - 20 || Math.abs(dky) * z > VH / 2 - 20) {
    const a = Math.atan2(dky, dkx), r = Math.min(VW, VH) / 2 - 40;
    ctx.save(); ctx.translate(VW / 2 + Math.cos(a) * r, VH / 2 + Math.sin(a) * r); ctx.rotate(a);
    ctx.fillStyle = D.joueurs[D.vous] ? HEROS[D.joueurs[D.vous].heros].couleur : '#F0A25A'; ctx.strokeStyle = '#231A36'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -11); ctx.lineTo(-10, 11); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  // le danger hors de l'écran : d'où viendra la vague (le jour), où sont les assaillants (la nuit)
  const fleche = (x, y, txt) => {
    const dx = x - cam.x, dy = y - cam.y; if (Math.abs(dx) * z < VW / 2 - 30 && Math.abs(dy) * z < VH / 2 - 30) return;
    const a = Math.atan2(dy, dx), mx = VW / 2 - 46, my = VH / 2 - 120, k = Math.min(mx / Math.abs(Math.cos(a) || 1e-6), my / Math.abs(Math.sin(a) || 1e-6)), px = VW / 2 + Math.cos(a) * k, py = VH / 2 + Math.sin(a) * k, pu = 1 + Math.sin(G.t * 6) * .08;
    ctx.save(); ctx.translate(px, py); ctx.save(); ctx.rotate(a); ctx.scale(pu, pu); ctx.fillStyle = '#C8282E'; ctx.strokeStyle = '#FFE2A8'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-12, -16); ctx.lineTo(-12, 16); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    if (txt) { ctx.font = 'bold 15px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(35,26,54,.95)'; ctx.fillStyle = '#FFE2A8'; const ty = Math.sin(a) > .5 ? -26 : 34; ctx.strokeText(txt, 0, ty); ctx.fillText(txt, 0, ty); }
    ctx.restore();
  };
  const P = D.mode === 'campagne' && prochaineAttaque();
  if (P) fleche(P.x, P.y, '⚔️ ' + P.n);
  if (phaseDuJour(D.tt || 0).nuit && me) {
    let best = null, bd = 3200; const dj2 = D.S && D.S.bat && D.S.bat.find(b => b.j === D.vous && b.type === 'donjon'), c2 = dj2 ? centreBat(dj2) : me;
    for (const u of (D.uni || new Map()).values()) { if (u.j === D.vous || u.type === 'sanglier' || u.type === 'ours' || (u.j === -1 && D.mode !== 'campagne')) continue; const d = Math.min(Math.hypot(u.x - me.x, u.y - me.y), Math.hypot(u.x - c2.x, u.y - c2.y)); if (d < bd) { bd = d; best = u; } }
    if (best) fleche(best.x, best.y, '');
  }
}

// ---------------------------------------------------------------- la rivière et ses ponts
function dessinerRiviere(rv, vx0, vy0, vx1, vy1) {
  const P = rv.pts.filter((p, i, A) => (A[i + 1] ? A[i + 1].x : p.x) > vx0 - 300 && (A[i - 1] ? A[i - 1].x : p.x) < vx1 + 300);
  if (!P.length || Math.min(...P.map(p => p.y)) > vy1 + 200 || Math.max(...P.map(p => p.y)) < vy0 - 200) return;
  const trace = () => { ctx.beginPath(); P.forEach((p, i) => { if (!i) ctx.moveTo(p.x, p.y); else { const q = P[i - 1]; ctx.quadraticCurveTo(q.x, q.y, (q.x + p.x) / 2, (q.y + p.y) / 2); } }); const l = P[P.length - 1]; ctx.lineTo(l.x, l.y); };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  trace(); ctx.strokeStyle = 'rgba(120,98,60,.55)'; ctx.lineWidth = rv.larg + 70; ctx.stroke();
  trace(); ctx.strokeStyle = '#B89E6A'; ctx.lineWidth = rv.larg + 34; ctx.stroke();
  trace(); ctx.strokeStyle = '#2F6F8F'; ctx.lineWidth = rv.larg; ctx.stroke();
  trace(); ctx.strokeStyle = '#3E8DAE'; ctx.lineWidth = rv.larg * .72; ctx.stroke();
  trace(); ctx.strokeStyle = 'rgba(110,190,215,.55)'; ctx.lineWidth = rv.larg * .3; ctx.stroke();
  ctx.setLineDash([26, 60]); ctx.lineDashOffset = -G.t * 55;
  trace(); ctx.strokeStyle = 'rgba(235,250,255,.45)'; ctx.lineWidth = 3; ctx.translate(0, -rv.larg * .18); ctx.stroke(); ctx.translate(0, rv.larg * .34); ctx.lineDashOffset = -G.t * 45 + 30; ctx.stroke();
  ctx.restore();
}
function dessinerPont(p, rv, casse) {
  const L = rv.larg + 80, W = 120, y0 = p.y - L / 2;
  if (casse) { // un pont effondré : deux culées, quelques planches dans l'eau
    ctx.save();
    for (const [a, b] of [[0, .26], [.74, 1]]) { ctx.fillStyle = '#5E3E24'; ctx.fillRect(p.x - W / 2, y0 + a * L, W, (b - a) * L); for (let y = y0 + a * L + 3; y < y0 + b * L - 3; y += 16) { ctx.fillStyle = '#7A5230'; ctx.fillRect(p.x - W / 2 + 4, y, W - 8, 12); } }
    ctx.fillStyle = 'rgba(90,60,35,.85)'; ctx.save(); ctx.translate(p.x - 20, p.y + 6); ctx.rotate(.5); ctx.fillRect(-40, -6, 80, 12); ctx.restore(); ctx.save(); ctx.translate(p.x + 26, p.y - 18); ctx.rotate(-.35); ctx.fillRect(-30, -5, 60, 10); ctx.restore();
    const me = D.h[D.vous];
    if (me && Math.hypot(me.x - p.x, me.y - p.y) < 650) { const y = y0 - 40 - Math.abs(Math.sin(G.t * 3)) * 6; ctx.fillStyle = 'rgba(35,26,54,.88)'; ctx.fillRect(p.x - 110, y - 26, 220, 32); ctx.fillStyle = '#F7D9A8'; ctx.font = 'bold 15px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Pont effondré · 60 bois', p.x, y - 4); }
    ctx.restore(); return;
  }
  ctx.save();
  ctx.fillStyle = 'rgba(30,40,30,.3)'; ctx.fillRect(p.x - W / 2 + 8, y0 + 10, W, L);
  ctx.fillStyle = '#7A5230'; ctx.fillRect(p.x - W / 2, y0, W, L);
  for (let y = y0 + 4; y < y0 + L - 4; y += 16) { ctx.fillStyle = (Math.round(y) / 16) % 2 ? '#9A6A3E' : '#8E6036'; ctx.fillRect(p.x - W / 2 + 4, y, W - 8, 13); }
  ctx.fillStyle = '#5A3A20'; ctx.fillRect(p.x - W / 2 - 8, y0, 12, L); ctx.fillRect(p.x + W / 2 - 4, y0, 12, L);
  for (let k = 0; k <= 4; k++) { const y = y0 + k * L / 4; for (const sx of [-1, 1]) { ctx.fillStyle = '#4A2E18'; ctx.fillRect(p.x + sx * (W / 2 + 2) - 6, y - 26, 12, 30); ctx.fillStyle = '#B7864F'; ctx.fillRect(p.x + sx * (W / 2 + 2) - 6, y - 26, 12, 4); } }
  ctx.strokeStyle = '#6E4626'; ctx.lineWidth = 6; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(p.x + sx * (W / 2 + 2), y0 - 20); ctx.lineTo(p.x + sx * (W / 2 + 2), y0 + L - 20); ctx.stroke(); }
  ctx.restore();
}

function dessinerMini() {
  const m = mini.getContext('2d'), W = mini.width, H = mini.height;
  const sc = Math.min(W / D.carte.w, H / D.carte.h);
  const ox = (W - D.carte.w * sc) / 2, oy = (H - D.carte.h * sc) / 2;
  m.clearRect(0, 0, W, H); m.fillStyle = 'rgba(35,26,54,.85)'; m.fillRect(0, 0, W, H);
  m.fillStyle = '#6E9A48'; m.fillRect(ox, oy, D.carte.w * sc, D.carte.h * sc);
  if (D.carte.riviere) { const rv = D.carte.riviere; m.strokeStyle = '#3E8DAE'; m.lineWidth = Math.max(2, rv.larg * sc); m.beginPath(); rv.pts.forEach((p, i) => i ? m.lineTo(ox + p.x * sc, oy + p.y * sc) : m.moveTo(ox + p.x * sc, oy + p.y * sc)); m.stroke(); m.fillStyle = '#C8A06A'; for (const p of rv.ponts) m.fillRect(ox + p.x * sc - 2, oy + p.y * sc - 4, 4, 8); }
  m.fillStyle = 'rgba(30,70,30,.8)'; for (const t of D.arbres) if (t.wood > 0) m.fillRect(ox + t.x * sc - 1, oy + t.y * sc - 1, 2.4, 2.4);
  m.fillStyle = '#B8B0A8'; for (const r of D.rochers) m.fillRect(ox + r.x * sc - 1.5, oy + r.y * sc - 1.5, 3, 3);
  m.fillStyle = '#F2C14E'; for (const f of D.filons) { m.beginPath(); m.arc(ox + f.x * sc, oy + f.y * sc, 3.5, 0, 7); m.fill(); }
  if (D.reglages.brouillard && fogC) { m.save(); m.globalAlpha = .9; m.imageSmoothingEnabled = true; m.drawImage(fogC, ox, oy, D.fogCols * BROUILLARD * sc, D.fogRows * BROUILLARD * sc); m.restore(); }
  D.carte.camps.forEach((c, i) => {
    const p = D.joueurs[i]; if (!p) return;
    if (D.mode === 'campagne' && i !== D.vous) { const q = positionDonjon(i); if (!q || q.cache) return; c = q; }
    if (i !== D.vous && D.reglages.brouillard && !D.vu[Math.floor(c.y / BROUILLARD) * D.fogCols + Math.floor(c.x / BROUILLARD)]) return;
    m.fillStyle = HEROS[p.heros].couleur; m.strokeStyle = '#F7EFDF'; m.lineWidth = 1.5; m.fillRect(ox + c.x * sc - 5, oy + c.y * sc - 5, 10, 10); m.strokeRect(ox + c.x * sc - 5, oy + c.y * sc - 5, 10, 10);
  });
  miniCarte(m, ox, oy, sc);
  D.h.forEach((Hh, i) => {
    const p = D.joueurs[i]; if (!p || p.heros === 'corvin') return;
    if (i !== D.vous && !voit(Hh.x, Hh.y)) return;
    m.fillStyle = HEROS[p.heros].couleur; m.strokeStyle = '#FFF'; m.lineWidth = 1.5; m.beginPath(); m.arc(ox + Hh.x * sc, oy + Hh.y * sc, 5, 0, 7); m.fill(); m.stroke();
  });
}

initRoyaume(D, envoyer);
initRecit(D, envoyer);
document.addEventListener('gesturestart', e => e.preventDefault()); // iPhone : pas de zoom de la page entière
// zoom : deux doigts sur la carte (ou la molette), entre une vue large et une vue rapprochée
D.zk = Math.min(1.6, Math.max(.55, +memo.get('zoom', 1) || 1));
{
  const doigts = new Map(), cvz = document.getElementById('c');
  const ecart = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  cvz.addEventListener('pointerdown', e => { if (!D.actif) return; doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (doigts.size === 2) { D.pince = { d0: ecart(), z0: D.zk }; if (typeof joy !== 'undefined') joy.on = false; } }, true);
  addEventListener('pointermove', e => { if (!doigts.has(e.pointerId)) return; doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (D.pince && doigts.size >= 2) { D.zk = Math.min(1.6, Math.max(.55, D.pince.z0 * ecart() / Math.max(20, D.pince.d0))); if (typeof joy !== 'undefined') joy.on = false; } });
  const fin = e => { if (!doigts.delete(e.pointerId)) return; if (D.pince && doigts.size < 2) { D.pince = null; D.pinceT = performance.now() + 350; memo.set('zoom', Math.round(D.zk * 100) / 100); if (typeof joy !== 'undefined') joy.on = false; } };
  addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  cvz.addEventListener('wheel', e => { if (!D.actif) return; e.preventDefault(); D.zk = Math.min(1.6, Math.max(.55, D.zk * (e.deltaY > 0 ? .9 : 1.1))); memo.set('zoom', Math.round(D.zk * 100) / 100); }, { passive: false });
}
D.texteObj = texteObjectif; D.panObj = panneauObjectifs;

// ---------------------------------------------------------------- la campagne solo (même moteur que le duel)
function lancerCampagne(opts) {
  quitter(true); fermerTout();
  D.mode = 'campagne'; D.code = 'SOLO'; D.volontaire = false; D.refus = false; D.ch = 1; D.objs = []; D.camp = null; D.permis = null; D.plafond = null;
  D.optsCampagne = opts || {};
  signal('campagne');
  if (typeof sndInit === 'function') sndInit();
  $('start').classList.add('hidden');
  ouvrirSocket();
}
function quitterCampagne() { quitter(); fermerTout(); refreshStart(); $('start').classList.remove('hidden'); }
brancherUI({
  quitter: quitterCampagne,
  aube: () => lancerCampagne({ reprise: true, aube: true }),
  objectifs: () => { const b = document.getElementById('robj'); if (b) b.click(); },
});
document.getElementById('dpause').onclick = () => { if (D.mode === 'campagne' && D.actif) pauseCampagne(); };
// le prénom du joueur, demandé une fois (il sert au duel et à savoir qui joue)
function demanderNom(suite) {
  if (memo.get('nom', '') || memo.get('nomDemande', false)) return suite();
  memo.set('nomDemande', true);
  let el = document.getElementById('cnom'); if (!el) { el = document.createElement('div'); el.id = 'cnom'; document.body.appendChild(el); }
  el.style.cssText = 'position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(20,14,34,.8)';
  el.innerHTML = '<div style="background:#2E2448;border-radius:22px;padding:20px;width:min(340px,88vw);text-align:center;color:#F7EFDF"><h2 style="margin:0 0 6px;color:#FFE2A8">Comment t\'appelles-tu ?</h2><p style="margin:0 0 12px;opacity:.85">Ton prénom s\'affiche dans les duels et sur ta partie.</p><input id="cnomin" maxlength="18" placeholder="Ton prénom" style="width:100%;box-sizing:border-box;font-size:18px;padding:10px 12px;border-radius:12px;border:2px solid #6B5A92;background:#F7EFDF;color:#231A36"><button class="btn" id="cnomok" style="display:block;width:100%;margin:12px 0 4px">C\'est parti</button><button class="btn" id="cnomnon" style="display:block;width:100%;background:transparent;color:#D9CCE8;box-shadow:none;font-size:15px">Passer</button></div>';
  const fin = () => { el.remove(); suite(); };
  document.getElementById('cnomok').onclick = () => { const v = document.getElementById('cnomin').value.replace(/[<>]/g, '').trim().slice(0, 18); if (v) { memo.set('nom', v); choix.nom = v; signal('visite'); } fin(); };
  document.getElementById('cnomnon').onclick = fin;
}
window.CAMPAGNE = {
  info: infoCampagne, aube: aubeDispo,
  nouvelle: () => demanderNom(() => { effaceCampagne(); lancerCampagne({}); }),
  continuer: () => demanderNom(() => lancerCampagne({ reprise: true })),
  reprendreAube: () => lancerCampagne({ reprise: true, aube: true }),
};

// le jeu solo passe la main au duel pour chaque image
window.DUEL = { get actif() { return D.actif; }, image, ouvrir: ecranAccueil, etat: D, bloque: () => D.actif && traceActif(), secousse: n => { D.sec = Math.max(D.sec || 0, n); } };
if (typeof refreshStart === 'function') refreshStart();

// bouton caché tant que le duel n'est pas prêt : il apparaît avec ?duel dans l'adresse
if (Q.has('duel') || LOCAL) { const w = document.getElementById('wduel'); if (w) w.style.display = ''; }
if (LOCAL && document.getElementById('bduel')) document.getElementById('bduel').textContent = '⚔️ Duel contre un bot';
const bd = document.getElementById('bduel');
if (bd) bd.onclick = () => { sndInit(); ecranAccueil(); };
if (window.DUEL_BOT) setTimeout(ecranAccueil, 0); // page de test : on arrive directement sur le duel
const lien = Q.get('duel');
if (lien && codeValide(lien.toUpperCase())) ecranRejoindre(lien.toUpperCase());
addEventListener('pagehide', () => { if (D.code && D.vu) memo.set('vu-' + D.code, Array.from(D.vu)); });
