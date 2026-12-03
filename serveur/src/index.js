// Ex Ruinis — serveur de duel (Cloudflare Worker + Durable Object).
// Chaque partie est une « salle » identifiée par un code de 4 lettres. La salle fait tourner
// la partie elle-même : si un joueur ferme l'appli, son royaume continue d'exister.
import { genCarte, pasHeros, heroDepart, reglagesPropres, codeValide, HEROS, VERSION } from '../../duel/monde.js';
import { initEco, pasEco, commande, grilleAvecBat, vilCompact, ecoCompact, STOCK, indexMurs, repousseMurs } from '../../duel/regles.js';
import { initCombat, pasCombat, commandeCombat, uniCompact } from '../../duel/combat.js';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,OPTIONS', 'Access-Control-Allow-Headers': '*' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

const TICK = 50;            // ms : 20 pas de simulation par seconde
const DIFFUSION = 2;        // un envoi d'état tous les 2 pas (10 par seconde)
const OUBLI = 3 * 86400e3;  // une salle sans activité est effacée au bout de 3 jours

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const m = url.pathname.match(/^\/salle\/([A-Z]{4})(\/info)?$/);
    if (m && codeValide(m[1])) return env.SALLE.get(env.SALLE.idFromName(m[1])).fetch(req);
    if (url.pathname === '/') return json({ jeu: 'Ex Ruinis', version: VERSION });
    return json({ erreur: 'introuvable' }, 404);
  },
};

const propre = (t, n = 18) => String(t || '').replace(/[<>]/g, '').trim().slice(0, n);

export class Salle {
  constructor(state, env) {
    this.state = state; this.env = env;
    this.sockets = new Map(); // websocket -> indice du joueur
    this.s = null; this.boucle = null; this.n = 0;
    this.pret = state.blockConcurrencyWhile(async () => {
      this.s = (await state.storage.get('s')) || null;
      if (this.s) indexMurs(this.s);
      if (this.s) this.prepare();
    });
  }

  prepare() {
    this.carte = genCarte(this.s.graine, this.s.reglages);
    if (!this.s.res) initEco(this.s, this.carte);
    this.grille = grilleAvecBat(this.s, this.carte);
  }

  noeudsChanges() {
    const L = [], N = this.s.noeuds, base = { a: STOCK.bois, r: STOCK.pierre, f: STOCK.or };
    for (const k in N) N[k].forEach((v, i) => { if (v !== base[k]) L.push([k, i, v]); });
    return L;
  }

  liste() {
    const enLigne = new Set(this.sockets.values());
    return this.s.joueurs.map((j, i) => ({ heros: j.heros, nom: j.nom, enLigne: enLigne.has(i) }));
  }

  async fetch(req) {
    await this.pret;
    const url = new URL(req.url);
    const code = url.pathname.split('/')[2];
    if (url.pathname.endsWith('/info')) {
      if (!this.s) return json({ existe: false, code });
      return json({ existe: true, code, reglages: this.s.reglages, phase: this.s.phase, joueurs: this.liste(), version: VERSION });
    }
    if (req.headers.get('Upgrade') !== 'websocket') return json({ erreur: 'websocket attendu' }, 426);

    const p = url.searchParams;
    const pair = new WebSocketPair();
    const [client, ws] = Object.values(pair);
    ws.accept();
    const refuse = raison => { ws.send(JSON.stringify({ t: 'refus', raison })); ws.close(4000, raison); return new Response(null, { status: 101, webSocket: client }); };

    if (+p.get('v') !== VERSION) return refuse('version');
    const id = propre(p.get('id'), 40), heros = p.get('heros');
    if (!id) return refuse('id');
    if (!this.s) {
      if (p.get('creer') !== '1') return refuse('inconnue');
      const g = new Uint32Array(1); crypto.getRandomValues(g);
      this.s = { code, graine: g[0], reglages: reglagesPropres(Object.fromEntries(p)), joueurs: [], phase: 'attente', t: 0, cree: Date.now() };
      this.prepare();
    }
    let idx = this.s.joueurs.findIndex(j => j.id === id);
    if (idx < 0) {
      if (this.s.joueurs.length >= 2) return refuse('complet');
      if (!HEROS[heros]) return refuse('heros');
      if (this.s.joueurs.some(j => j.heros === heros)) return refuse('pris');
      idx = this.s.joueurs.length;
      this.s.joueurs.push({ id, heros, nom: propre(p.get('nom')) || HEROS[heros].nom, ...heroDepart(this.carte, idx) });
    }
    // une seule connexion par joueur : la nouvelle remplace l'ancienne
    for (const [autre, i] of this.sockets) if (i === idx) { try { autre.close(4001, 'remplace'); } catch (e) {} this.sockets.delete(autre); }
    this.sockets.set(ws, idx);
    ws.addEventListener('message', e => this.message(ws, e.data));
    ws.addEventListener('close', () => this.ferme(ws));
    ws.addEventListener('error', () => this.ferme(ws));

    if (this.s.joueurs.length === 2 && this.s.phase === 'attente') this.s.phase = 'jeu';
    ws.send(JSON.stringify({ t: 'init', v: VERSION, code, graine: this.s.graine, reglages: this.s.reglages, vous: idx, phase: this.s.phase, tt: this.s.t, joueurs: this.liste(), etat: this.etat(), v: vilCompact(this.s), eco: ecoCompact(this.s), n: this.noeudsChanges() }));
    this.diffuse({ t: 'joueurs', phase: this.s.phase, joueurs: this.liste() });
    this.demarre();
    await this.sauve();
    return new Response(null, { status: 101, webSocket: client });
  }

