// Ex Ruinis — la campagne solo côté écran : récits, chapitres, objectifs, la ruine, les errants,
// les ponts effondrés, les limites des terres connues, la pause, la victoire et la défaite.
// La partie elle-même tourne dans duel/campagne.js (SalleCampagne), sur le même moteur que le duel.
import { LIEUX, CHAPITRES } from './campagne.js';
import { donjonDe, centreBat, skinErrant } from './regles.js';
import { montrerCarte, voler } from './royaume.js';
import { dirCol } from './monde.js';

let D = null, envoyer = null, ui = null;
const snd2 = (k, v, x, y) => { if (typeof snd === 'function') snd(k, v, x, y); };
const vibrer = () => { try { return localStorage.getItem('exr-vibre') !== '0'; } catch (e) { return true; } };

// ---------------------------------------------------------------- styles
const css = document.createElement('style');
css.textContent = `
#crecit{position:fixed;inset:0;z-index:26;display:flex;align-items:center;justify-content:center;background:rgba(20,14,34,.62)}
#crecit .c{max-height:calc(100vh - 24px);overflow-y:auto;box-sizing:border-box;background:linear-gradient(#352A55,#2A2045);border:2px solid #6B5A92;border-radius:22px;padding:16px 18px 16px;width:min(380px,90vw);color:#F7EFDF;text-align:center;box-shadow:0 14px 44px rgba(0,0,0,.65);animation:rpop .38s cubic-bezier(.2,1.4,.4,1)}
#crecit img{width:118px;height:177px;object-fit:cover;border-radius:12px;margin:-2px auto 8px;display:block;box-shadow:0 8px 18px rgba(0,0,0,.5)}
#crecit .k{font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:#C9B7EA;margin-top:2px}
#crecit h3{margin:2px 0 6px;font-family:'Luckiest Guy',Trebuchet MS,sans-serif;font-weight:400;font-size:27px;color:#FFE2A8;letter-spacing:.02em}
#crecit p{margin:6px 0;font-size:16px;line-height:1.4;color:#EDE4F7}
#crecit .obj{text-align:left;background:rgba(20,14,34,.35);border-radius:12px;padding:8px 10px;margin-top:10px;font-size:14px;color:#E6DDF2}
#crecit .obj div{margin:3px 0}
@media (max-height:700px){#crecit img{width:84px;height:126px}#crecit p{font-size:15px}}
#cpause{position:fixed;inset:0;z-index:27;display:flex;align-items:center;justify-content:center;background:rgba(20,14,34,.7)}
#cpause .c{background:#2E2448;border-radius:22px;padding:20px;width:min(340px,88vw);text-align:center;color:#F7EFDF}
#cpause h2{margin:0 0 10px;color:#FFE2A8}
#cpause .btn{display:block;width:100%;margin:8px 0}
#cfin{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(20,14,34,.78)}
#cfin .c{background:#2E2448;border-radius:22px;padding:22px 20px;max-width:360px;text-align:center;color:#F7EFDF;box-shadow:0 12px 40px rgba(0,0,0,.6)}
#cfin h2{margin:0 0 8px;font-size:32px;font-family:'Luckiest Guy',Trebuchet MS,sans-serif;font-weight:400}
#cfin .q{display:block;font-style:italic;font-family:Georgia,serif;color:#FFE2A8;margin:12px 0}
#cfin .btn{display:block;width:100%;margin:8px 0}
.robjl{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 76px);width:min(480px,94vw)}
.rpanel .o{display:flex;gap:8px;align-items:flex-start;margin:7px 0;font-size:15px}
.rpanel .o i{font-style:normal;flex:none;width:22px;text-align:center}
.rpanel .o small{display:block;opacity:.8;font-size:13px}
.rpanel .o.fait{opacity:.55;text-decoration:line-through}
`;
document.head.appendChild(css);

// ---------------------------------------------------------------- démarrage
export function initRecit(etat, envoi) { D = etat; envoyer = envoi; }
export function enCampagne() { return D && D.mode === 'campagne'; }

