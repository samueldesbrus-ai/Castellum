// Ex Ruinis — le bot : un adversaire automatique qui joue comme un humain pressé.
// Utilisé par la salle hors ligne (duel contre un bot) et par les simulations d'équilibrage.
// Il peut tenir n'importe quel camp j.
import { commande, coutPour, peutPayer, placementOk, mondeVersHex, hexVersMonde, centreBat, donjonDe, capacite, population, panLibre, BAT, SEG, chargeHeros, capHeros, COR } from './regles.js';
import { commandeCombat, armeeMax, armee, UNITES } from './combat.js';

export class Bot {
  constructor(j, niveau = 1) { this.j = j; this.t = 0; this.cible = null; this.pause = 0; this.niveau = niveau; this.phase = 'recolte'; }

  // le héros du bot : il récolte près de son camp et rapporte au donjon, ou suit son armée à l'assaut
  heros(S, carte, dt) {
    const J = S.joueurs[this.j], j = this.j;
    if (J.mort) { J.ix = 0; J.iy = 0; return; }
    let but = null;
    const dj = centreBat(donjonDe(S, j));
    const men = (S.unites || []).find(u => u.j !== j && Math.hypot(u.x - dj.x, u.y - dj.y) < 900);
    if (men) but = { x: men.x, y: men.y };
    else if (J.drapeau && (S.unites || []).filter(u => u.j === j).length >= 4) but = { x: J.drapeau.x + (j ? 120 : -120), y: J.drapeau.y + 80 };
    else if (chargeHeros(J) >= capHeros(S, j) - 1 || (this.retour && chargeHeros(J) > 0)) { this.retour = true; but = { x: dj.x, y: dj.y + 200 }; }
    else {
      this.retour = false;
      if (!this.arbre || S.noeuds.a[this.arbre.i] <= 0) {
        let best = null, bd = 1e9; carte.arbres.forEach((a, i) => { if (S.noeuds.a[i] <= 0 || (this.evite && this.evite.has(i))) return; const d = Math.hypot(a.x - dj.x, a.y - dj.y); if (d < bd && d > 300) { bd = d; best = { i, x: a.x, y: a.y } } });
        this.arbre = best;
      }
      if (this.arbre) but = { x: this.arbre.x + (this.arbre.x < dj.x ? 50 : -50), y: this.arbre.y + 12, arbre: this.arbre };
    }
    if (!but) { J.ix = 0; J.iy = 0; return; }
    // coincé (un rocher, un tronc) : un pas de côté, puis on change d'arbre
    this.chk = (this.chk || 0) + dt;
    if (this.chk > 1.5) { this.chk = 0; const p = this.pos; this.pos = { x: J.x, y: J.y }; if (p && Math.hypot(J.x - p.x, J.y - p.y) < 25 && (J.ix || J.iy)) { this.cote = -(this.cote || 1); this.det = { t: .8, x: -J.iy * this.cote, y: J.ix * this.cote }; if (but.arbre) { (this.evite || (this.evite = new Set())).add(but.arbre.i); this.arbre = null; } } }
    if (this.det && this.det.t > 0) { this.det.t -= dt; J.ix = this.det.x; J.iy = this.det.y; return; }
    const dx = but.x - J.x, dy = but.y - J.y, l = Math.hypot(dx, dy);
    // assez près de l'arbre pour couper (même portée que la récolte du héros)
    if (but.arbre && Math.hypot(but.arbre.x - J.x, (but.arbre.y - J.y) * 1.4) < 72) { J.ix = 0; J.iy = 0; return; }
    if (l < (but.arbre ? 8 : 30)) { J.ix = 0; J.iy = 0; return; }
    J.ix = dx / l * .9; J.iy = dy / l * .9;
  }

