// Ex Ruinis — duel hors ligne contre un bot : la « salle » tourne dans la page, sans serveur.
// Mêmes messages que le serveur Cloudflare, pour tester tout le duel sans connexion.
import { genCarte, heroDepart, reglagesPropres, HEROS, ORDRE_HEROS, VERSION } from './monde.js';
import { initEco, grilleAvecBat, vilCompact, ecoCompact, STOCK } from './regles.js';
import { initCombat, uniCompact } from './combat.js';
import { pasPartie, commandeJoueur, COMMANDES } from './partie.js';
import { Bot } from './bot.js';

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
    this.s.mode = 'duel'; this.bot = new Bot(1);
    initCombat(this.s, this.carte, this.s.reglages);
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
    else if (COMMANDES.includes(m.t)) {
      const err = commandeJoueur(this.s, this.carte, 0, m);
      if (err) this.envoi({ t: 'msg', txt: err });
      else { if (m.t === 'cons') this.grille = grilleAvecBat(this.s, this.carte); this.envoieEco(); }
    }
  }

  pas() {
    const now = performance.now(), dt = Math.min(0.2, (now - this.dernier) / 1000); this.dernier = now;
    const S = this.s;
    if (!S.fin && this.bot.pas(S, this.carte, dt)) this.envoieEco();
    const P = { s: S, carte: this.carte, grille: this.grille }, evts = pasPartie(P, dt);
    this.grille = P.grille; if (evts.batChange) this.envoieEco();
    for (const e of evts) this.envoi({ t: 'evt', ...e });
    this.n++;
    if (this.n % 2 === 0) this.envoi({ t: 'e', tt: Math.round(S.t * 1000) / 1000, j: this.etat(), v: vilCompact(S), u: uniCompact(S), fin: S.fin || null });
    if (this.n % 5 === 0) this.envoieEco();
  }

  // pour les tests : le joueur est aussi joué par un bot, et on peut avancer le temps d'un coup
  avance(sec, auto) {
    clearInterval(this.boucle);
    if (auto && !this.bot0) this.bot0 = new Bot(0);
    for (let i = 0; i < sec * 20; i++) { if (this.bot0 && !this.s.fin) this.bot0.pas(this.s, this.carte, .05); this.dernier = performance.now() - 50; this.pas(); }
    this.boucle = setInterval(() => this.pas(), 50);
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