// un récit ou une ouverture de chapitre : une carte à la fois, la partie attend
const file = [];
function montrer(o) { file.push(o); if (file.length === 1) suivant(); }
function suivant() {
  const o = file[0]; if (!o) return;
  let el = document.getElementById('crecit'); if (!el) { el = document.createElement('div'); el.id = 'crecit'; document.body.appendChild(el); }
  const img = o.img ? (o.img.startsWith('carte-') ? o.img : 'carte-' + o.img) : null;
  el.innerHTML = `<div class="c">${img ? `<img src="a/${img}.webp" alt="">` : ''}${o.k ? `<div class="k">${o.k}</div>` : ''}<h3>${o.titre}</h3><p>${o.texte}</p>${o.objs ? `<div class="obj"><b>Objectifs</b>${o.objs.map(x => `<div>${x.fait ? '✅' : '▫️'} ${x.txt}</div>`).join('')}</div>` : ''}<button class="btn" style="margin-top:12px">${o.bouton || 'Continuer'}</button></div>`;
  el.classList.remove('hidden');
  snd2('carte', .6);
  if (!o.pauseServeur) envoyer({ t: 'pause', on: true });
  // le clavier reste dans la fenêtre : le focus va sur le bouton et y revient (Tab ne traverse pas vers le jeu)
  const bt = el.querySelector('.btn'); setTimeout(() => { try { bt.focus({ preventScroll: true }); } catch (e) {} }, 50);
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.onkeydown = e => { if (e.key === 'Tab') { e.preventDefault(); bt.focus(); } };
  el.querySelector('.btn').onclick = () => {
    el.classList.add('hidden'); file.shift();
    if (o.pauseServeur) envoyer({ t: 'reprendre' }); else envoyer({ t: 'pause', on: false });
    if (o.apres) o.apres();
    if (file.length) setTimeout(suivant, 250);
  };
}

function bandeau(n, t, d) {
  const el = document.getElementById('chap'); if (!el) return;
  el.querySelector('.n').textContent = n; el.querySelector('.t').textContent = t; el.querySelector('.d').textContent = d || '';
  el.classList.add('on'); snd2('chapitre', .8);
  clearTimeout(bandeau.t); bandeau.t = setTimeout(() => el.classList.remove('on'), 4200);
}
const ROMAIN = ['', 'I', 'II', 'III'];
export function nomChapitre(ch) { const C = CHAPITRES[ch]; if (!C) return 'Ton fief'; const n = C.acte === 1 ? ch : ch - 7; return `Acte ${ROMAIN[C.acte]} · chapitre ${n}`; }