  pas(S, carte, dt) {
    this.heros(S, carte, dt);
    if ((this.t += dt) < 1.0) return false;
    this.t = 0;
    const j = this.j, J = S.joueurs[j], h = J.heros, res = S.res[j];
    const n = population(S, j), dj = donjonDe(S, j), cdj = centreBat(dj);
    const a = t => S.bat.filter(b => b.j === j && b.type === t);
    const fini = t => a(t).some(b => b.niv >= 1);
    const ok = t => !S.permis || S.permis.includes(t); // la campagne débloque les bâtiments chapitre après chapitre
    let change = false;
    const essai = (type, pres) => { const p = this.place(S, carte, type, pres); if (p && !commande(S, carte, j, h, { t: 'cons', type, ...p })) { change = true; return true; } return false; };
    const amel = b => !commande(S, carte, j, h, { t: 'amel', id: b.id });
    // répartition : du bois d'abord, puis de la pierre, un peu d'or si les filons sont sûrs
    // la part de pierre suit les besoins : prochain donjon, atelier de siège, catapultes
    const besoin = { bois: 120, pierre: 30 };
    const plaf = S.plafond || 3, cdn = dj.niv < plaf && coutPour('donjon', dj.niv, h); if (cdn) { besoin.bois += cdn.bois; besoin.pierre += cdn.pierre; }
    if (dj.niv >= 2) { besoin.pierre += 60; besoin.bois += 120; }
    const db = Math.max(0, besoin.bois - res.bois), dp = Math.max(0, besoin.pierre - res.pierre);
    const fp = db + dp > 0 ? Math.max(.12, Math.min(.6, dp / (db + dp))) : .2;
    const pierre = Math.min(n - 1, Math.round(n * fp)), or = n >= 7 && !S.reglagesPillards ? 1 : 0;
    commande(S, carte, j, h, { t: 'rep', bois: n - pierre - or, pierre, or });
    const pop = n + S.form[j].length, cap = capacite(S, j);
    const cd = dj.ch == null && dj.niv < plaf && coutPour('donjon', dj.niv, h);
    // l'or du donjon est mis de côté dès que le bois et la pierre sont presque là
    const garde = cd && res.bois >= cd.bois * .6 && res.pierre >= cd.pierre * .6 ? cd.or : 0;
    // en campagne, l'objectif d'abord : on met de côté tout le prochain donjon
    const g2 = S.mode === 'campagne' && cd ? cd : null;
    const ep = (S.mode === 'campagne' && S.epargne) || { bois: 0, pierre: 0 }; // ce que le joueur met de côté pour son objectif
    const peut = c => c && peutPayer({ bois: res.bois - (g2 ? g2.bois : 0) - (ep.bois || 0), pierre: res.pierre - (g2 ? g2.pierre : 0) - (ep.pierre || 0), or: res.or - garde }, c);
    const arm = (S.unites || []).filter(u => u.j === j);
    const adv = carte.camps[1 - j];

    // 1. défense : une menace près du donjon, toute l'armée y va
    const menace = (S.unites || []).find(u => u.j !== j && Math.hypot(u.x - cdj.x, u.y - cdj.y) < 1000);
    if (menace) commandeCombat(S, carte, j, h, { t: 'drapeau', x: menace.x, y: menace.y });
    else if (S.mode !== 'campagne') { // en campagne, c'est l'histoire qui choisit les cibles
      // 2. l'assaut : quand l'armée est assez grosse (de plus en plus tôt), ou au cor de guerre
      const seuil = S.t > COR ? 5 : S.t > 480 ? 7 : 9;
      if (arm.length >= seuil) { const e = donjonDe(S, 1 - j), c = centreBat(e); commandeCombat(S, carte, j, h, { t: 'drapeau', x: c.x, y: c.y + 80 }); }
      else if (J.drapeau && arm.length <= 2) commandeCombat(S, carte, j, h, { t: 'drapeau', rappel: true });
    }
    // 3. l'économie et l'armée, dans l'ordre de priorité
    if (ok('atelier') && !a('atelier').length && peut(coutPour('atelier', 0, h))) { essai('atelier', this.proche(S, carte.arbres, S.noeuds.a, cdj)); return change; }
    if (pop >= cap - 1 && !a('maison').some(b => b.niv === 0) && peut(coutPour('maison', 0, h))) { essai('maison', cdj); return change; }
    if (pop < cap && res.or >= 8 + garde && S.form[j].length < 2 && n < 9 + 3 * dj.niv) { commande(S, carte, j, h, { t: 'form' }); }
    if (ok('carriere') && !a('carriere').length && n >= 3 && peut(coutPour('carriere', 0, h))) { essai('carriere', this.proche(S, carte.rochers, S.noeuds.r, cdj)); return change; }
    if (cd && peutPayer(res, cd)) { amel(dj); return true; }
    if (ok('caserne') && !a('caserne').length && fini('carriere') && peut(coutPour('caserne', 0, h))) { essai('caserne', { x: cdj.x + (adv.x - cdj.x) * .08, y: cdj.y }); return change; }
    const cas = a('caserne').find(b => b.niv >= 1);
    if (cas && cas.ch == null && cas.niv < dj.niv && peut(coutPour('caserne', cas.niv, h))) { amel(cas); return true; }
    if (ok('siege') && dj.niv >= 2 && !a('siege').length && fini('caserne') && peut(coutPour('siege', 0, h))) { essai('siege', cdj); return change; }
    if (ok('siege') && dj.niv >= 2 && !a('siege').length && fini('caserne')) return change; // il économise pour l'atelier de siège
    if (ok('moulin') && dj.niv >= 2 && !a('moulin').length && peut(coutPour('moulin', 0, h))) { essai('moulin', carte.riviere ? { x: cdj.x, y: cdj.y + (carte.riviere.nord ? -900 : 900) } : cdj); return change; }

    // soldats
    const formU = (S.formU && S.formU[j]) || [];
    if (cas && armee(S, j) < armeeMax(S, j) && formU.filter(f => (f.lieu || 'caserne') === 'caserne').length < 2) {
      const types = ['lancier', ...(cas.niv >= 2 ? ['archer'] : []), ...(cas.niv >= 3 ? ['cavalier'] : [])];
      const t = types[Math.floor(Math.random() * types.length)];
      if (peut(UNITES[t].cout)) commandeCombat(S, carte, j, h, { t: 'recrue', type: t });
    }
    const sg = a('siege').find(b => b.niv >= 1);
    if (sg && arm.filter(u => u.type === 'catapulte').length < 2 && !formU.some(f => f.lieu === 'siege') && peut(UNITES.catapulte.cout)) commandeCombat(S, carte, j, h, { t: 'recrue', type: 'catapulte' });
    if (ok('tour') && !a('tour').length && n >= 4 && peut(coutPour('tour', 0, h))) { essai('tour', { x: cdj.x + (adv.x - cdj.x) * .16, y: cdj.y + (adv.y - cdj.y) * .16 }); return change; }
    if (ok('mur') && !(S.murs || []).some(w => w.j === j) && res.bois > 150 && a('maison').length >= 2 && S.t > 200) { for (const pts of this.anneau(S, carte)) commande(S, carte, j, h, { t: 'mur', pts }); return true; }
    const tr = a('tour').find(b => b.niv >= 1 && b.niv < dj.niv && b.ch == null && peut(coutPour('tour', b.niv, h)));
    if (tr) { amel(tr); return true; }
    const m = a('maison').find(b => b.niv > 0 && b.ch == null && b.niv < dj.niv && peut(coutPour('maison', b.niv, h)));
    if (m && res.bois > 70) { amel(m); return true; }
    const mo = a('moulin').find(b => b.niv > 0 && b.ch == null && b.niv < dj.niv && peut(coutPour('moulin', b.niv, h)));
    if (mo) { amel(mo); return true; }
    if (a('maison').length < 7 && peut(coutPour('maison', 0, h)) && res.bois > 70) essai('maison', cdj);
    return change;
  }

