// Ex Ruinis — duel hors ligne contre un bot : la « salle » tourne dans la page, sans serveur.
// Mêmes messages que le serveur Cloudflare, pour tester tout le duel sans connexion.
import { genCarte, pasHeros, heroDepart, reglagesPropres, HEROS, ORDRE_HEROS, VERSION } from './monde.js';
import { initEco, pasEco, commande, grilleAvecBat, vilCompact, ecoCompact, STOCK, BAT, CONSTRUCTIBLES, coutPour, peutPayer, placementOk, mondeVersHex, hexVersMonde, centreBat, donjonDe, capacite, population, repousseMurs, panLibre, DIRS, MUR, SEG } from './regles.js';
import { initCombat, pasCombat, commandeCombat, uniCompact } from './combat.js';

const NOMS_BOT = { prince: 'Prince Aldric', chasseresse: 'Dame Ysolde', chevalier: 'Sire Gauvain', duchesse: 'Duchesse Mahaut' };

class SalleLocale {
  constructor(code, p, ws) {
    this.ws = ws; this.n = 0;
    const g = new Uint32Array(1); crypto.getRandomValues(g);
    const heros = HEROS[p.get('heros')] ? p.get('heros') : 'prince';
    const herosBot = ORDRE_HEROS.filter(h => h !== heros)[Math.floor(Math.random() * 3)];
    this.s = { code, graine: g[0], reglages: reglagesPropres(Object.fromEntries(p)), joueurs: [], phase: 'jeu', t: 0 };
    this.carte = genCarte(this.s.graine, this.s.reglages);
    initEco(this.s, this.carte);
    this.grille = grilleAvecBat(this.s, this.carte);
    this.s.joueurs.push({ id: p.get('id'), heros, nom: p.get('nom') || HEROS[heros].nom, ...heroDepart(this.carte, 0) });
    this.s.joueurs.push({ id: 'bot', heros: herosBot, nom: NOMS_BOT[herosBot], bot: true, ...heroDepart(this.carte, 1) });
    this.bot = { t: 0, cible: null, pause: 0 };
    this.envoi({ t: 'init', v: VERSION, code, graine: this.s.graine, reglages: this.s.reglages, vous: 0, phase: 'jeu', tt: 0, joueurs: this.liste(), etat: this.etat(), v: vilCompact(this.s), eco: ecoCompact(this.s), n: [] });
    this.dernier = performance.now();
    this.boucle = setInterval(() => this.pas(), 50);
  }
  liste() { return this.s.joueurs.map(j => ({ heros: j.heros, nom: j.nom + (j.bot ? ' (bot)' : ''), enLigne: true })); }
  etat() { return this.s.joueurs.map(J => [Math.round(J.x), Math.round(J.y), J.dir | 0, J.bouge ? 1 : J.travail ? 2 : 0, ...(J.charge ? [J.charge.bois, J.charge.pierre, J.charge.or] : [0, 0, 0]), Math.round((J.pv == null ? 1 : J.pv / J.pvMax) * 100), Math.ceil(J.mort || 0), J.drapeau ? Math.round(J.drapeau.x) : -1, J.drapeau ? Math.round(J.drapeau.y) : -1]); }
  envoi(o) { const s = JSON.stringify(o); setTimeout(() => { if (this.ws.onmessage) this.ws.onmessage({ data: s }); }, 0); }
  envoieEco() { const S = this.s; this.envoi({ t: 'eco', ...ecoCompact(S), n: S.change || [] }); S.change = []; }

  recu(data) {
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    const J = this.s.joueurs[0];
    if (m.t === 'in') { const x = +m.x || 0, y = +m.y || 0, l = Math.hypot(x, y); J.ix = l > 1 ? x / l : x; J.iy = l > 1 ? y / l : y; }
    else if (m.t === 'chat') {
      const txt = String(m.txt || '').trim().slice(0, 120); if (!txt) return;
      this.envoi({ t: 'chat', j: 0, txt });
      const R = ['Bien joué !', 'Ha ! Mes murs tiendront.', 'Tu ne passeras pas.', 'On verra à l\'aube…', 'Joli royaume.', 'Mes archers t\'attendent.'];
      setTimeout(() => this.envoi({ t: 'chat', j: 1, txt: R[Math.floor(Math.random() * R.length)] }), 1500 + Math.random() * 2500);
    }
    else if (['cons', 'amel', 'form', 'rep', 'mur', 'renfort', 'recrue', 'drapeau'].includes(m.t)) {
      const err = ['recrue', 'drapeau'].includes(m.t) ? commandeCombat(this.s, this.carte, 0, J.heros, m) : commande(this.s, this.carte, 0, J.heros, m);
      if (err) this.envoi({ t: 'msg', txt: err });
      else { if (m.t === 'cons') this.grille = grilleAvecBat(this.s, this.carte); this.envoieEco(); }
    }
  }

