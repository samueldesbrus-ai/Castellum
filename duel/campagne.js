// Ex Ruinis — la campagne solo, sur le même moteur que le duel (hexagones, bâtiments, combat).
// Le prince (camp 0) contre le baron Corvin (camp 1, un vrai royaume fortifié), puis les Écorcheurs
// au-delà du fleuve. Un « metteur en scène » déroule les chapitres, les objectifs, les nuits d'attaque.
// La salle tourne dans la page, comme le duel contre un bot ; elle se sauvegarde dans le navigateur.
import { genCarte, heroDepart, VERSION, distRiviere } from './monde.js';
import { placementOk, initEco, grilleAvecBat, vilCompact, ecoCompact, STOCK, BAT, centreBat, donjonDe, mondeVersHex, hexVersMonde, indexMurs, population, CYCLE, JOUR, assurePortes, SEG, MUR, cases, skinErrant } from './regles.js';
import { initCombat, uniCompact, nouvelle, UNITES } from './combat.js';
import { pasPartie, commandeJoueur, COMMANDES } from './partie.js';

export const W = 13000, H = 9000;
export const LIEUX = {
  camp: { x: 2300, y: 5600 }, fort: { x: 10900, y: 5300 }, repaire: { x: 7300, y: 760 },
  avantposte: { x: 7400, y: 5900 },
  cages: { elia: { x: 4300, y: 7350 }, brun: { x: 6100, y: 3950 }, aldric: { x: 8700, y: 7300 } },
  errants: [{ x: 3500, y: 5000 }, { x: 1300, y: 6500 }, { x: 3100, y: 7000 }, { x: 4700, y: 4600 }, { x: 5600, y: 6900 }, { x: 5600, y: 3300 }],
};
const SAUVE = 'exr-campagne', AUBE = 'exr-campagne-aube';

// ---------------------------------------------------------------- la carte
export function carteCampagne(graine) {
  const z = [...Object.values(LIEUX.cages), LIEUX.avantposte, LIEUX.repaire].map(p => ({ ...p, r: 520 })).concat(LIEUX.errants.map(p => ({ ...p, r: 240 })), [{ ...LIEUX.fort, r: 1300 }]);
  const reglages = { taille: 'grande', dims: { w: W, h: H }, camps: [LIEUX.camp, LIEUX.fort], zones: z, pillards: true, riviere: true, riviereNord: true, brouillard: true };
  const c = genCarte(graine, reglages);
  c.campagne = { errants: LIEUX.errants, cages: LIEUX.cages };
  return { carte: c, reglages };
}

// ---------------------------------------------------------------- les chapitres
const mes = (S, t, n = 1) => S.bat.filter(b => b.j === 0 && b.type === t && b.niv >= n);
const armeeJ = S => (S.unites || []).filter(u => u.j === 0 && !UNITES[u.type].heros).length;
const tombe = (S, id) => !S.bat.some(b => b.id === id);
const LIM = [null, [2300, 1500], [3000, 2000], [4300, 2900], [5700, 3700], [7300, 4300], [9600, 5200], null];
const PERMIS = [[], ['maison'], ['maison', 'atelier', 'carriere', 'mur', 'lanterne'], ['maison', 'atelier', 'carriere', 'mur', 'lanterne', 'caserne', 'tour'],
  ['maison', 'atelier', 'carriere', 'mur', 'lanterne', 'caserne', 'tour', 'moulin', 'scierie'], null, ['maison', 'atelier', 'carriere', 'mur', 'lanterne', 'caserne', 'tour', 'moulin', 'scierie', 'siege']];
