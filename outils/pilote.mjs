// Ex Ruinis — un joueur automatique pour la campagne (protocole de vérification).
// Il joue comme un joueur appliqué : il suit les objectifs du chapitre, laisse le bot gérer la ville,
// mène l'armée aux cages, à l'avant-poste, au fort, puis au repaire. Utilisé par outils/sim_campagne.mjs
// et par le test dans le navigateur (outils/test_campagne.py, en accéléré).
export function creerPilote({ M, Rg, C, Bot, salle }) {
  const S0 = () => salle.s, carte = salle.carte, bot = new Bot(0);
  const send = o => salle.recu(JSON.stringify(o));
  let pas = 0; const etat = {};
  return function pilote() {
    const S = S0(), J = S.joueurs[0];
    // aller quelque part, en contournant ce qui bloque (comme le ferait un joueur avec son doigt)
    const va = p => {
      const dx = p.x - J.x, dy = p.y - J.y, l = Math.hypot(dx, dy); if (l < 40) { J.ix = 0; J.iy = 0; return true; }
      etat.t = (etat.t || 0) + .05;
      if (etat.t > 1.5) { etat.t = 0; const q = etat.pos; etat.pos = { x: J.x, y: J.y }; if (q && Math.hypot(J.x - q.x, J.y - q.y) < 30) { etat.cote = -(etat.cote || 1); etat.det = 1.0; } }
      if (etat.det > 0) { etat.det -= .05; J.ix = -dy / l * etat.cote * .9 - dx / l * .3; J.iy = dx / l * etat.cote * .9 - dy / l * .3; return false; }
      J.ix = dx / l; J.iy = dy / l; return false;
    };
    const arm = () => S.unites.filter(u => u.j === 0 && !C.UNITES[u.type].heros);
    const libreProche = (type, pres) => bot.place(S, carte, type, pres);
    const log = () => {};
  const dj = Rg.donjonDe(S, 0), cd = Rg.centreBat(dj), st = S.st, ch = S.ch;
  // l'économie : le bot joue la ville (dans les limites du chapitre)
  if (!S.ruine) bot.pas(S, carte, .05); else bot.heros(S, carte, .05);
  if (J.drapeau && !salle.cibleDrapeau) send({ t: 'drapeau', rappel: true });
  // ce que l'histoire demande
  let cible = null;
  if (!st.feu) cible = { x: carte.camps[0].x + 150, y: carte.camps[0].y + 200 };
  else if (S.ruine) { if (S.res[0].bois >= 40 && dj.ch == null) send({ t: 'amel', id: dj.id }); if (dj.ch != null) cible = { x: cd.x + 120, y: cd.y + 180 }; }
  else if (ch === 1 && st.errants < 2) { const i = S.errants.findIndex(x => x); if (i >= 0 && Rg.population(S, 0) < Rg.capacite(S, 0)) cible = M.LIEUX.errants[i]; }
  if (ch >= 2 && ch <= 3) { const i = S.errants.findIndex(x => x); if (i >= 0 && i < 4 && Rg.population(S, 0) < Rg.capacite(S, 0) && J.charge && (J.charge.bois + J.charge.pierre) === 0) cible = M.LIEUX.errants[i]; }
  // l'armée : cages, avant-poste, fort, repaire
  const cage = q => S.bat.find(b => b.id === S.cages[q]);
  let obj = null, besoin = 0;
  if (ch === 3 && cage('elia')) { obj = cage('elia'); besoin = 4; }
  if (ch === 4 && cage('brun') && Rg.donjonDe(S, 0).niv >= 2) { obj = cage('brun'); besoin = 7; }
  if (ch === 5 && !st.avantposte) { obj = S.bat.find(b => b.type === 'avantposte'); besoin = 10; }
  if (ch === 6 && cage('aldric')) { obj = cage('aldric'); besoin = 10; }
  if (ch === 7) { obj = S.bat.find(b => b.j === 1 && b.type === 'tour') || Rg.donjonDe(S, 1); besoin = 16; }
  if (ch === 9 && S.pontsCasses && S.pontsCasses.some(x => !x)) { obj = Rg.donjonDe(S, 1); besoin = 16; }
  if (obj && arm().length >= besoin) { const c = Rg.centreBat(obj); if (!J.drapeau || Math.hypot(J.drapeau.x - c.x, J.drapeau.y - c.y) > 200) { send({ t: 'drapeau', x: c.x, y: c.y + 60 }); salle.cibleDrapeau = 1; } }
  else if (obj && arm().length < besoin * .5 && J.drapeau) { send({ t: 'drapeau', rappel: true }); salle.cibleDrapeau = 0; }
  if (!obj) { salle.cibleDrapeau = 0; if (J.drapeau && !S.unites.some(u => u.j !== 0 && Math.hypot(u.x - cd.x, u.y - cd.y) < 1000)) send({ t: 'drapeau', rappel: true }); }
  // acte II : ponts, lanternes, moulin au bord de l'eau, scierie
  if (ch >= 8 && S.pontsCasses && S.pontsCasses.every(x => x) && S.res[0].bois >= 60 && !J.drapeau) { const p = carte.riviere.ponts.reduce((a, b) => Math.hypot(b.x - cd.x, b.y - cd.y) < Math.hypot(a.x - cd.x, a.y - cd.y) ? b : a); cible = { x: p.x, y: p.y + 200 }; }
  S.epargne = ch === 8 && !st.moulinEau ? { bois: 60, pierre: 40 } : ch === 9 && !S.bat.some(b => b.j === 0 && b.type === 'scierie') ? { bois: 80, pierre: 40 } : null;
  if (pas % 40 === 0 && ch >= 8) {
    const lan = S.bat.filter(b => b.j === 0 && b.type === 'lanterne').length;
    if (lan < 3 && S.res[0].bois >= 6) { const p = libreProche('lanterne', { x: cd.x + 500 * (lan - 1), y: cd.y + 500 }); if (p) send({ t: 'cons', type: 'lanterne', ...p }); }
    if (!st.moulinEau && !S.bat.some(b => b.j === 0 && b.type === 'moulin' && b.niv === 0)) { const p = libreProche('moulin', { x: cd.x + 300, y: Rg.donjonDe ? M.LIEUX.camp.y - 3300 : 0 }); if (p) { const e = Rg.commande(S, carte, 0, 'prince', { t: 'cons', type: 'moulin', ...p }); if (e && pas % 2000 === 0) log('moulin : ' + e); else if (!e) salle.grille = Rg.grilleAvecBat(S, carte); } }
    if (ch === 9 && !S.bat.some(b => b.j === 0 && b.type === 'scierie')) { const p = libreProche('scierie', cd); if (p) send({ t: 'cons', type: 'scierie', ...p }); }
  }
  if (cible) va(cible);
    pas++;
  };
}