// ---------------------------------------------------------------- messages de la salle de campagne
export function recevoirCampagne(m) {
  if (m.camp) D.camp = m.camp;
  if (m.t === 'histoire') {
    D.ch = m.ch; D.permis = m.permis || null; D.plafond = m.plafond || null;
    { const k = CHAPITRES.findIndex((C, i) => C && i > m.ch && C.plafond > (m.plafond || 0)); D.plafondCh = k > 0 ? CHAPITRES[k].titre : null; }
    D.objs = m.objs || []; D.objVus = D.objs.map(o => o.fait);
    if (m.libre) { D.objs = []; return true; }
    if (m.nouveau && window.EXR_SIGNAL) window.EXR_SIGNAL('chapitre', { ch: m.ch });
    if (m.nouveau && m.recit) {
      const [img, titre, texte] = m.recit;
      bandeau(nomChapitre(m.ch), m.titre);
      montrer({ img, k: nomChapitre(m.ch), titre, texte, objs: D.objs, bouton: m.ch === 1 ? 'Commencer' : 'En avant' });
    } else if (!m.nouveau) toast(nomChapitre(m.ch) + ' — ' + m.titre, 3);
    return true;
  }
  if (m.t === 'recit') { montrer({ img: m.img, titre: m.titre, texte: m.texte, pauseServeur: true }); return true; }
  if (m.t === 'objs') {
    D.objs = m.objs;
    for (const o of m.objs) if (o.nouveau) { toast('✅ ' + o.txt, 2.6); snd2('decouverte', .6); }
    return true;
  }
  if (m.t === 'victoire') { finCampagne(true, m); return true; }
  if (m.t === 'defaite') { finCampagne(false, m); return true; }
  if (m.t === 'evt' && m.t2) { evt2(m); return true; }
  if (m.t === 'herosAllie') { const n = { elia: 'Elia', brun: 'Brun', aldric: 'Aldric' }[m.type] || 'Un allié'; toast(n + ' est à terre : retour au donjon dans 30 s', 2.6); snd2('mort', .5); return true; }
  if (m.t === 'herosRevient2') { const n = { elia: 'Elia', brun: 'Brun', aldric: 'Aldric' }[m.type] || 'Ton allié'; toast(n + ' est de retour au donjon', 2); return true; }
  return false;
}
function evt2(m) {
  if (m.t2 === 'feu') { toast('Le feu reprend. Pour la première fois depuis des années, une lumière brille sur la colline.', 4); snd2('feu', .8); snd2('c-feu', .6); }
  if (m.t2 === 'errant') { toast('Un errant te rejoint : il travaillera pour toi', 2.6); snd2('recrue', .8); if (!D.errantVu) { D.errantVu = 1; setTimeout(() => toast('Touche « Villageois » pour répartir le travail', 3), 2800); } }
  if (m.t2 === 'releve') { snd2('construit', 1); if (window.DUEL && DUEL.secousse) DUEL.secousse(8); }
  if (m.t2 === 'pont') { toast('Le pont est relevé : la route du nord est ouverte', 3); snd2('construit', .9); }
  if (m.t2 === 'badruk') { badrukEvt(m); return; }
  if (m.t2 === 'forge') toast('🔨 La forge du hameau se rallume : Brun s\'y met à l\'ouvrage', 3);
  if (m.t2 === 'puits') toast('Les villageois creusent un puits au cœur du hameau', 2.6);
  if (m.t2 === 'repli') toast('☀️ L\'aube : les assaillants se replient', 2.6);
  if (m.t2 === 'bilan') {
    const L = [`⚔️ <b>${m.tues}</b> assaillant${m.tues > 1 ? 's' : ''} abattu${m.tues > 1 ? 's' : ''} sur ${m.total}`, m.perdus ? `🏚️ <b>${m.perdus}</b> bâtiment${m.perdus > 1 ? 's' : ''} perdu${m.perdus > 1 ? 's' : ''}` : '🏰 Aucun bâtiment perdu', m.or ? `💰 <b>+${m.or}</b> or d'impôt ce matin` : ''].filter(Boolean);
    if (navigator.vibrate && vibrer()) navigator.vibrate([30, 60, 30]);
    montrer({ k: 'Aube du jour ' + m.jour, titre: m.etoile ? '⭐ Nuit parfaite !' : m.tues >= m.total ? 'La nuit est tenue' : 'Tu as tenu jusqu\'à l\'aube', texte: L.join('<br>') + (m.etoile ? `<br><span style="color:#FFD25A">Une étoile de plus : ${m.etoiles} ⭐ en tout.</span>` : ''), bouton: 'Au travail !',
      apres: () => { const me = D.h && D.h[D.vous]; if (me && m.or) voler('or', me.x, me.y - 120, Math.min(8, Math.ceil(m.or / 4))); snd2('bourse', .7); } });
  }
  if (m.t2 === 'alerte') { toast(m.ch >= 8 ? '🌙 Cette nuit, les Écorcheurs viendront. Rentre au hameau !' : m.ch <= 3 ? '🌙 Cette nuit, des pillards rôdent. Garde ton hameau !' : '🌙 Cette nuit, les hommes du baron attaquent. Prépare la défense !', 4); snd2('cloche', .6); }
  if (m.t2 === 'vague') {
    setTimeout(() => montrerCarte('raid'), 1500);
    if (m.j === 1) { toast(D.ch >= 8 ? 'Les Écorcheurs passent le fleuve !' : 'Les hommes du baron attaquent ! (' + m.n + ')', 3.2); snd2('cor-ennemi', .8); }
    else { toast('Des pillards approchent du hameau !', 3); snd2('cor-ennemi', .6); }
  }
}

