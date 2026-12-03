// Ex Ruinis — duel hors ligne contre un bot : la « salle » tourne dans la page, sans serveur.
// Mêmes messages que le serveur Cloudflare, pour tester tout le duel sans connexion.
import { genCarte, pasHeros, heroDepart, reglagesPropres, HEROS, ORDRE_HEROS, VERSION } from './monde.js';
import { initEco, pasEco, commande, grilleAvecBat, vilCompact, ecoCompact, STOCK, BAT, CONSTRUCTIBLES, coutPour, peutPayer, placementOk, mondeVersHex, hexVersMonde, centreBat, donjonDe, capacite, population } from './regles.js';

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
  etat() { return this.s.joueurs.map(J => [Math.round(J.x), Math.round(J.y), J.dir | 0, J.bouge ? 1 : J.travail ? 2 : 0, ...(J.charge ? [J.charge.bois, J.charge.pierre, J.charge.or] : [0, 0, 0])]); }
  envoi(o) { const s = JSON.stringify(o); setTimeout(() => { if (this.ws.onmessage) this.ws.onmessage({ data: s }); }, 0); }
  envoieEco() { const S = this.s; this.envoi({ t: 'eco', ...ecoCompact(S), n: S.change || [] }); S.change = []; }

  recu(data) {
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    const J = this.s.joueurs[0];
    if (m.t === 'in') { const x = +m.x || 0, y = +m.y || 0, l = Math.hypot(x, y); J.ix = l > 1 ? x / l : x; J.iy = l > 1 ? y / l : y; }
    else if (['cons', 'amel', 'form', 'rep'].includes(m.t)) {
      const err = commande(this.s, this.carte, 0, J.heros, m);
      if (err) this.envoi({ t: 'msg', txt: err });
      else { if (m.t === 'cons') this.grille = grilleAvecBat(this.s, this.carte); this.envoieEco(); }
    }
  }

  pas() {
    const now = performance.now(), dt = Math.min(0.2, (now - this.dernier) / 1000); this.dernier = now;
    const S = this.s; S.t += dt;
    this.cerveau(dt);
    for (const J of S.joueurs) pasHeros(J, dt, this.grille, this.carte);
    const evts = [];
    pasEco(S, this.carte, this.grille, dt, S.joueurs.map(J => J.heros), evts);
    for (const e of evts) this.envoi({ t: 'evt', ...e });
    this.n++;
    if (this.n % 2 === 0) this.envoi({ t: 'e', tt: Math.round(S.t * 1000) / 1000, j: this.etat(), v: vilCompact(S) });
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
    if (pop < cap && res.or >= 10 && S.form[j].length < 2) { commande(S, this.carte, j, h, { t: 'form' }); return; }
    // améliorations : le donjon d'abord quand il bloque, sinon une maison
    if (dj.ch == null && dj.niv < 3 && peutPayer(res, coutPour('donjon', dj.niv, h))) { commande(S, this.carte, j, h, { t: 'amel', id: dj.id }); return; }
    const m = a('maison').find(b => b.niv > 0 && b.ch == null && b.niv < dj.niv && peutPayer(res, coutPour('maison', b.niv, h)));
    if (m) { commande(S, this.carte, j, h, { t: 'amel', id: m.id }); return; }
    if (a('maison').length < 6 && peutPayer(res, coutPour('maison', 0, h)) && res.bois > 60) essai('maison', centreBat(dj));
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
  ws.send = d => salle.recu(d);
  ws.close = () => { ws.readyState = 3; salle.fermer(); };
  setTimeout(() => ws.onopen && ws.onopen(), 0);
  return ws;
}
export { STOCK };
