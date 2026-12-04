// Ex Ruinis — serveur de duel (Cloudflare Worker + Durable Object).
// Chaque partie est une « salle » identifiée par un code de 4 lettres. La salle fait tourner
// la partie elle-même : si un joueur ferme l'appli, son royaume continue d'exister.
import { genCarte, heroDepart, reglagesPropres, codeValide, HEROS, VERSION } from '../../duel/monde.js';
import { initEco, grilleAvecBat, vilCompact, ecoCompact, STOCK, indexMurs } from '../../duel/regles.js';
import { uniCompact } from '../../duel/combat.js';
import { pasPartie, commandeJoueur, COMMANDES } from '../../duel/partie.js';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': '*' };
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
    // la fréquentation : un compteur anonyme (un identifiant tiré au hasard par appareil, rien d'autre)
    if (url.pathname === '/stats' || url.pathname === '/stats/evt' || url.pathname === '/stats.json') return env.STATS.get(env.STATS.idFromName('stats')).fetch(req);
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
    this.s.eau = this.carte.eau; this.s.murGrid = null; if (!this.s.ponts) this.s.ponts = this.carte.riviere ? this.carte.riviere.ponts.map(b => ({ x: b.x, y: b.y, larg: this.carte.riviere.larg })) : [];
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
      this.s = { code, graine: g[0], reglages: reglagesPropres(Object.fromEntries(p)), joueurs: [], phase: 'attente', t: 0, cree: Date.now(), mode: 'duel' };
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
    } else if (COMMANDES.includes(m.t)) {
      const err = commandeJoueur(this.s, this.carte, idx, m);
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
      const P = { s: S, carte: this.carte, grille: this.grille }, evts = pasPartie(P, dt);
      this.grille = P.grille; if (evts.batChange) this.envoieEco();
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

// ---------------------------------------------------------------- fréquentation
const EVTS = ['visite', 'campagne', 'duel', 'chapitre', 'victoire'];
const jour = t => new Date(t).toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' }); // AAAA-MM-JJ, heure de Paris
export class Stats {
  constructor(state, env) { this.st = state.storage; this.env = env; }
  async fetch(req) {
    const url = new URL(req.url);
    // les prénoms ne s'affichent qu'avec la clé secrète STATS_CLE (réglée dans Cloudflare) : ?cle=…
    const admin = !!(this.env && this.env.STATS_CLE && url.searchParams.get('cle') === this.env.STATS_CLE);
    if (url.pathname === '/stats/evt' && req.method === 'POST') {
      let o; try { const t = await req.text(); if (t.length > 300) return json({ ok: false }, 413); o = JSON.parse(t); } catch (e) { return json({ ok: false }, 400); }
      const id = String(o.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 12), e = String(o.e || '');
      if (id.length < 6 || !EVTS.includes(e)) return json({ ok: false }, 400);
      // la fiche du joueur : son prénom s'il l'a donné, sa dernière visite, le chapitre le plus loin, ses duels
      const nom = String(o.nom || '').replace(/[<>&"]/g, '').trim().slice(0, 18), pk = 'p:' + id, P = (await this.st.get(pk)) || { nom: '', premier: Date.now(), vu: 0, ch: 0, duels: 0, victoires: 0 };
      if (nom) P.nom = nom; P.vu = Date.now();
      if (e === 'chapitre') P.ch = Math.max(P.ch, Math.min(10, +o.ch || 1)); if (e === 'duel') P.duels++; if (e === 'victoire') P.victoires++;
      await this.st.put(pk, P);
      const d = jour(Date.now()), k = 'j:' + d, J = (await this.st.get(k)) || { joueurs: [], visites: 0, campagne: 0, duel: 0, victoire: 0, chapitres: {} };
      if (e === 'visite') { J.visites++; if (!J.joueurs.includes(id) && J.joueurs.length < 5000) J.joueurs.push(id); if (!(await this.st.get('id:' + id))) { await this.st.put('id:' + id, d); await this.st.put('total', ((await this.st.get('total')) || 0) + 1); } }
      else if (e === 'chapitre') { const c = Math.max(1, Math.min(10, +o.ch || 1)); J.chapitres[c] = (J.chapitres[c] || 0) + 1; }
      else J[e]++;
      await this.st.put(k, J);
      return json({ ok: true });
    }
    const L = [];
    for (let i = 0; i < 30; i++) { const d = jour(Date.now() - i * 86400e3), J = await this.st.get('j:' + d); if (J) L.push({ jour: d, joueurs: J.joueurs.length, visites: J.visites, campagne: J.campagne, duel: J.duel, victoire: J.victoire || 0, chapitres: J.chapitres }); }
    const total = (await this.st.get('total')) || 0;
    const P = admin ? [...(await this.st.list({ prefix: 'p:' })).values()].sort((a, b) => b.vu - a.vu).slice(0, 60) : [];
    const quand = t => { const m = (Date.now() - t) / 60000; return m < 60 ? `il y a ${Math.max(1, Math.round(m))} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : new Date(t).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit' }); };
    if (url.pathname === '/stats.json') return json({ joueursDifferents: total, jours: L.map(({ jour, joueurs, visites, campagne, duel, victoire, chapitres }) => ({ jour, joueurs, visites, campagne, duel, victoire, chapitres })), ...(admin ? { joueurs: P } : {}) });
    const ch = o => Object.entries(o || {}).sort((a, b) => a[0] - b[0]).map(([c, n]) => `<span>ch.${c}&nbsp;:&nbsp;${n}</span>`).join(' ') || '–';
    const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ex Ruinis — fréquentation</title>
<style>body{margin:0;background:#231A36;color:#F7EFDF;font-family:Trebuchet MS,sans-serif;padding:18px}h1{color:#FFE2A8;margin:0 0 4px;font-size:26px}p{color:#D9CCE8;margin:4px 0 14px}
.k{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0 18px}.k div{background:#352A55;border-radius:14px;padding:10px 14px}.k b{display:block;font-size:26px;color:#FFE2A8}
table{border-collapse:collapse;width:100%;font-size:14px}.w{overflow-x:auto}th,td{padding:8px 6px;border-bottom:1px solid #45386A;text-align:right}th:first-child,td:first-child{text-align:left}th{color:#F0A25A;font-weight:700}td span{display:inline-block;margin-left:6px;font-size:13px;color:#D9CCE8}</style></head><body>
<h1>Ex Ruinis — fréquentation</h1><p>Un identifiant tiré au hasard par appareil${admin ? ", et le prénom si le joueur l'a donné" : ''}. Heure de Paris.</p>
<div class="k"><div><b>${total}</b>appareils différents depuis le début</div><div><b>${L[0] && L[0].jour === jour(Date.now()) ? L[0].joueurs : 0}</b>aujourd'hui</div><div><b>${L.reduce((a, j) => a + j.duel, 0)}</b>duels lancés (30 j)</div><div><b>${L.reduce((a, j) => a + j.victoire, 0)}</b>campagnes gagnées (30 j)</div></div>
${admin ? `<h2 style="color:#FFE2A8;font-size:20px;margin:18px 0 6px">Les joueurs</h2><div class="w"><table><tr><th>Prénom</th><th>Vu</th><th>Chapitre</th><th>Duels</th></tr>
${P.map(p => `<tr><td>${p.nom || '<i style="opacity:.6">sans prénom</i>'}${p.victoires ? ' 👑' : ''}</td><td>${quand(p.vu)}</td><td>${p.ch || '–'}</td><td>${p.duels}</td></tr>`).join('') || '<tr><td colspan="4">Personne pour l\'instant.</td></tr>'}</table></div>` : `<p style="margin-top:16px">🔒 Le détail par joueur (prénoms) est réservé : ajoute <b>?cle=</b> suivi de ta clé à l'adresse.</p>`}
<h2 style="color:#FFE2A8;font-size:20px;margin:18px 0 6px">Jour par jour</h2><div class="w"><table><tr><th>Jour</th><th>Joueurs</th><th>Ouvert.</th><th>Camp.</th><th>Duels</th><th>Chapitres</th></tr>
${L.map(j => `<tr><td>${j.jour.slice(8, 10)}/${j.jour.slice(5, 7)}</td><td>${j.joueurs}</td><td>${j.visites}</td><td>${j.campagne}</td><td>${j.duel}</td><td>${ch(j.chapitres)}</td></tr>`).join('') || '<tr><td colspan="6">Pas encore de visite.</td></tr>'}
</table></div><p style="margin-top:14px">Joueurs : appareils différents du jour · Ouvert. : ouvertures du jeu · Camp. : campagnes lancées ou reprises · Chapitres : chapitres commencés.</p></body></html>`;
    return new Response(html, { headers: { ...CORS, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
}