// ---------------------------------------------------------------- objectifs (dans un coin, discrets)
export function texteObjectif() {
  const L = D.objs || []; if (!L.length) return D.ch >= 10 ? '🏰 Ton fief' : '';
  const i = L.findIndex(o => !o.fait);
  if (i < 0) return '🎯 ' + (D.ch === 7 ? 'Fais tomber le château' : 'Chapitre accompli');
  const o = L[i]; return `🎯 ${o.txt}${o.prog ? ' (' + o.prog + ')' : ''}`;
}
export function panneauObjectifs(ouvrirPanel) {
  const L = D.objs || [];
  const C = CHAPITRES[D.ch];
  let h = `<h3>${C ? nomChapitre(D.ch) + ' — ' + C.titre : 'Ton fief'}</h3>`;
  if (!L.length) h += '<p>La vallée est libre. Bâtis, améliore, explore : ton fief est à toi.</p>';
  h += '<div>' + L.map(o => `<div class="o${o.fait ? ' fait' : ''}"><i>${o.fait ? '✅' : '▫️'}</i><span>${o.txt}${o.prog && !o.fait ? ' · ' + o.prog : ''}<small>${o.aide}</small></span></div>`).join('') + '</div>';
  h += '<div class="act"><button class="btn sec" id="cobjok">Fermer</button></div>';
  ouvrirPanel(h, 'objs');
  const b = document.getElementById('cobjok'); if (b) b.onclick = () => ouvrirPanel.fermer();
}

