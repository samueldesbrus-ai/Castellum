// Simulation d'équilibrage : bot contre bot, plusieurs cartes. Usage : node outils/sim_duel.mjs [parties] [taille]
const M = await import('../duel/monde.js'), Rg = await import('../duel/regles.js'), C = await import('../duel/combat.js');
const { pasPartie } = await import('../duel/partie.js'), { Bot } = await import('../duel/bot.js');
const N = +(process.argv[2] || 4), taille = process.argv[3] || 'moyenne';
const HH = M.ORDRE_HEROS;
const fins = [];
for (let k = 0; k < N; k++) {
  const reglages = M.reglagesPropres({ taille, brouillard: '1', pillards: '1' });
  const S = { graine: 1000 + k * 77, reglages, joueurs: [], t: 0, mode: 'duel' };
  const carte = M.genCarte(S.graine, reglages);
  Rg.initEco(S, carte);
  const hs = [HH[k % 4], HH[(k + 1) % 4]];
  hs.forEach((h, i) => S.joueurs.push({ id: 'b' + i, heros: h, nom: h, ...M.heroDepart(carte, i) }));
  C.initCombat(S, carte, reglages);
  const P = { s: S, carte, grille: Rg.grilleAvecBat(S, carte) }, bots = [new Bot(0), new Bot(1)];
  const log = []; let immobiles = 0;
  const pos = new Map();
  for (let pas = 0; pas < 20 * 60 * 25 && !S.fin; pas++) {
    bots.forEach(b => b.pas(S, carte, .05));
    pasPartie(P, .05);
    if (pas % (20 * 60) === 0) {
      const m = Math.round(S.t / 60);
      log.push(m + "'" + S.joueurs.map((J, j) => `[d${Rg.donjonDe(S, j).niv} v${Rg.population(S, j)} b${S.bat.filter(b => b.j === j).length} a${(S.unites || []).filter(u => u.j === j).length}c${(S.unites || []).filter(u => u.j === j && u.type==='catapulte').length} r${Math.round(S.res[j].bois)}/${Math.round(S.res[j].pierre)}/${Math.round(S.res[j].or)} pv${Math.round(Rg.donjonDe(S, j).pv)}]`).join(''));
      // villageois immobiles depuis une minute (hors chantier et repos)
      for (const v of S.vil) { const p = pos.get(v.id); if (p && Math.hypot(p.x - v.x, p.y - v.y) < 4 && v.etat === 'marche') immobiles++; pos.set(v.id, { x: v.x, y: v.y }); }
    }
  }
  const t = S.t / 60;
  fins.push(t);
  console.log(`partie ${k + 1} ${hs.join(' vs ')} : ${S.fin ? 'fin à ' + t.toFixed(1) + ' min, gagnant ' + S.fin.gagnant + (S.fin.subite ? ' (mort subite)' : '') : 'pas de fin'} · bloqués ${immobiles}`);
  console.log('  ' + log.join('\n  '));
}
console.log('durées', fins.map(x => x.toFixed(1)).join(' '));