export const CHAPITRES = [
  null,
  { acte: 1, titre: 'Les cendres', plafond: 1, permis: 1,
    recit: ['prince', 'Les cendres', 'Le baron Corvin t\'a tout pris : ton château, ta couronne, tes gens. Il ne te reste qu\'une ruine au milieu de la friche, et un feu éteint. C\'est ici que tout recommence.'],
    objs: [
      ['Rallume le feu du camp', 'Marche jusqu\'au feu, près de la ruine.', S => S.st.feu],
      ['Rapporte 20 bois au camp', 'Arrête-toi près d\'un arbre : le prince coupe seul. Puis passe au camp pour déposer.', S => S.st.bois >= 20, S => Math.min(20, S.st.bois) + '/20'],
      ['Relève le donjon en ruine', 'Touche la ruine, puis « Relever » : 40 bois.', S => !S.ruine],
      ['Rallie 2 errants à leurs feux', 'Des errants campent autour de la ruine : marche jusqu\'à leurs feux.', S => S.st.errants >= 2, S => S.st.errants + '/2'],
      ['Construis une maison', '« Construire » → « Maison », touche un hexagone près du donjon.', S => mes(S, 'maison').length >= 1],
    ] },
  { acte: 1, titre: 'Le hameau', plafond: 1, permis: 2,
    recit: ['basile', 'Le hameau', 'Quelques âmes t\'ont suivi. Il leur faut du bois, de la pierre, un toit, et un peu d\'or. L\'or vient de l\'impôt : chaque aube, ton donjon et tes maisons paient.'],
    objs: [
      ['Construis un atelier de bûcheron près d\'une forêt', 'Tes bûcherons y déposent le bois sans revenir au donjon.', S => mes(S, 'atelier').length >= 1],
      ['Construis une carrière près des rochers', 'La pierre sert aux améliorations et aux tours.', S => mes(S, 'carriere').length >= 1],
      ['Compte 6 villageois', 'Touche ton donjon puis « Former un villageois », ou rallie d\'autres errants.', S => population(S, 0) >= 6, S => population(S, 0) + '/6'],
      ['Entoure ton hameau d\'une palissade', '« Construire » → « Palissade », puis glisse le doigt autour du donjon.', S => (S.murs || []).filter(w => w.j === 0 && w.niv >= 1).length >= 10],
    ] },
  { acte: 1, titre: 'Les captifs', plafond: 1, permis: 3,
    recit: ['chasseresse', 'Les captifs', 'Des pillards à la solde du baron retiennent une chasseresse dans une cage, au sud. On dit qu\'elle ne rate jamais sa cible. Il te faut des soldats pour la libérer.'],
    objs: [
      ['Construis une caserne', 'Elle forme les lanciers. Ton armée suit ton héros.', S => mes(S, 'caserne').length >= 1],
      ['Forme 4 soldats', 'Touche la caserne pour former des lanciers.', S => armeeJ(S) >= 4, S => armeeJ(S) + '/4'],
      ['Libère la chasseresse', 'Mène ton armée jusqu\'à la cage, au sud, et brise-la.', S => S.st.libres.includes('elia')],
    ] },
  { acte: 1, titre: 'Le seigneur', plafond: 2, permis: 4,
    recit: ['forgeron', 'Le seigneur', 'Elia raconte : le baron tient aussi Brun, le meilleur forgeron de la vallée. Libre, il armerait tes soldats. Mais d\'abord, ton donjon doit devenir digne d\'un seigneur.'],
    objs: [
      ['Améliore ton donjon au niveau 2', 'Touche ton donjon. Il débloque le niveau 2 de tous tes bâtiments.', S => donjonDe(S, 0).niv >= 2],
      ['Bâtis une tour d\'archers', 'Une tour de guet améliorée reçoit un archer qui tire seul.', S => mes(S, 'tour', 2).length >= 1],
      ['Libère Brun le forgeron', 'Sa cage est au nord-est, gardée par les sergents du baron.', S => S.st.libres.includes('brun')],
    ] },
  { acte: 1, titre: 'L\'avant-poste', plafond: 2, permis: 4,
    recit: ['sergent', 'L\'avant-poste', 'Brun forge des armures : tes soldats tiennent mieux. Le baron a compris. Ses sergents viennent la nuit, depuis un avant-poste à l\'est. Abats-le pour ouvrir la route de son fort.'],
    objs: [
      ['Lève une armée de 10 soldats', 'Le niveau du donjon fixe la taille de l\'armée.', S => armeeJ(S) >= 10, S => armeeJ(S) + '/10'],
      ['Construis un moulin', 'Il rapporte de l\'or à chaque aube.', S => mes(S, 'moulin').length >= 1],
      ['Abats l\'avant-poste du baron', 'À l\'est. Touche le drapeau puis l\'avant-poste : ton armée y marche.', S => S.st.avantposte],
    ] },
  { acte: 1, titre: 'Le vieux capitaine', plafond: 3, permis: 6,
    recit: ['vieux-capitaine', 'Le vieux capitaine', 'Au sud-est, le baron garde Aldric, le vieux capitaine qui servait ton père. Avec lui, ton armée grandira. Et pour les murs du fort, il faudra des catapultes.'],
    objs: [
      ['Fais de ton donjon un château (niveau 3)', 'Touche ton donjon.', S => donjonDe(S, 0).niv >= 3],
      ['Libère Aldric, le vieux capitaine', 'Sa cage est au sud-est, près du fort.', S => S.st.libres.includes('aldric')],
      ['Construis 2 catapultes', 'Un atelier de siège, puis touche-le pour construire les catapultes.', S => (S.unites || []).filter(u => u.j === 0 && u.type === 'catapulte').length >= 2 || S.st.catapultes >= 2, S => Math.max((S.unites || []).filter(u => u.j === 0 && u.type === 'catapulte').length, 0) + '/2'],
    ] },
  { acte: 1, titre: 'La reconquête', plafond: 3, permis: 6,
    recit: ['corvin', 'La reconquête', 'Ton armée est prête. Le fort du baron se dresse à l\'est : tours, palissades de pierre, garnison. Abats ses tours, fais tomber son château. Corvin sortira : la dernière bataille sera la sienne.'],
    objs: [
      ['Abats les tours du fort', 'Les catapultes frappent de loin ; garde-les derrière tes soldats.', S => !S.bat.some(b => b.j === 1 && b.type === 'tour'), S => (4 - S.bat.filter(b => b.j === 1 && b.type === 'tour').length) + '/4'],
      ['Fais tomber le château de Corvin', 'Le drapeau sur le château, et tiens bon quand le baron sort.', S => S.st.fort],
    ] },
  { acte: 2, titre: 'Au-delà du fleuve', plafond: 3, permis: 0,
    recit: ['prince', 'Acte II — Au-delà du fleuve', 'Corvin est vaincu, la vallée est libre. Mais au nord du fleuve, les Écorcheurs, des pillards sans maître, brûlent les fermes. Les ponts sont tombés : il faut les relever.'],
    objs: [
      ['Répare un pont', 'Marche jusqu\'à un pont effondré avec 60 bois dans tes réserves.', S => S.pontsCasses && S.pontsCasses.some(x => !x)],
      ['Pose 3 lanternes', 'Les nuits du nord sont noires : les lanternes éclairent et repoussent le brouillard.', S => mes(S, 'lanterne').length >= 3, S => mes(S, 'lanterne').length + '/3'],
      ['Bâtis un moulin au bord de la rivière', 'Un moulin à eau rapporte moitié plus d\'or.', S => S.st.moulinEau],
    ] },
  { acte: 2, titre: 'Les Écorcheurs', plafond: 3, permis: 0,
    recit: ['capitaine', 'Les Écorcheurs', 'Leur repaire est au nord, derrière une palissade. Leur chef frappe comme trois hommes. Une scierie pour les planches, une grande armée, et des catapultes.'],
    objs: [
      ['Construis une scierie', 'Elle débite le bois : chaque dépôt rapporte un quart de plus.', S => mes(S, 'scierie').length >= 1],
      ['Lève une armée de 16 soldats', 'Améliore ton donjon et ta caserne.', S => armeeJ(S) >= 16, S => armeeJ(S) + '/16'],
      ['Abats le repaire des Écorcheurs', 'Au nord du fleuve.', S => S.st.repaire],
    ] },
];