  pas() {
    const now = performance.now(), dt = Math.min(0.2, (now - this.dernier) / 1000); this.dernier = now;
    const S = this.s; S.t += dt;
    this.cerveau(dt);
    S.joueurs.forEach((J, i) => { pasHeros(J, dt, this.grille, this.carte); repousseMurs(S, J, i); });
    const evts = [];
    pasEco(S, this.carte, this.grille, dt, S.joueurs.map(J => J.heros), evts);
    if (!S.unites) initCombat(S, this.carte, S.reglages);
    pasCombat(S, this.carte, this.grille, dt, S.joueurs.map(J => J.heros), evts);
    if (S.batChange) { S.batChange = false; this.grille = grilleAvecBat(S, this.carte); this.envoieEco(); }
    for (const e of evts) this.envoi({ t: 'evt', ...e });
    this.n++;
    if (this.n % 2 === 0) this.envoi({ t: 'e', tt: Math.round(S.t * 1000) / 1000, j: this.etat(), v: vilCompact(S), u: uniCompact(S), fin: S.fin || null });
    if (this.n % 5 === 0) this.envoieEco();
  }

  // ---------------------------------------------------------------- le bot
  cerveau(dt) {
    const S = this.s, B = this.bot, J = S.joueurs[1], j = 1;
    // son héros se promène autour de son camp, et part parfois en exploration
    const camp = this.carte.camps[1];
    if (!B.cible || Math.hypot(B.cible.x - J.x, B.cible.y - J.y) < 60 || (B.pause -= dt) < -14) {
      const loin = Math.random() < .25;
      const a = Math.random() * 6.283, d = loin ? 1500 + Math.random() * 1500 : 300 + Math.random() * 900;
      B.cible = { x: Math.max(200, Math.min(this.carte.w - 200, camp.x + Math.cos(a) * d)), y: Math.max(200, Math.min(this.carte.h - 200, camp.y + Math.sin(a) * d * .7)) };
      B.pause = 0;
    }
    const dx = B.cible.x - J.x, dy = B.cible.y - J.y, l = Math.hypot(dx, dy) || 1;
    J.ix = dx / l * .85; J.iy = dy / l * .85;
    if ((B.t += dt) < 1.2) return;
    B.t = 0;
    const res = S.res[j], h = J.heros;
    // répartition : surtout du bois au début, puis de la pierre
    const n = population(S, j), dj = donjonDe(S, j);
    const pierre = Math.min(n - 1, Math.floor(n * (res.pierre < 60 ? .45 : .3))), or = n >= 6 && Math.random() < .5 ? 1 : 0;
    commande(S, this.carte, j, h, { t: 'rep', bois: n - pierre - or, pierre, or });
    const a = (t) => S.bat.filter(b => b.j === j && b.type === t);
    const pop = n + S.form[j].length, cap = capacite(S, j);
    const essai = (type, pres) => { const p = this.place(type, pres); return p && !commande(S, this.carte, j, h, { t: 'cons', type, ...p }) && (this.grille = grilleAvecBat(S, this.carte)); };
    if (a('atelier').length === 0 && peutPayer(res, coutPour('atelier', 0, h))) { essai('atelier', this.proche(this.carte.arbres, S.noeuds.a)); return; }
    if (pop >= cap && a('maison').filter(b => b.niv === 0).length === 0 && peutPayer(res, coutPour('maison', 0, h))) { essai('maison', centreBat(dj)); return; }
    if (a('carriere').length === 0 && n >= 3 && peutPayer(res, coutPour('carriere', 0, h))) { essai('carriere', this.proche(this.carte.rochers, S.noeuds.r)); return; }
    // armée : une caserne, des soldats, puis l'assaut quand elle est assez nombreuse
    const arm = (S.unites || []).filter(u => u.j === j), adv = this.carte.camps[0];
    if (a('caserne').length === 0 && a('carriere').length && peutPayer(res, coutPour('caserne', 0, h))) { essai('caserne', centreBat(dj)); return; }
    const cas = a('caserne').find(b => b.niv >= 1);
    if (cas && cas.niv < 2 && cas.ch == null && dj.niv >= 2 && peutPayer(res, coutPour('caserne', 1, h))) { commande(S, this.carte, j, h, { t: 'amel', id: cas.id }); return; }
    if (cas && S.formU && S.formU[j].length < 2 && res.or >= 22) { const t = cas.niv >= 2 && Math.random() < .45 ? 'archer' : 'lancier'; if (!commandeCombat(S, this.carte, j, h, { t: 'recrue', type: t })) return; }
    const menace = (S.unites || []).find(u => u.j !== j && Math.hypot(u.x - centreBat(dj).x, u.y - centreBat(dj).y) < 900);
    if (menace) commandeCombat(S, this.carte, j, h, { t: 'drapeau', x: menace.x, y: menace.y });
    else if (arm.length >= 6 + Math.floor(S.t / 600)) commandeCombat(S, this.carte, j, h, { t: 'drapeau', x: adv.x, y: adv.y + 60 });
    else if (arm.length <= 2 && J.drapeau) commandeCombat(S, this.carte, j, h, { t: 'drapeau', rappel: true });
    if (a('tour').length === 0 && n >= 4 && peutPayer(res, coutPour('tour', 0, h))) { const c = centreBat(dj), e = this.carte.camps[0]; essai('tour', { x: c.x + (e.x - c.x) * .18, y: c.y + (e.y - c.y) * .18 }); return; }
    if (!(S.murs || []).some(w => w.j === j) && res.bois > 190 && dj.niv >= 1 && a('maison').length >= 2) { for (const pts of this.anneau()) commande(S, this.carte, j, h, { t: 'mur', pts }); return; }
    const tr = a('tour').find(b => b.niv >= 1 && b.niv < dj.niv && b.ch == null && peutPayer(res, coutPour('tour', b.niv, h)));
    if (tr && res.bois > 80) { commande(S, this.carte, j, h, { t: 'amel', id: tr.id }); return; }
    const cd = dj.ch == null && dj.niv < 3 && coutPour('donjon', dj.niv, h), epargne = cd && res.bois >= cd.bois * .7 && res.pierre >= cd.pierre * .7 ? cd.or : 0;
    if (pop < cap && res.or >= 10 + epargne && S.form[j].length < 2) { commande(S, this.carte, j, h, { t: 'form' }); return; }
    // améliorations : le donjon d'abord quand il bloque, sinon une maison
    if (dj.ch == null && dj.niv < 3 && peutPayer(res, coutPour('donjon', dj.niv, h))) { commande(S, this.carte, j, h, { t: 'amel', id: dj.id }); return; }
    const m = a('maison').find(b => b.niv > 0 && b.ch == null && b.niv < dj.niv && peutPayer(res, coutPour('maison', b.niv, h)));
    if (m) { commande(S, this.carte, j, h, { t: 'amel', id: m.id }); return; }
    if (cd && res.or >= cd.or) return; // il a l'or du donjon : il garde son bois et sa pierre pour l'amélioration
    if (a('maison').length < 6 && peutPayer(res, coutPour('maison', 0, h)) && res.bois > 60) essai('maison', centreBat(dj));
  }