// ---------------------------------------------------------------- les terres connues
export function limiteActuelle() { return D.camp && D.camp.limite; }
export function borne(p) {
  const L = limiteActuelle(); if (!L || (!L.rx && L.yMin == null)) return p;
  if (L.yMin != null) { if (p.y < L.yMin) p.y = L.yMin; return p; }
  const dx = (p.x - L.x) / L.rx, dy = (p.y - L.y) / L.ry, d = Math.hypot(dx, dy);
  if (d > 1) { p.x = L.x + dx / d * L.rx; p.y = L.y + dy / d * L.ry; if (!(D.limT > 0)) { D.limT = 9; toast('Au-delà : des terres inconnues. L\'histoire t\'y mènera.', 2.6); } }
  return p;
}
// voile sombre hors des terres connues, et un liseré doré à la frontière
export function dessinerLimite(vx0, vy0, vx1, vy1) {
  const L = limiteActuelle(); if (!L || (!L.rx && L.yMin == null)) return;
  ctx.save();
  if (L.yMin != null) {
    if (vy0 < L.yMin) { const g = ctx.createLinearGradient(0, L.yMin - 260, 0, L.yMin); g.addColorStop(0, 'rgba(20,14,34,.72)'); g.addColorStop(1, 'rgba(20,14,34,0)'); ctx.fillStyle = 'rgba(20,14,34,.72)'; ctx.fillRect(vx0, vy0, vx1 - vx0, L.yMin - 260 - vy0); ctx.fillStyle = g; ctx.fillRect(vx0, L.yMin - 260, vx1 - vx0, 260); }
    ctx.restore(); return;
  }
  ctx.beginPath(); ctx.rect(vx0 - 10, vy0 - 10, vx1 - vx0 + 20, vy1 - vy0 + 20); ctx.ellipse(L.x, L.y, L.rx + 120, L.ry + 120, 0, 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(20,14,34,.62)'; ctx.fill('evenodd');
  ctx.beginPath(); ctx.ellipse(L.x, L.y, L.rx + 120, L.ry + 120, 0, 0, 7); ctx.strokeStyle = 'rgba(20,14,34,.35)'; ctx.lineWidth = 220; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(L.x, L.y, L.rx + 10, L.ry + 10, 0, 0, 7); ctx.setLineDash([26, 22]); ctx.lineDashOffset = -G.t * 12; ctx.strokeStyle = 'rgba(255,226,168,.45)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();
}
export function avancerCampagne(dt) { if (D.limT > 0) D.limT -= dt; avancerBadruk(dt); majBoutonRuine(); }

// ---------------------------------------------------------------- décor de la campagne
// les errants autour de leurs feux, la ruine du donjon, les ponts effondrés
export function dessinCampagne(L, vis, voit) {
  if (!D.camp) return;
  dessinerBadruk(L);
  dessinerRuine(L, vis);
  dessinerBannieres(L, vis);
  const Mo = D.camp.monture;
  if (Mo && !Mo.pris && vis(Mo.x, Mo.y) && voit(Mo.x, Mo.y)) L.push([Mo.y, () => {
    const sh = 'duel/troupe-cavalier-vert';
    if (IMG[sh] && IMG[sh].width) { shadow(Mo.x, Mo.y, 64); drawCell(sh, 2, 0, Mo.x, Mo.y, .5 * .85); } else if (!IMG[sh]) charge1(sh);
    const me = D.h[D.vous];
    if (me && Math.hypot(me.x - Mo.x, me.y - Mo.y) < 700) { const y = Mo.y - 125 - Math.abs(Math.sin(G.t * 3)) * 6; ctx.save(); ctx.font = 'bold 15px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; const t = '🐴 Un cheval sellé ?', w = ctx.measureText(t).width + 24; ctx.fillStyle = 'rgba(35,26,54,.88)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(Mo.x - w / 2, y - 22, w, 30, 10) : ctx.rect(Mo.x - w / 2, y - 22, w, 30); ctx.fill(); ctx.fillStyle = '#F7D9A8'; ctx.fillText(t, Mo.x, y - 2); ctx.restore(); }
  }]);
  const E = D.camp.errants || [];
  LIEUX.errants.forEach((p, i) => {
    if (!E[i] || !vis(p.x, p.y) || !voit(p.x, p.y)) return;
    L.push([p.y - 5, () => { shadow(p.x + 40, p.y, 70); drawStatic('feu-errant', p.x + 40, p.y + 4, 120); }]);
    L.push([p.y + 30, () => {
      const o = { skin: skinErrant(i), dir: 2 }, t = G.t + i;
      if (typeof drawVil === 'function' && drawVil(o, 'repos', reposFrame(t), p.x - 30, p.y + 30, .73)) {} else drawCell('errant', 2, 0, p.x - 30, p.y + 30, .82);
      const me = D.h[D.vous];
      if (me && Math.hypot(me.x - p.x, me.y - p.y) < 520) { const y = p.y - 105 - Math.abs(Math.sin(G.t * 3)) * 6; ctx.fillStyle = 'rgba(35,26,54,.86)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(p.x - 104, y - 26, 148, 30, 10) : ctx.rect(p.x - 104, y - 26, 148, 30); ctx.fill(); ctx.fillStyle = '#F7D9A8'; ctx.font = 'bold 14px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Approche-toi', p.x - 30, y - 6); }
    }]);
  });
}
// la vague de la nuit qui vient : des bannières rouges là où elle entrera, et son nombre
export function prochaineAttaque() { return D && D.camp && D.camp.prochaine; }
function dessinerBannieres(L, vis) {
  const P = prochaineAttaque(); if (!P || !vis(P.x, P.y)) return;
  L.push([P.y, () => {
    for (let k = -1; k <= 1; k++) {
      const x = P.x + k * 90, y = P.y + Math.abs(k) * 24, w = Math.sin(G.t * 4 + k) * 6;
      ctx.save(); ctx.strokeStyle = '#3A2A1A'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 150); ctx.stroke();
      ctx.fillStyle = '#B3262B'; ctx.beginPath(); ctx.moveTo(x, y - 150); ctx.quadraticCurveTo(x + 40, y - 140 + w, x + 78, y - 128 + w); ctx.lineTo(x + 6, y - 96); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#E8C66A'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    }
    const txt = '⚔️ ' + P.n + (P.j === -1 ? ' pillards' : ' assaillants') + ' cette nuit';
    ctx.save(); ctx.font = 'bold 18px Trebuchet MS, sans-serif'; const tw = ctx.measureText(txt).width + 26, y = P.y - 190;
    ctx.fillStyle = 'rgba(90,16,20,.9)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(P.x - tw / 2, y - 24, tw, 34, 12) : ctx.rect(P.x - tw / 2, y - 24, tw, 34); ctx.fill();
    ctx.fillStyle = '#FFE2A8'; ctx.textAlign = 'center'; ctx.fillText(txt, P.x, y - 1); ctx.restore();
  }]);
}
// la ruine à relever : un anneau doré qui respire et une bulle « Touche-moi » ; près d'elle, un gros bouton
function ruineAFaire() { if (!D.camp || !D.camp.ruine || !D.S || D.camp.feu === false) return null; const b = donjonDe(D.S, D.vous); return b && b.ch == null ? b : null; }
function dessinerRuine(L, vis) {
  const b = ruineAFaire(); if (!b) return; const c = centreBat(b); if (!vis(c.x, c.y)) return;
  L.push([c.y + 200, () => {
    const t = G.t, k = (t * .8) % 1;
    ctx.save(); ctx.strokeStyle = `rgba(255,210,90,${.8 * (1 - k)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(c.x, c.y + 40, 200 + k * 60, (200 + k * 60) * .5, 0, 0, 7); ctx.stroke(); ctx.restore();
    const y = c.y - 260 - Math.abs(Math.sin(t * 3)) * 10, txt = '👆 Touche la ruine pour la relever';
    ctx.save(); ctx.font = 'bold 17px Trebuchet MS, sans-serif'; const w = ctx.measureText(txt).width + 28;
    ctx.fillStyle = 'rgba(35,26,54,.9)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(c.x - w / 2, y - 26, w, 36, 12) : ctx.rect(c.x - w / 2, y - 26, w, 36); ctx.fill();
    ctx.strokeStyle = '#FFD25A'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#FFE2A8'; ctx.textAlign = 'center'; ctx.fillText(txt, c.x, y - 2); ctx.restore();
  }]);
}
function majBoutonRuine() {
  let el = document.getElementById('cruine');
  const b = ruineAFaire(), me = D.h && D.h[D.vous], c = b && centreBat(b);
  const voir = b && me && Math.hypot(me.x - c.x, me.y - c.y) < 520 && !document.querySelector('.rpanel:not(.hidden)');
  if (!voir) { if (el) el.style.display = 'none'; return; }
  if (!el) {
    el = document.createElement('button'); el.id = 'cruine'; el.className = 'btn';
    el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 88px);z-index:6;font-size:18px;padding:12px 20px;box-shadow:0 6px 18px rgba(0,0,0,.45);animation:rpouls 1.4s ease-in-out infinite';
    const st = document.createElement('style'); st.textContent = '@keyframes rpouls{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.06)}}'; document.head.appendChild(st);
    el.onclick = () => { const bb = ruineAFaire(); if (!bb) return; envoyer({ t: 'amel', id: bb.id }); el.style.display = 'none'; };
    document.body.appendChild(el);
  }
  const r = (D.S.res && D.S.res[D.vous]) || { bois: 0 }, ok = r.bois >= 40;
  const txt = ok ? '🔨 Relever le donjon · 40 bois' : `🪵 Il faut 40 bois (tu en as ${Math.floor(r.bois)})`;
  if (el.textContent !== txt) el.textContent = txt;
  el.disabled = !ok; el.style.display = '';
}
// le donjon du joueur : une ruine tant qu'il n'est pas relevé ; celui d'en face : le château de Corvin, puis le repaire
export function imageDonjon(j, nv) {
  if (!D.camp) return null;
  if (j === D.vous && D.camp.ruine) return 'ruine1';
  const I = D.camp.imgDonjon; if (I && I[j]) return I[j];
  return null;
}
export function positionDonjon(j) {
  if (!D.S) return null; const b = donjonDe(D.S, j); if (!b || b.cache) return { cache: true }; return centreBat(b);
}
export function pontCasse(i) { return !!(D.camp && D.camp.ponts && D.camp.ponts[i]); }
export function feuAllume() { return !D.camp || D.camp.feu !== false; }

// ---------------------------------------------------------------- pause
export function pause() {
  envoyer({ t: 'pause', on: true });
  let el = document.getElementById('cpause'); if (!el) { el = document.createElement('div'); el.id = 'cpause'; document.body.appendChild(el); }
  el.innerHTML = `<div class="c"><h2>Pause</h2><p style="opacity:.8">${nomChapitre(D.ch)} — ${(CHAPITRES[D.ch] || { titre: 'Ton fief' }).titre}</p><button class="btn" id="cpr">Reprendre</button><button class="btn sec" id="cpo" style="background:#45386A;color:#F7EFDF">Objectifs</button><button class="btn sec" id="cpv" style="background:#45386A;color:#F7EFDF">📳 Vibrations : ${vibrer() ? 'oui' : 'non'}</button><button class="btn sec" id="cpq" style="background:#7A2E2E;color:#F7EFDF">Sauvegarder et quitter</button></div>`;
  el.classList.remove('hidden');
  document.getElementById('cpr').onclick = () => { el.classList.add('hidden'); envoyer({ t: 'pause', on: false }); };
  document.getElementById('cpv').onclick = e => { const on = !vibrer(); try { localStorage.setItem('exr-vibre', on ? '1' : '0'); } catch (x) {} e.target.textContent = '📳 Vibrations : ' + (on ? 'oui' : 'non'); if (on && navigator.vibrate) navigator.vibrate(30); };
  document.getElementById('cpo').onclick = () => { el.classList.add('hidden'); envoyer({ t: 'pause', on: false }); if (ui && ui.objectifs) ui.objectifs(); };
  document.getElementById('cpq').onclick = () => { el.classList.add('hidden'); if (ui && ui.quitter) ui.quitter(); };
}
export function brancherUI(o) { ui = o; }

// ---------------------------------------------------------------- fin
function finCampagne(gagne, m) {
  let el = document.getElementById('cfin'); if (!el) { el = document.createElement('div'); el.id = 'cfin'; document.body.appendChild(el); }
  if (gagne) {
    el.innerHTML = `<div class="c"><img src="a/ico-couronne.webp" alt="" style="width:110px;margin:-6px auto 2px;display:block"><h2 style="color:#FFE2A8">Victoire !</h2><p>Corvin est tombé, les Écorcheurs sont dispersés : la vallée est libre. Parti d'une ruine, le prince a rebâti un royaume en ${m.jours} jour${m.jours > 1 ? 's' : ''}.</p><p class="q">« Ce n'est pas le nom ou les richesses qui font un prince, mais la grandeur de son âme. »</p><button class="btn" id="cfc">Continuer dans ton fief</button><button class="btn" id="cfa" style="background:#45386A;color:#F7EFDF">Retour à l'accueil</button></div>`;
    try { localStorage.setItem('castellum-victoire', '1'); } catch (e) {}
    if (window.EXR_SIGNAL) window.EXR_SIGNAL('victoire');
    if (typeof musicNow === 'function') musicNow('victoire');
  } else {
    el.innerHTML = `<div class="c"><h2 style="color:#FF9C8A">Le donjon est tombé…</h2><p>Les hommes du baron ont pris ton donjon. Mais un prince se relève : reprends à l'aube du dernier jour.</p><button class="btn" id="cfd">Reprendre à l'aube</button><button class="btn" id="cfa" style="background:#45386A;color:#F7EFDF">Retour à l'accueil</button></div>`;
    if (typeof musicNow === 'function') musicNow('defaite');
  }
  el.classList.remove('hidden');
  const c = document.getElementById('cfc'); if (c) c.onclick = () => { el.classList.add('hidden'); toast('La vallée est à toi. Bâtis, améliore, fais grandir ton fief.', 4); };
  const d = document.getElementById('cfd'); if (d) d.onclick = () => { el.classList.add('hidden'); if (ui && ui.aube) ui.aube(); };
  document.getElementById('cfa').onclick = () => { el.classList.add('hidden'); if (ui && ui.quitter) ui.quitter(); };
}
export function fermerTout() { for (const id of ['crecit', 'cpause', 'cfin']) { const e = document.getElementById(id); if (e) e.classList.add('hidden'); } file.length = 0; }

// ---------------------------------------------------------------- Badruk (le secret de la campagne)
{ const i = new Image(); i.onload = () => { IMG.badruk = i; }; i.src = 'a/badruk.webp'; if (typeof SHEETS !== 'undefined') SHEETS.badruk = 7; }
function badrukEvt(m) {
  if (m.genre === 'bourse') { snd2('decouverte', .8); }
  if (m.e === 'vient') { D.badruk = { x: m.x, y: m.y, etat: 'vient', t: 0, dir: 0, anim: 0 }; if (!D.badrukVu) toast('Quelqu\'un approche…', 2); else toast('Badruk est dans les parages…', 2.2); snd2('carte', .4); return; }
  const B = D.badruk || (D.badruk = { x: m.x || 0, y: m.y || 0, dir: 0, anim: 0 }); B.t = 0;
  if (m.e === 'parle') {
    B.etat = 'parle'; if (m.x != null) { B.x = m.x; B.y = m.y; } B.phrase = m.phrase; D.badrukVu = true;
    if (m.genre === 'cadeau') { setTimeout(() => { voler(m.k, B.x, B.y - 60, Math.min(10, Math.ceil(m.n / 5))); toast('Badruk te laisse ' + m.n + ' ' + m.k, 2.6); }, 900); }
    if (m.genre === 'aide') toast(m.aide === 'chantier' ? 'Badruk a fini ton chantier' : m.aide === 'renfort' ? 'Deux lanciers rejoignent ton armée' : 'Badruk soigne tes blessures', 2.6);
    snd2('decouverte', .6);
  }
  if (m.e === 'part') { B.etat = 'part'; B.phrase = m.rate ? 'Trop lent, prince. Une autre fois, peut-être.' : null; if (m.rate) toast('Badruk s\'éloigne…', 2); }
  if (m.e === 'fin') D.badruk = null;
}
function avancerBadruk(dt) {
  if (D.camp && D.camp.badruk && !D.badruk) D.badruk = { ...D.camp.badruk, t: 0, dir: 0, anim: 0 };
  const B = D.badruk, me = D.h && D.h[D.vous]; if (!B || !me) return;
  B.t += dt; B.anim += dt; const dx = me.x - B.x, dy = me.y - B.y, l = Math.hypot(dx, dy) || 1;
  if (B.etat === 'vient' && l > 125) { B.x += dx / l * 150 * dt; B.y += dy / l * 150 * dt; B.dir = dirCol(dx, dy); B.bouge = true; }
  else if (B.etat === 'part') { B.x -= dx / l * 190 * dt; B.y -= dy / l * 190 * dt; B.dir = dirCol(-dx, -dy); B.bouge = true; B.a = Math.max(0, 1 - Math.max(0, B.t - 3.5) / 1.5); }
  else { B.bouge = false; B.dir = dirCol(dx, dy); }
}
function dessinerBadruk(L) {
  const B = D.badruk; if (!B) return;
  L.push([B.y, () => {
    ctx.save(); if (B.a != null) ctx.globalAlpha = B.a;
    shadow(B.x, B.y, 46);
    drawCell('badruk', B.dir || 0, B.bouge ? 1 + Math.floor(B.anim * 10) % 6 : 0, B.x, B.y, .66);
    ctx.font = 'bold 16px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(35,26,54,.9)'; ctx.fillStyle = '#F0A25A';
    ctx.strokeText('Badruk', B.x, B.y + 28); ctx.fillText('Badruk', B.x, B.y + 28);
    if (B.phrase) { const me = D.h && D.h[D.vous], k = 1 / (ZOOM * .92 * (D.zk || 1)); bulle(B.x, Math.min(B.y, me ? me.y : B.y) - 118, B.phrase.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'), k); }
    ctx.restore();
  }]);
}
function bulle(x, y, txt, k) {
  // la bulle garde la même taille à l'écran quel que soit le zoom
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); x = 0; y = 0;
  ctx.font = '600 15px Trebuchet MS, sans-serif'; const mots = txt.split(' '), lignes = []; let l = '';
  for (const m of mots) { const t = l ? l + ' ' + m : m; if (ctx.measureText(t).width > 230 && l) { lignes.push(l); l = m; } else l = t; }
  if (l) lignes.push(l);
  const w = Math.max(...lignes.map(t => ctx.measureText(t).width)) + 24, h = lignes.length * 19 + 16, x0 = x - w / 2, y0 = y - h;
  ctx.fillStyle = 'rgba(247,239,223,.97)'; ctx.strokeStyle = '#8A3A1E'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, y0, w, h, 12) : ctx.rect(x0, y0, w, h); ctx.moveTo(x - 9, y0 + h); ctx.lineTo(x, y0 + h + 12); ctx.lineTo(x + 9, y0 + h); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#231A36'; ctx.textAlign = 'center'; lignes.forEach((t, i) => ctx.fillText(t, x, y0 + 22 + i * 19));
  ctx.restore();
}