// ---------------------------------------------------------------- la salle de campagne
export class SalleCampagne {
  constructor(ws, opts = {}) {
    this.ws = ws; this.n = 0; this.pause = 0;
    const sv = opts.reprise && charge(opts.aube ? AUBE : SAUVE);
    if (sv) { this.s = sv.s; this.graine = sv.s.graine; }
    else if (opts.graine) this.graine = opts.graine >>> 0;
    else { const g = new Uint32Array(1); crypto.getRandomValues(g); this.graine = g[0]; }
    const { carte, reglages } = carteCampagne(this.graine);
    this.carte = carte;
    if (!sv) this.nouvelle(reglages);
    const S = this.s;
    if (!S.bat.some(b => b.type === 'forge')) this.poseDecor('forge', -1, S.forge ? 2 : 1);
    if (S.ch >= 2 && !S.bat.some(b => b.type === 'puits')) this.poseDecor('puits', 1, 1);
    S.eau = carte.eau; S.murGrid = null; indexMurs(S); if (!S.ponts) S.ponts = carte.riviere ? carte.riviere.ponts.map(b => ({ x: b.x, y: b.y, larg: carte.riviere.larg })) : [];
    if (S.pontsCasses) S.eauPonts = this.segmentsPonts();
    this.grille = grilleAvecBat(S, carte);
    this.envoi({ t: 'init', v: VERSION, mode: 'campagne', code: 'SOLO', graine: this.graine, reglages: S.reglages, vous: 0, phase: 'jeu', tt: S.t, joueurs: this.liste(), etat: this.etat(), v: vilCompact(S), eco: ecoCompact(S), n: this.noeudsChanges(), camp: this.campInfo() });
    this.histoire(!sv);
    this.dernier = performance.now();
    this.boucle = setInterval(() => this.pas(), 50);
    this.cache = () => { if (typeof document !== 'undefined' && document.hidden) this.sauve(); };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.cache);
  }

  nouvelle(reglages) {
    const S = this.s = { code: 'SOLO', graine: this.graine, reglages, joueurs: [], phase: 'jeu', t: 0, mode: 'campagne' };
    const carte = this.carte;
    initEco(S, carte);
    S.vil = []; // le prince arrive seul
    S.res = [{ bois: 0, pierre: 0, or: 10 }, { bois: 9999, pierre: 9999, or: 9999 }];
    S.rep = [{ bois: 1, pierre: 1, or: 0 }, { bois: 0, pierre: 0, or: 0 }];
    S.joueurs.push({ id: 'moi', heros: 'prince', nom: 'Le Prince', ...heroDepart(carte, 0) });
    // le prince arrive de l'ouest, le feu est éteint : on lui trouve une clairière à quelques pas du camp
    { let best = null; for (let k = 0; k < 60 && !best; k++) { const a = Math.PI * (.62 + (k % 12) * .05), d = 560 + Math.floor(k / 12) * 90, x = LIEUX.camp.x + Math.cos(a) * d, y = LIEUX.camp.y + 150 + Math.sin(a) * d * .7; if (carte.arbres.every(t => Math.hypot(t.x - x, (t.y - y) * 1.3) > 150) && carte.rochers.every(t => Math.hypot(t.x - x, t.y - y) > 150)) best = { x, y }; }
      const p = best || { x: LIEUX.camp.x - 420, y: LIEUX.camp.y + 330 }; S.joueurs[0].x = Math.round(p.x); S.joueurs[0].y = Math.round(p.y); }
    S.joueurs.push({ id: 'corvin', heros: 'corvin', nom: 'Baron Corvin', absent: true, x: LIEUX.fort.x, y: LIEUX.fort.y, dir: 6, ix: 0, iy: 0 });
    S.ruine = true; S.ch = 1; S.plafond = 1; S.permis = PERMIS[1];
    S.st = { feu: false, bois: 0, errants: 0, libres: [], avantposte: false, fort: false, repaire: false, catapultes: 0, moulinEau: false, nuits: 0 };
    S.errants = LIEUX.errants.map(() => 1);
    S.noeuds.r = carte.rochers.map(() => 30); // une campagne dure : des rochers plus riches
    initCombat(S, carte, { pillards: true });
    this.fort();
    this.faune();
  }

  // la faune (comme dans l'ancienne campagne) : des sangliers près de la colline, sources d'or du début,
  // et des bêtes qui gardent les coffres, des ours dans les confins
  faune() {
    const S = this.s, carte = this.carte, C = LIEUX.camp; S.st.faune = 1;
    // le destrier du père, caché dans une clairière loin du hameau, avec son vieil écuyer
    if (!S.monture) for (let k = 0; k < 80 && !S.monture; k++) { const a = 2.2 + k * .29, d = 2900 + (k % 7) * 120, x = C.x + Math.cos(a) * d, y = C.y + Math.sin(a) * d * .7; if (x > 300 && y > 300 && x < carte.w - 300 && y < carte.h - 300 && carte.arbres.every(t => Math.hypot(t.x - x, (t.y - y) * 1.3) > 170) && carte.rochers.every(t => Math.hypot(t.x - x, t.y - y) > 170) && (!carte.riviere || distRiviere(carte.riviere, x, y) > 300)) S.monture = { x: Math.round(x), y: Math.round(y), pris: false }; }
    const libre = (x, y) => x > 200 && y > 200 && x < carte.w - 200 && y < carte.h - 200 && carte.arbres.every(t => Math.hypot(t.x - x, (t.y - y) * 1.3) > 120) && carte.rochers.every(t => Math.hypot(t.x - x, t.y - y) > 130) && (!carte.riviere || distRiviere(carte.riviere, x, y) > 260);
    const pose = (type, x, y) => { for (let k = 0; k < 14; k++) { const a = k * 2.4, r = k * 40, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * .7; if (libre(px, py)) { const g = { x: Math.round(px), y: Math.round(py) }; S.unites.push(nouvelle(S, -1, type, g.x, g.y, { garde: g, gite: g })); return; } } };
    [[1.0, 760], [3.6, 800], [5.9, 920], [2.7, 1080]].forEach(([a, d]) => pose('sanglier', C.x + Math.cos(a) * d, C.y + Math.sin(a) * d * .75));
    // un coffre sur deux, du plus proche au plus loin (14 au plus) : un sanglier près de la colline, un ours au-delà
    [...(carte.coffres || [])].sort((a, b) => Math.hypot(a.x - C.x, a.y - C.y) - Math.hypot(b.x - C.x, b.y - C.y)).filter((c, i) => i % 2 === 0).slice(0, 14)
      .forEach(c => pose(Math.hypot(c.x - C.x, c.y - C.y) > 3500 ? 'ours' : 'sanglier', c.x - 110, c.y + 90));
  }

  // le fort du baron : château, tours, palissade de pierre, garnison ; l'avant-poste et les cages
  fort() {
    const S = this.s, c = LIEUX.fort, dj = donjonDe(S, 1);
    dj.niv = 3; dj.pv = dj.max = 6000; S.imgDonjon = [null, 'bat/chateau-corvin'];
    const met = (type, x, y, niv, extra = {}) => { const h = mondeVersHex(x, y); const b = { id: S.nid++, type, j: 1, q: h.q, r: h.r, rot: 0, niv, pv: (BAT[type].pv[niv - 1] || BAT[type].pv[0]) * (extra.k || 1), ...extra }; delete b.k; S.bat.push(b); return b; };
    [[-560, -330], [560, -330], [-560, 380], [560, 380]].forEach(([dx, dy]) => met('tour', c.x + dx, c.y + dy, 3, { arch: 2, k: 2 }));
    met('caserne', c.x + 900, c.y - 80, 3); met('tente', c.x - 900, c.y + 120, 1); met('tente', c.x + 250, c.y - 680, 1);
    // une enceinte de pierre en ellipse, avec ses portes
    const rx = 1180, ry = 760, fin = []; for (let k = 0; k <= 720; k++) { const t = k / 720 * Math.PI * 2; fin.push({ x: c.x + Math.cos(t) * rx, y: c.y + Math.sin(t) * ry }); }
    let per = 0; for (let k = 1; k < fin.length; k++) per += Math.hypot(fin[k].x - fin[k - 1].x, fin[k].y - fin[k - 1].y);
    const n = Math.round(per / SEG), pas = per / n, pts = [fin[0]]; let acc = 0;
    for (let k = 1; k < fin.length && pts.length < n; k++) { acc += Math.hypot(fin[k].x - fin[k - 1].x, fin[k].y - fin[k - 1].y); if (acc >= pts.length * pas) pts.push(fin[k]); }
    pts.push(pts[0]);
    for (let i = 0; i + 1 < pts.length; i++) { const porte = i === Math.round(n / 2) || i === 0 || i === Math.round(n / 4) * 3; S.murs.push({ id: S.nid++, j: 1, a: { x: Math.round(pts[i].x), y: Math.round(pts[i].y) }, b: { x: Math.round(pts[i + 1].x), y: Math.round(pts[i + 1].y) }, porte, niv: 1, pierre: true, pv: porte ? 420 : 300, ch: null }); }
    indexMurs(S);
    // garnison
    const garde = (type, x, y) => S.unites.push(nouvelle(S, 1, type, x, y, { ordre: { x: Math.round(x), y: Math.round(y) }, garnison: 1 }));
    for (let k = 0; k < 6; k++) garde('sergent', c.x - 300 + k * 120, c.y + 330);
    for (let k = 0; k < 4; k++) garde('arbaletrier', c.x - 220 + k * 150, c.y - 260);
    garde('capitaine', c.x - 200, c.y + 200); garde('capitaine', c.x + 200, c.y + 200);
    // l'avant-poste
    const a = LIEUX.avantposte; this.avp = met('avantposte', a.x, a.y, 1).id; met('tente', a.x + 330, a.y + 150, 1);
    for (let k = 0; k < 4; k++) garde('sergent', a.x - 200 + k * 130, a.y + 260);
    garde('arbaletrier', a.x - 120, a.y - 200); garde('arbaletrier', a.x + 120, a.y - 200);
    // les cages et leurs gardiens
    S.cages = {};
    for (const [qui, p] of Object.entries(LIEUX.cages)) {
      S.cages[qui] = met('cage', p.x, p.y, 1).id;
      const g = qui === 'elia' ? ['pillard', 'pillard', 'pillardArcher'] : qui === 'brun' ? ['sergent', 'sergent', 'arbaletrier'] : ['sergent', 'sergent', 'capitaine', 'arbaletrier', 'arbaletrier'];
      g.forEach((t, k) => { const a = k / g.length * Math.PI * 2 + .4, x = p.x + Math.cos(a) * 260, y = p.y + 40 + Math.sin(a) * 200; if (t.startsWith('pillard')) S.unites.push(nouvelle(S, -1, t, x, y, { garde: { x, y, f: -1 } })); else garde(t, x, y); });
    }
  }

  // un bâtiment de décor sur un hexagone libre près du donjon (côté ouest : -1, est : 1)
  poseDecor(type, cote, niv) {
    const S = this.s, carte = this.carte, d = donjonDe(S, 0), c = centreBat(d), L = [];
    for (let dq = -4; dq <= 4; dq++) for (let dr = -4; dr <= 4; dr++) { const q = d.q + dq, r = d.r + dr, p = hexVersMonde(q, r), dist = Math.hypot(p.x - c.x, (p.y - c.y) / .62); if (dist < 420 || dist > 900) continue; L.push({ q, r, s: dist + (p.x - c.x) * -cote * .8 + Math.abs(p.y - c.y) * .5 }); }
    L.sort((a, b) => a.s - b.s);
    for (const h of L) if (placementOk(S, carte, 0, type, h.q, h.r, 0).every(Boolean)) { S.bat.push({ id: S.nid++, type, j: 0, q: h.q, r: h.r, rot: 0, niv, pv: BAT[type].pv[niv - 1] }); return true; }
    return false;
  }

  segmentsPonts() {
    const rv = this.carte.riviere; if (!rv || !this.s.pontsCasses) return [];
    return rv.ponts.flatMap((p, i) => this.s.pontsCasses[i] ? [{ id: -500 - i, j: -2, eau: true, niv: 1, a: { x: p.x - 130, y: p.y }, b: { x: p.x + 130, y: p.y } }] : []);
  }

  liste() { return [{ heros: 'prince', nom: 'Le Prince', enLigne: true }, { heros: 'corvin', nom: this.s.ch >= 8 ? 'Les Écorcheurs' : 'Baron Corvin', enLigne: true }]; }
  campInfo() { const S = this.s; return { monture: S.monture || null, feu: !!S.st.feu, errants: S.errants, ruine: !!S.ruine, ponts: S.pontsCasses || null, imgDonjon: S.imgDonjon || null, limite: this.limite(), cages: S.cages, forge: !!S.forge, prochaine: S.prochaine && !S.prochaine.vide ? { x: S.prochaine.de.x, y: S.prochaine.de.y, n: S.prochaine.types.length, j: S.prochaine.j, types: S.prochaine.types.reduce((o, t) => (o[t] = (o[t] || 0) + 1, o), {}) } : null, badruk: S.badruk ? { x: Math.round(S.badruk.x), y: Math.round(S.badruk.y), etat: S.badruk.etat } : null }; }
  limite() { const L = LIM[this.s.ch]; return L ? { x: LIEUX.camp.x + 900, y: LIEUX.camp.y, rx: L[0], ry: L[1] } : (this.s.ch <= 7 ? { x: 0, y: 0, rx: 0, ry: 0, yMin: 2300 } : null); }
  noeudsChanges() { const L = [], N = this.s.noeuds, base = { a: STOCK.bois, r: STOCK.pierre, f: STOCK.or }; for (const k in N) N[k].forEach((v, i) => { if (v !== base[k]) L.push([k, i, v]); }); return L; }
  etat() { return this.s.joueurs.map(J => [Math.round(J.x), Math.round(J.y), J.dir | 0, J.bouge ? 1 : J.travail ? 2 : 0, ...(J.charge ? [J.charge.bois, J.charge.pierre, J.charge.or] : [0, 0, 0]), Math.round((J.pv == null ? 1 : J.pv / J.pvMax) * 100), Math.ceil(J.mort || 0), J.drapeau ? Math.round(J.drapeau.x) : -1, J.drapeau ? Math.round(J.drapeau.y) : -1]); }
  envoi(o) { const s = JSON.stringify(o); setTimeout(() => { if (this.ws.onmessage) this.ws.onmessage({ data: s }); }, 0); }
  envoieEco() { const S = this.s; this.envoi({ t: 'eco', ...ecoCompact(S), n: S.change || [], camp: this.campInfo() }); S.change = []; }

  // le récit et les objectifs du chapitre en cours
  histoire(nouveau) {
    const S = this.s, C = CHAPITRES[S.ch];
    if (!C) { this.envoi({ t: 'histoire', ch: S.ch, libre: true, titre: 'Ton fief', objs: [], permis: null }); return; }
    S.plafond = C.plafond; S.permis = C.permis ? PERMIS[C.permis] : null;
    this.envoi({ t: 'histoire', ch: S.ch, acte: C.acte, titre: C.titre, nouveau: !!nouveau, recit: nouveau ? C.recit : null, objs: C.objs.map(o => ({ txt: o[0], aide: o[1], fait: !!o[2](S), prog: o[3] ? o[3](S) : '' })), permis: S.permis, plafond: S.plafond, camp: this.campInfo() });
  }
  // Badruk : un petit homme à cape rousse qui passe quand il veut, parle par énigmes,
  // et laisse parfois un cadeau ou un coup de main (un secret de la campagne)
  badruk(dt) {
    const S = this.s, J = S.joueurs[0], R = Math.random, au = L => L[Math.floor(R() * L.length)];
    if (!S.st.feu || S.ch >= 10 && !S.badruk) return;
    if (S.badrukT == null) S.badrukT = S.t + 200 + R() * 220;
    let B = S.badruk;
    if (!B) {
      if (S.t < S.badrukT || J.mort || this.pause || this.pauseJoueur) return;
      S.badrukT = S.t + 260 + R() * 380;
      if (R() < .3) return; // certains jours, il ne vient pas
      const a = R() * Math.PI * 2;
      B = S.badruk = { x: Math.max(200, Math.min(this.carte.w - 200, J.x + Math.cos(a) * 640)), y: Math.max(200, Math.min(this.carte.h - 200, J.y + Math.sin(a) * 430)), etat: 'vient', t: 0 };
      this.envoi({ t: 'evt', t2: 'badruk', e: 'vient', x: Math.round(B.x), y: Math.round(B.y) });
      return;
    }
    B.t += dt;
    if (B.etat === 'vient') {
      const dx = J.x - B.x, dy = J.y - B.y, l = Math.hypot(dx, dy) || 1;
      if (l < 130) {
        B.etat = 'parle'; B.t = 0;
        S.st.badrukN = (S.st.badrukN || 0) + 1;
        // la troisième rencontre : un cadeau qui dure, sa vieille bourse qui se remplit seule à chaque aube
        const o = S.st.badrukN === 3 && !S.st.bourse ? (S.st.bourse = 1, { genre: 'bourse', phrase: 'Trois fois que tu me trouves. Les autres ne me trouvent jamais deux. Tiens, ma vieille bourse.' }) : this.cadeauBadruk(au);
        if (o.genre === 'bourse') setTimeout(() => this.recit('carte-badruk', 'La bourse de Badruk', '« Trois fois que tu me trouves. Tiens, ma vieille bourse : elle se remplit toute seule, chaque matin. Ne l\'ouvre pas la nuit, elle n\'aime pas ça. » Désormais, chaque aube t\'apporte 10 pièces d\'or de plus.'), 2500);
        if (!S.st.badrukVu) { S.st.badrukVu = 1; this.recit('carte-badruk', 'Badruk', '« Badruk. C\'est mon nom, et le tien n\'a pas d\'importance aujourd\'hui. » Un petit homme à la cape rousse, sorti de nulle part. Il sent la pluie et la cannelle.'); }
        this.envoi({ t: 'evt', t2: 'badruk', e: 'parle', x: Math.round(B.x), y: Math.round(B.y), ...o });
      } else if (B.t > 30) { B.etat = 'part'; B.t = 0; this.envoi({ t: 'evt', t2: 'badruk', e: 'part', rate: 1 }); }
      else { B.x += dx / l * 150 * dt; B.y += dy / l * 150 * dt; }
    } else if (B.etat === 'parle') { if (B.t > 7) { B.etat = 'part'; B.t = 0; this.envoi({ t: 'evt', t2: 'badruk', e: 'part' }); } }
    else { const dx = B.x - J.x, dy = B.y - J.y, l = Math.hypot(dx, dy) || 1; B.x += dx / l * 190 * dt; B.y += dy / l * 190 * dt; if (B.t > 5) { S.badruk = null; this.envoi({ t: 'evt', t2: 'badruk', e: 'fin' }); } }
  }
  cadeauBadruk(au) {
    const S = this.s, J = S.joueurs[0], R = Math.random, r = R();
    if (r < .4) { // un cadeau
      const k = au(['or', 'or', 'bois', 'pierre']), n = k === 'or' ? 25 + Math.floor(R() * 26) : k === 'bois' ? 40 + Math.floor(R() * 31) : 30 + Math.floor(R() * 21);
      S.res[0][k] += n;
      return { genre: 'cadeau', k, n, phrase: au(['Tu as laissé tomber ça. Enfin, quelqu\'un l\'a laissé tomber. Peut-être toi, plus tard.', 'Les pierres m\'ont prié de te rendre ceci. Ne leur dis pas que je l\'ai porté.', 'Prends. Ne compte pas. Les rois qui comptent finissent comptés.', 'Ce n\'est pas un cadeau. C\'est une dette que demain te paie d\'avance.', 'Trouvé sous une racine qui poussait vers le bas. Ça ne s\'invente pas.']) };
    }
    if (r < .7) { // un coup de main
      const ch = S.bat.find(b => b.j === 0 && b.ch != null && !b.releve);
      if (ch && R() < .5) { ch.ch = Math.min(ch.ch, .1); return { genre: 'aide', aide: 'chantier', phrase: 'Ce mur voulait déjà être debout. Je l\'ai seulement convaincu.' }; }
      if (S.bat.some(b => b.j === 0 && b.type === 'caserne' && b.niv >= 1) && R() < .6) {
        for (let k = 0; k < 2; k++) S.unites.push(nouvelle(S, 0, 'lancier', J.x - 60 + k * 120, J.y + 90));
        return { genre: 'aide', aide: 'renfort', phrase: 'Deux hommes perdus cherchaient un chemin. Je leur ai dit que c\'était toi.' };
      }
      J.pv = J.pvMax || J.pv; for (const u of S.unites) if (u.j === 0) u.pv = u.max || u.pv;
      return { genre: 'aide', aide: 'soin', phrase: 'Tes blessures parlent trop fort. Chut. Voilà.' };
    }
    return { genre: 'bizarre', phrase: au(['As-tu déjà vu une rivière reculer ? Moi non plus. Mais j\'attends.', 'Le baron a peur des escargots. Tu ne le tiens pas de moi.', 'Je suis passé hier. Ou demain. Les jours se ressemblent quand on marche de travers.', 'Ne regarde pas la lune trop longtemps : elle regarde aussi.', 'Ton donjon ronfle. Je l\'ai entendu depuis la colline.', 'Un jour tu seras roi, et tu auras toujours ce caillou dans la botte.', 'Les corbeaux disent que tu marches bien. Les corbeaux mentent souvent.', 'Il y a trois chemins. Le quatrième est le bon.', 'Garde ta cape sèche et tes secrets mouillés. Ou l\'inverse.']) };
  }

  recit(img, titre, texte) { this.pause++; this.envoi({ t: 'recit', img, titre, texte }); }

  recu(data) {
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    const S = this.s, J = S.joueurs[0];
    if (m.t === 'in') { const x = +m.x || 0, y = +m.y || 0, l = Math.hypot(x, y); J.ix = l > 1 ? x / l : x; J.iy = l > 1 ? y / l : y; }
    else if (m.t === 'reprendre') { this.pause = Math.max(0, this.pause - 1); this.dernier = performance.now(); }
    else if (m.t === 'ralenti') { this.ralenti = m.on ? .35 : 1; }
    else if (m.t === 'pause') { this.pauseJoueur = !!m.on; this.dernier = performance.now(); if (m.on) this.sauve(); }
    else if (m.t === 'amel' && S.ruine && donjonDe(S, 0).id === m.id) {
      // relever la ruine : 40 bois, un chantier de 20 s
      const dj = donjonDe(S, 0); if (dj.ch != null) return;
      if (S.res[0].bois < 40) { this.envoi({ t: 'msg', txt: 'Il faut 40 bois pour relever le donjon' }); return; }
      S.res[0].bois -= 40; dj.ch = dj.chT = 20; dj.releve = true; this.envoieEco();
    }
    else if (COMMANDES.includes(m.t)) {
      if (m.t === 'drapeau' && !m.rappel) { const p = this.dansLimite(+m.x, +m.y); m.x = p.x; m.y = p.y; }
      if (m.t === 'mur' && S.permis && !S.permis.includes('mur')) { this.envoi({ t: 'msg', txt: 'Pas encore disponible' }); return; }
      const err = commandeJoueur(S, this.carte, 0, m);
      if (err) this.envoi({ t: 'msg', txt: err });
      else { if (m.t === 'cons') this.grille = grilleAvecBat(S, this.carte); this.envoieEco(); }
    }
  }

  dansLimite(x, y) {
    const L = this.limite(); if (!L) return { x, y };
    if (L.yMin != null) return { x, y: Math.max(L.yMin, y) };
    const dx = (x - L.x) / L.rx, dy = (y - L.y) / L.ry, d = Math.hypot(dx, dy);
    if (d <= 1) return { x, y };
    return { x: L.x + dx / d * L.rx, y: L.y + dy / d * L.ry };
  }

  pas() {
    const now = performance.now(), dt = Math.min(0.2, (now - this.dernier) / 1000) * (this.ralenti || 1); this.dernier = now;
    if (this.pause || this.pauseJoueur || this.fini) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const S = this.s, J = S.joueurs[0];
    const P = { s: S, carte: this.carte, grille: this.grille }, evts = pasPartie(P, dt);
    this.grille = P.grille; if (evts.batChange) this.envoieEco();
    // le prince ne sort pas des terres connues
    const p = this.dansLimite(J.x, J.y); J.x = p.x; J.y = p.y;
    this.metteurEnScene(dt, evts);
    for (const e of evts) this.envoi({ t: 'evt', ...e });
    this.n++;
    if (this.n % 2 === 0) this.envoi({ t: 'e', tt: Math.round(S.t * 1000) / 1000, j: this.etat(), v: vilCompact(S), u: uniCompact(S), fin: null });
    if (this.n % 5 === 0) this.envoieEco();
    if (this.n % 300 === 0) this.sauve();
  }

  // ---------------------------------------------------------------- le metteur en scène
  metteurEnScene(dt, evts) {
    const S = this.s, J = S.joueurs[0], carte = this.carte, st = S.st;
    this.badruk(dt);
    for (const e of evts) {
      if (e.t === 'batTombe' && e.j === 0 && S.vagueEnCours) S.vagueEnCours.perdus++;
      if (e.t === 'impot' && e.j === 0) { S.impotAube = e.n; if (st.bourse) { S.res[0].or += 10; S.impotAube += 10; this.envoi({ t: 'msg', txt: '👝 La bourse de Badruk : +10 or' }); } }
      if (e.t === 'depot' && e.j === 0) st.bois += e.bois || 0;
      if (e.t === 'impot' && e.j === 0) {
        st.impots = (st.impots || 0) + 1;
        // à l'aube, la pierre affleure de nouveau dans quelques rochers épuisés près du hameau (une campagne dure longtemps)
        const c = centreBat(donjonDe(S, 0)); let n = 0;
        carte.rochers.forEach((r, i) => { if (n < 6 && S.noeuds.r[i] <= 0 && Math.hypot(r.x - c.x, r.y - c.y) < 3400) { S.noeuds.r[i] = 20; (S.change || (S.change = [])).push(['r', i, 20]); n++; } });
        this.sauve(AUBE);
      }
      if (e.t === 'soldat' && e.j === 0 && e.type === 'catapulte') st.catapultes++;
      if (e.t === 'fini' && e.j === 0 && e.type === 'moulin') for (const b of S.bat) if (b.j === 0 && b.type === 'moulin' && b.niv >= 1) { const c = centreBat(b); if (carte.riviere && distRiviere(carte.riviere, c.x, c.y) < carte.riviere.larg / 2 + 260) st.moulinEau = true; }
      if (e.t === 'batTombe' && e.j === 1) {
        if (e.type === 'cage') { const qui = Object.keys(S.cages).find(k => tombe(S, S.cages[k]) && !st.libres.includes(k)); if (qui) this.libere(qui); }
        if (e.type === 'avantposte') { st.avantposte = true; this.recit('carte-sergent', 'L\'avant-poste est tombé', 'La route du fort est ouverte. Les sergents survivants fuient vers leur maître.'); }
      }
      if (e.t === 'fin') { // un donjon est tombé (plusieurs coups le même instant : on ne compte que le premier)
        if (e.perdant === 0) { this.fini = true; this.sauve(); this.envoi({ t: 'defaite' }); return; }
        if (e.perdant === 1 && !evts.finVu) { evts.finVu = true; S.fin = null; if (S.ch <= 7) this.finActeI(); else this.finActeII(); }
      }
    }
    // le donjon relevé
    const dj = donjonDe(S, 0);
    if (S.ruine && dj.releve && dj.ch == null) { dj.releve = false; S.ruine = false; this.envoi({ t: 'evt', t2: 'releve' }); this.envoieEco(); this.recit('carte-prince', 'Le donjon relevé', 'Des pierres noircies, des poutres neuves : ce n\'est pas un château, mais c\'est un toit. Les errants des alentours le voient de loin.'); }
    if (dj.releve && dj.ch == null) dj.releve = false;
    // le feu du camp
    const f = carte.camps[0];
    if (!st.feu && Math.hypot(J.x - f.x - 150, J.y - f.y - 110) < 170) { st.feu = true; this.envoi({ t: 'evt', t2: 'feu' }); }
    // les errants : le prince s'approche de leur feu, ils le suivent
    LIEUX.errants.forEach((p, i) => {
      if (!S.errants[i] || Math.hypot(J.x - p.x, (J.y - p.y) * 1.2) > 190) return;
      if (population(S, 0) >= this.capa()) { if (!this.plein || this.plein < S.t - 8) { this.plein = S.t; this.envoi({ t: 'msg', txt: 'Plus de place pour lui : construis une maison' }); } return; }
      S.errants[i] = 0; st.errants++;
      S.vil.push({ id: S.nid++, j: 0, x: p.x + 40, y: p.y + 30, dir: 0, etat: 'repos', tache: null, cible: null, charge: 0, porte: null, t: 0, chantier: null, skin: skinErrant(i) });
      this.envoi({ t: 'evt', t2: 'errant', x: p.x, y: p.y }); this.envoieEco();
    });
    if (!S.st.faune && S.st) this.faune(); // une partie sauvegardée avant leur retour
    // le destrier : le prince s'en approche et le monte (il va plus vite pour le reste de la campagne)
    if (S.monture && !S.monture.pris && !J.mort && Math.hypot(J.x - S.monture.x, (J.y - S.monture.y) * 1.2) < 140) {
      S.monture.pris = true; J.monture = true; this.envoieEco();
      this.recit('carte-prince', 'Le destrier de ton père', 'Un vieil écuyer sort de l\'ombre des arbres, tenant par la bride un grand cheval gris. « Je l\'ai caché le jour de l\'incendie, mon prince. Il vous attendait. » Désormais, tu vas plus vite partout.');
    }
    // la nuit : les attaques selon le chapitre (une nuit sur deux, de plus en plus fortes)
    const cyc = Math.floor(S.t / CYCLE), nuit = S.t % CYCLE >= JOUR;
    if (nuit && S.vague !== cyc) { S.vague = cyc; st.nuits++; this.attaque(cyc); }
    // à l'aube, les assaillants qui restent se replient (et disparaissent une fois loin)
    if (!nuit && S.t % CYCLE < 3 && S.retraite !== cyc && cyc > 0) {
      S.retraite = cyc; let n = 0;
      for (const u of S.unites) if ((u.j === 1 && u.ia && !u.garnison) || (u.j === -1 && u.raid != null)) { u.ia = null; u.raid = null; u.repli = S.ch >= 8 ? { ...LIEUX.repaire } : { x: LIEUX.fort.x - 900, y: LIEUX.fort.y + 300 }; n++; }
      if (n) this.envoi({ t: 'evt', t2: 'repli', n });
      // le bilan de la nuit d'attaque : ce qui est tombé de chaque côté, l'impôt du matin, une étoile si rien n'a été perdu
      const V = S.vagueEnCours; if (V) { S.vagueEnCours = null; const vivants = V.ids.filter(id => S.unites.some(u => u.id === id && u.pv > 0 && !u.efface)).length; this.envoi({ t: 'evt', t2: 'bilan', tues: V.ids.length - vivants, total: V.ids.length, perdus: V.perdus, or: S.impotAube || 0, etoile: V.perdus === 0, etoiles: (st.etoiles = (st.etoiles || 0) + (V.perdus === 0 ? 1 : 0)), jour: Math.floor(S.t / CYCLE) + 1 }); }
    }
    for (const u of S.unites) if (u.repli) { u.ordre = u.repli; if (Math.hypot(u.x - u.repli.x, u.y - u.repli.y) < 260 || (u.j === -1 && Math.hypot(u.x - J.x, u.y - J.y) > 2600)) u.pv = 0, u.efface = 1; }
    // le jour, la vague de la nuit qui vient est déjà connue : bannières au bord de la carte, nombre sur le bouton de nuit
    if (!nuit && this.attaqueProchaine()) { if (!S.prochaine || S.prochaine.cyc !== cyc) { const P = this.planVague(st.nuits + 1); S.prochaine = P ? { cyc, ...P } : { cyc, vide: 1 }; this.envoieEco(); } }
    else if (!nuit && S.prochaine && S.prochaine.cyc !== cyc) { S.prochaine = null; this.envoieEco(); }
    // au crépuscule, on prévient quand la nuit qui vient sera une nuit d'attaque
    if (!nuit && S.t % CYCLE > JOUR - 25 && S.alerte !== cyc) { S.alerte = cyc; if (this.attaqueProchaine()) this.envoi({ t: 'evt', t2: 'alerte', ch: S.ch }); }
    // réparer un pont : le prince s'en approche avec 60 bois
    if (S.pontsCasses && carte.riviere) carte.riviere.ponts.forEach((p, i) => {
      if (!S.pontsCasses[i] || Math.hypot(J.x - p.x, J.y - p.y) > 260) return;
      if (S.res[0].bois < 60) { if (!this.pontMsg || this.pontMsg < S.t - 6) { this.pontMsg = S.t; this.envoi({ t: 'msg', txt: 'Il faut 60 bois pour relever ce pont' }); } return; }
      S.res[0].bois -= 60; S.pontsCasses[i] = false; S.eauPonts = this.segmentsPonts(); S.murGrid = null; indexMurs(S); this.grille = grilleAvecBat(S, carte);
      this.envoi({ t: 'evt', t2: 'pont', i }); this.envoieEco();
    });
    // le fort : à mi-vie, Corvin sort avec toute sa garnison (la grande bataille)
    const dc = donjonDe(S, 1);
    if (S.ch === 7 && dc && !S.sortie && (dc.pv < dc.max * .6 || (S.unites || []).some(u => u.j === 0 && Math.hypot(u.x - LIEUX.fort.x, u.y - LIEUX.fort.y) < 1500) && S.bat.filter(b => b.j === 1 && b.type === 'tour').length <= 2)) {
      S.sortie = true; const c = LIEUX.fort;
      const cible = { x: J.x, y: J.y };
      for (let k = 0; k < 8; k++) S.unites.push(nouvelle(S, 1, k % 3 === 2 ? 'arbaletrier' : 'sergent', c.x - 300 + k * 60, c.y + 450, { ia: cible }));
      S.unites.push(nouvelle(S, 1, 'corvin', c.x, c.y + 420, { ia: cible }));
      for (const u of S.unites) if (u.j === 1 && u.garnison) u.ia = cible;
      this.recit('carte-corvin', 'Le baron sort !', '« Tu aurais dû rester dans tes ruines, petit prince. » Corvin charge à la tête de ses hommes. Tiens la ligne !');
    }
    if (S.sortie && !st.corvinMort && S.ch === 7 && !(S.unites || []).some(u => u.type === 'corvin')) { st.corvinMort = true; this.envoi({ t: 'msg', txt: 'Le baron Corvin est tombé !' }); }
    // objectifs
    const C = CHAPITRES[S.ch];
    if (C) {
      const etat = C.objs.map(o => !!o[2](S)), prog = C.objs.map(o => (o[3] ? o[3](S) : ''));
      const cle = etat.join() + prog.join();
      if (cle !== this.cleObj) { const av = this.etatObj || []; this.cleObj = cle; this.etatObj = etat; this.envoi({ t: 'objs', objs: C.objs.map((o, i) => ({ txt: o[0], aide: o[1], fait: etat[i], prog: prog[i], nouveau: etat[i] && !av[i] })) }); }
      if (etat.every(Boolean) && S.ch !== 7 && S.ch !== 9) this.chapitreSuivant();
    }
  }
  capa() { let c = 0; for (const b of this.s.bat) if (b.j === 0 && b.niv > 0) { const n = BAT[b.type].niveaux[b.niv - 1]; if (n && n.loge) c += n.loge; } return c; }

  libere(qui) {
    const S = this.s, p = LIEUX.cages[qui]; S.st.libres.push(qui);
    S.unites.push(nouvelle(S, 0, qui, p.x, p.y + 60));
    if (qui === 'brun') { S.forge = true; const f = S.bat.find(b => b.type === 'forge'); if (f) f.niv = 2; this.envoi({ t: 'evt', t2: 'forge' }); }
    if (qui === 'aldric') S.bonusArmee = 6;
    const R = { elia: ['carte-chasseresse', 'Elia est libre', 'La chasseresse ramasse son arc. « Je te dois la vie, prince. Tant que le baron vivra, mes flèches sont à toi. » Elia suit désormais ton armée.'], brun: ['carte-forgeron', 'Brun est libre', '« Des armures, tu dis ? J\'en forgerai pour chacun de tes hommes. » Tes soldats ont désormais un cinquième de vie en plus.'], aldric: ['carte-vieux-capitaine', 'Aldric est libre', '« Ton père serait fier. » Le vieux capitaine rallie des vétérans : ton armée peut compter 6 soldats de plus.'] };
    this.recit(...R[qui]); this.envoieEco();
  }

  attaqueProchaine() { const S = this.s, ch = S.ch; if (ch < 2 || ch >= 10) return false; if ((S.st.nuits + 1) % 2 === 1 && ch !== 7) return false; if (ch >= 8) return !!(S.pontsCasses && S.pontsCasses.some(x => !x) && !S.st.repaire); return true; }
  // la vague de la nuit qui vient, tirée dès le jour pour l'annoncer (d'où elle vient, combien)
  planVague(k) {
    const S = this.s, ch = S.ch, dj = centreBat(donjonDe(S, 0));
    if (ch <= 3) { const a = Math.random() * Math.PI - Math.PI / 2, n = ch === 2 ? 2 : 3; return { j: -1, types: Array.from({ length: n }, (_, i) => i === 2 ? 'pillardArcher' : 'pillard'), de: { x: Math.round(dj.x + 1600 * Math.cos(a)), y: Math.round(Math.max(2600, dj.y + 1100 * Math.sin(a))) } }; }
    if (ch <= 7) {
      const n = Math.min(ch >= 7 ? 12 : 9, 2 + (ch - 4) * 2 + Math.floor(k / 6));
      return { j: 1, types: Array.from({ length: n }, (_, i) => (ch >= 6 && i === 0 ? 'capitaine' : i % 3 === 2 ? 'arbaletrier' : 'sergent')), de: { x: LIEUX.fort.x - 1400, y: LIEUX.fort.y + 200 } };
    }
    if (S.pontsCasses && S.pontsCasses.some(x => !x) && !S.st.repaire) {
      const n = Math.min(12, 3 + Math.floor(k / 3));
      return { j: 1, types: Array.from({ length: n }, (_, i) => (i === 0 && ch === 9 ? 'chefPillard' : i % 3 === 2 ? 'pillardArcher' : 'pillard')), de: { x: LIEUX.repaire.x, y: LIEUX.repaire.y + 500 } };
    }
    return null;
  }
  attaque(cyc) {
    const S = this.s, ch = S.ch;
    if (ch < 2 || ch >= 10) { S.prochaine = null; return; }
    if (S.st.nuits % 2 === 1 && ch !== 7) { S.prochaine = null; return; } // une nuit sur deux (toutes les nuits pendant le siège du fort)
    const P = S.prochaine && S.prochaine.cyc === cyc && !S.prochaine.vide ? S.prochaine : this.planVague(S.st.nuits); S.prochaine = null;
    if (!P) return;
    const dj = centreBat(donjonDe(S, 0)), cible = { x: dj.x, y: dj.y };
    const ids = [];
    P.types.forEach((t, k) => { const u = nouvelle(S, P.j, t, P.de.x + (k % 4) * 50, P.de.y + Math.floor(k / 4) * 50, P.j === -1 ? { raid: 0 } : { ia: cible }); S.unites.push(u); ids.push(u.id); });
    S.vagueEnCours = { ids, perdus: 0, nuit: S.st.nuits };
    this.envoi({ t: 'evt', t2: 'vague', j: P.j, n: P.types.length });
  }

  chapitreSuivant() {
    const S = this.s; S.ch++;
    if (S.ch === 2 && !S.bat.some(b => b.type === 'puits') && this.poseDecor('puits', 1, 1)) { this.grille = grilleAvecBat(S, this.carte); this.envoi({ t: 'evt', t2: 'puits' }); }
    this.histoire(true); this.envoieEco(); this.sauve();
  }

  finActeI() {
    const S = this.s; S.st.fort = true;
    // le fort tombe : ce qui reste du baron disparaît, place aux ruines
    S.bat = S.bat.filter(b => b.j !== 1 || b.type === 'cage'); S.murs = S.murs.filter(w => w.j !== 1); indexMurs(S);
    S.unites = S.unites.filter(u => u.j !== 1); S.ruinesFort = true;
    this.recit('carte-corvin', 'Le baron est vaincu', 'Le château de Corvin s\'effondre dans un nuage de poussière. La vallée est libre. « On peut tout prendre à un prince, sauf la grandeur de son âme. »');
    // acte II : le fleuve, ses ponts effondrés, et le repaire des Écorcheurs au nord
    S.ch = 8; S.porteeDonjon = 4600; S.pontsCasses = this.carte.riviere.ponts.map(() => true); S.eauPonts = this.segmentsPonts(); S.murGrid = null; indexMurs(S);
    const h = mondeVersHex(LIEUX.repaire.x, LIEUX.repaire.y);
    S.bat.push({ id: S.nid++, type: 'donjon', j: 1, q: h.q, r: h.r, rot: 0, niv: 2, pv: 4000, max: 4000 });
    S.imgDonjon = [null, 'bat/camp-tente'];
    const R = LIEUX.repaire, met = (type, dx, dy, niv) => { const hh = mondeVersHex(R.x + dx, R.y + dy); S.bat.push({ id: S.nid++, type, j: 1, q: hh.q, r: hh.r, rot: 0, niv, pv: BAT[type].pv[niv - 1] * 1.5 }); };
    met('tour', -600, 250, 3); met('tour', 600, 250, 3); met('tente', -950, 0, 1); met('tente', 950, 50, 1);
    for (let k = 0; k < 14; k++) S.unites.push(nouvelle(S, 1, k % 3 === 2 ? 'pillardArcher' : 'pillard', R.x - 560 + (k % 7) * 160, R.y + 380 + Math.floor(k / 7) * 140, { ordre: { x: R.x - 560 + (k % 7) * 160, y: R.y + 380 + Math.floor(k / 7) * 140 }, garnison: 1 }));
    S.unites.push(nouvelle(S, 1, 'chefPillard', R.x, R.y + 300, { ordre: { x: R.x, y: R.y + 300 }, garnison: 1 }));
    this.grille = grilleAvecBat(S, this.carte);
    this.histoire(true); this.envoieEco(); this.sauve();
  }

  finActeII() {
    const S = this.s; S.st.repaire = true; S.ch = 10; this.fini = false;
    S.bat = S.bat.filter(b => b.j !== 1 || b.type === 'donjon' && false); S.unites = S.unites.filter(u => u.j !== 1);
    this.grille = grilleAvecBat(S, this.carte);
    // le baron n'a plus de donjon : on lui en garde un symbolique, hors de la carte, pour que le moteur tienne
    const h = mondeVersHex(this.carte.w - 80, this.carte.h - 80); S.bat.push({ id: S.nid++, type: 'donjon', j: 1, q: h.q, r: h.r, rot: 0, niv: 1, pv: 1e9, max: 1e9, cache: true });
    this.envoi({ t: 'victoire', jours: Math.floor(S.t / CYCLE) + 1, minutes: Math.round(S.t / 60) });
    this.histoire(false); this.envoieEco(); this.sauve();
  }

  // ---------------------------------------------------------------- sauvegarde
  sauve(cle = SAUVE) {
    try {
      const S = this.s, { murGrid, eau, eauPonts, change, ...reste } = S;
      localStorage.setItem(cle, JSON.stringify({ v: 1, s: reste, quand: Date.now() }));
      if (cle === SAUVE) localStorage.setItem('exr-campagne-info', JSON.stringify({ ch: S.ch, titre: (CHAPITRES[S.ch] || { titre: 'Ton fief' }).titre, jours: Math.floor(S.t / CYCLE) + 1 }));
    } catch (e) {}
  }
  fermer() { this.sauve(); clearInterval(this.boucle); if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.cache); }
}

function charge(cle) { try { const j = JSON.parse(localStorage.getItem(cle) || 'null'); return j && j.v === 1 ? j : null; } catch (e) { return null; } }
export function infoCampagne() { try { return JSON.parse(localStorage.getItem('exr-campagne-info') || 'null'); } catch (e) { return null; } }
export function aubeDispo() { return !!charge(AUBE); }
export function effaceCampagne() { try { localStorage.removeItem(SAUVE); localStorage.removeItem(AUBE); localStorage.removeItem('exr-campagne-info'); } catch (e) {} }

export function socketCampagne(opts) {
  const ws = { readyState: 1, onmessage: null, onopen: null, onclose: null };
  const salle = new SalleCampagne(ws, opts);
  if (typeof window !== 'undefined') window.SALLE_CAMPAGNE = salle;
  ws.send = d => salle.recu(d);
  ws.close = () => { ws.readyState = 3; salle.fermer(); };
  setTimeout(() => ws.onopen && ws.onopen(), 0);
  return ws;
}