  message(ws, data) {
    const idx = this.sockets.get(ws); if (idx == null || !this.s) return;
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    const J = this.s.joueurs[idx];
    if (m.t === 'in') {
      const x = Number(m.x) || 0, y = Number(m.y) || 0, l = Math.hypot(x, y);
      J.ix = l > 1 ? x / l : x; J.iy = l > 1 ? y / l : y;
    } else if (m.t === 'chat') {
      const txt = String(m.txt || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 120), now = Date.now();
      if (txt && now - (J.chatT || 0) > 1200) { J.chatT = now; this.diffuse({ t: 'chat', j: idx, txt }); }
    } else if (['cons', 'amel', 'form', 'rep', 'mur', 'renfort', 'recrue', 'drapeau'].includes(m.t)) {
      const err = ['recrue', 'drapeau'].includes(m.t) ? commandeCombat(this.s, this.carte, idx, J.heros, m) : commande(this.s, this.carte, idx, J.heros, m);
      if (err) ws.send(JSON.stringify({ t: 'msg', txt: err }));
      else {
        if (m.t === 'cons') this.grille = grilleAvecBat(this.s, this.carte);
        this.envoieEco();
      }
    } else if (m.t === 'ping') {
      ws.send(JSON.stringify({ t: 'pong', c: m.c }));
    }
  }

  ferme(ws) {
    const idx = this.sockets.get(ws);
    if (idx == null) return;
    this.sockets.delete(ws);
    const J = this.s && this.s.joueurs[idx]; if (J) { J.ix = 0; J.iy = 0; }
    if (this.s) this.diffuse({ t: 'joueurs', phase: this.s.phase, joueurs: this.liste() });
    if (!this.sockets.size) { clearInterval(this.boucle); this.boucle = null; this.sauve(); }
  }

  demarre() {
    if (this.boucle) return;
    this.dernier = Date.now();
    this.boucle = setInterval(() => this.pas(), TICK);
  }

  pas() {
    const now = Date.now(); const dt = Math.min(0.2, (now - this.dernier) / 1000); this.dernier = now;
    const S = this.s; if (!S) return;
    if (S.phase === 'jeu') {
      S.t += dt;
      S.joueurs.forEach((J, i) => { pasHeros(J, dt, this.grille, this.carte); repousseMurs(S, J, i); });
      const evts = [];
      pasEco(S, this.carte, this.grille, dt, S.joueurs.map(J => J.heros), evts);
      if (!S.unites) initCombat(S, this.carte, S.reglages);
      pasCombat(S, this.carte, this.grille, dt, S.joueurs.map(J => J.heros), evts);
      if (S.batChange) { S.batChange = false; this.grille = grilleAvecBat(S, this.carte); this.envoieEco(); }
      for (const e of evts) this.diffuse({ t: 'evt', ...e });
    }
    this.n++;
    if (this.n % DIFFUSION === 0) this.diffuse({ t: 'e', tt: Math.round(S.t * 1000) / 1000, j: this.etat(), v: vilCompact(S), u: uniCompact(S), fin: S.fin || null });
    if (this.n % 5 === 0) this.envoieEco();
    if (this.n % 200 === 0) this.sauve();
  }

  envoieEco() {
    const S = this.s; this.diffuse({ t: 'eco', ...ecoCompact(S), n: S.change || [] }); S.change = [];
  }

  etat() { return this.s.joueurs.map(J => [Math.round(J.x), Math.round(J.y), J.dir | 0, J.bouge ? 1 : J.travail ? 2 : 0, ...(J.charge ? [J.charge.bois, J.charge.pierre, J.charge.or] : [0, 0, 0]), Math.round((J.pv == null ? 1 : J.pv / J.pvMax) * 100), Math.ceil(J.mort || 0), J.drapeau ? Math.round(J.drapeau.x) : -1, J.drapeau ? Math.round(J.drapeau.y) : -1]); }

  diffuse(o) { const s = JSON.stringify(o); for (const ws of this.sockets.keys()) { try { ws.send(s); } catch (e) {} } }

  async sauve() {
    if (!this.s) return;
    await this.state.storage.put('s', this.s);
    await this.state.storage.setAlarm(Date.now() + OUBLI);
  }

  async alarm() {
    if (this.sockets.size) { await this.state.storage.setAlarm(Date.now() + OUBLI); return; }
    await this.state.storage.deleteAll();
    this.s = null;
  }
}