  // une palissade autour du donjon : une ellipse découpée en pans, en morceaux continus (les arbres font des trous)
  anneau() {
    const S = this.s, c0 = centreBat(donjonDe(S, 1)), rx = 640, ry = 640 * .62, pts = [];
    // points également espacés le long de l'ellipse (pans tous de la même longueur)
    const fin = []; for (let k = 0; k <= 720; k++) { const t = k / 720 * Math.PI * 2; fin.push({ x: c0.x + Math.cos(t) * rx, y: c0.y + Math.sin(t) * ry }); }
    let per = 0; for (let k = 1; k < fin.length; k++) per += Math.hypot(fin[k].x - fin[k - 1].x, fin[k].y - fin[k - 1].y);
    const n = Math.round(per / SEG), pas = per / n; let acc = 0, cible = 0; pts.push(fin[0]);
    for (let k = 1; k < fin.length && pts.length < n; k++) { acc += Math.hypot(fin[k].x - fin[k - 1].x, fin[k].y - fin[k - 1].y); if (acc >= (pts.length) * pas) pts.push(fin[k]); }
    pts.push(pts[0]);
    const morceaux = []; let cur = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      if (panLibre(S, this.carte, 1, pts[i], pts[i + 1])) { if (!cur.length) cur.push(pts[i]); cur.push(pts[i + 1]); }
      else { if (cur.length > 1) morceaux.push(cur); cur = []; }
    }
    if (cur.length > 1) morceaux.push(cur);
    return morceaux.map(m => m.map(p => [Math.round(p.x), Math.round(p.y)]));
  }

  proche(L, stock) {
    const c = centreBat(donjonDe(this.s, 1)); let best = c, bd = 1e9;
    L.forEach((o, i) => { if (stock[i] <= 0) return; const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; best = o; } });
    return best;
  }

  place(type, pres) {
    const h0 = mondeVersHex(pres.x, pres.y);
    for (let R = 1; R < 9; R++) {
      const L = [];
      for (let dq = -R; dq <= R; dq++) for (let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++) L.push([h0.q + dq, h0.r + dr]);
      L.sort(() => Math.random() - .5);
      for (const [q, r] of L) for (let rot = 0; rot < (BAT[type].forme.length > 1 ? 3 : 1); rot++) {
        if (placementOk(this.s, this.carte, 1, type, q, r, rot).every(Boolean)) {
          // laisser un passage : pas collé au donjon
          const c = hexVersMonde(q, r), dj = centreBat(donjonDe(this.s, 1));
          if (Math.hypot(c.x - dj.x, (c.y - dj.y) / .62) < 330) continue;
          return { q, r, rot };
        }
      }
    }
    return null;
  }

  fermer() { clearInterval(this.boucle); }
}

export function socketLocal(code, params) {
  const ws = { readyState: 1, onmessage: null, onopen: null, onclose: null };
  const salle = new SalleLocale(code, params, ws);
  if (typeof window !== 'undefined') window.SALLE_LOCALE = salle; // pour les tests
  ws.send = d => salle.recu(d);
  ws.close = () => { ws.readyState = 3; salle.fermer(); };
  setTimeout(() => ws.onopen && ws.onopen(), 0);
  return ws;
}
export { STOCK };
export { SalleLocale };