  // une palissade autour du donjon : une ellipse découpée en pans, en morceaux continus (les arbres font des trous)
  anneau(S, carte) {
    const j = this.j, c0 = centreBat(donjonDe(S, j)), rx = 700, ry = 700 * .62, pts = [];
    const fin = []; for (let k = 0; k <= 720; k++) { const t = k / 720 * Math.PI * 2; fin.push({ x: c0.x + Math.cos(t) * rx, y: c0.y + Math.sin(t) * ry }); }
    let per = 0; for (let k = 1; k < fin.length; k++) per += Math.hypot(fin[k].x - fin[k - 1].x, fin[k].y - fin[k - 1].y);
    const n = Math.round(per / SEG), pas = per / n; let acc = 0; pts.push(fin[0]);
    for (let k = 1; k < fin.length && pts.length < n; k++) { acc += Math.hypot(fin[k].x - fin[k - 1].x, fin[k].y - fin[k - 1].y); if (acc >= pts.length * pas) pts.push(fin[k]); }
    pts.push(pts[0]);
    const morceaux = []; let cur = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      if (panLibre(S, carte, j, pts[i], pts[i + 1])) { if (!cur.length) cur.push(pts[i]); cur.push(pts[i + 1]); }
      else { if (cur.length > 1) morceaux.push(cur); cur = []; }
    }
    if (cur.length > 1) morceaux.push(cur);
    return morceaux.filter(m => m.length > 2).map(m => m.map(p => [Math.round(p.x), Math.round(p.y)]));
  }

  proche(S, L, stock, c) {
    let best = c, bd = 1e9;
    L.forEach((o, i) => { if (stock[i] <= 0) return; const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; best = o; } });
    return best;
  }

  place(S, carte, type, pres) {
    const j = this.j, h0 = mondeVersHex(pres.x, pres.y), dj = centreBat(donjonDe(S, j));
    for (let R = 1; R < 10; R++) {
      const L = [];
      for (let dq = -R; dq <= R; dq++) for (let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++) L.push([h0.q + dq, h0.r + dr]);
      L.sort(() => Math.random() - .5);
      for (const [q, r] of L) for (let rot = 0; rot < (BAT[type].forme.length > 1 ? 3 : 1); rot++) {
        if (!placementOk(S, carte, j, type, q, r, rot).every(Boolean)) continue;
        const c = hexVersMonde(q, r);
        if (Math.hypot(c.x - dj.x, (c.y - dj.y) / .62) < 330) continue; // laisser un passage autour du donjon
        return { q, r, rot };
      }
    }
    return null;
  }
}
