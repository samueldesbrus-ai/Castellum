// Ex Ruinis — un pas de partie et l'aiguillage des commandes, communs au serveur, à la salle hors ligne
// (duel contre un bot), à la campagne solo et aux simulations d'équilibrage.
import { pasHeros } from './monde.js';
import { pasEco, commande, grilleAvecBat, repousseMurs, lentJour, JOUR_LENT } from './regles.js';
import { initCombat, pasCombat, commandeCombat } from './combat.js';

export const COMMANDES = ['cons', 'amel', 'form', 'rep', 'mur', 'renfort', 'recrue', 'drapeau', 'ordre', 'vente', 'nuit', 'sortie'];

export function commandeJoueur(S, carte, j, m) {
  const heros = S.joueurs[j].heros;
  if (m.t === 'recrue' || m.t === 'drapeau' || m.t === 'sortie') return commandeCombat(S, carte, j, heros, m);
  if (m.t === 'ordre') { const a = commande(S, carte, j, heros, m), b = commandeCombat(S, carte, j, heros, m); return a && b ? a : null; }
  return commande(S, carte, j, heros, m);
}

// P = { s: état, carte, grille } ; renvoie les événements du pas
export function pasPartie(P, dt) {
  const S = P.s; S.t += dt * (lentJour(S) ? JOUR_LENT : 1);
  S.joueurs.forEach((J, i) => { pasHeros(J, dt, P.grille, P.carte); repousseMurs(S, J, i); });
  const evts = [], heros = S.joueurs.map(J => J.heros);
  pasEco(S, P.carte, P.grille, dt, heros, evts);
  if (!S.unites) initCombat(S, P.carte, S.reglages);
  pasCombat(S, P.carte, P.grille, dt, heros, evts);
  if (S.batChange) { S.batChange = false; P.grille = grilleAvecBat(S, P.carte); evts.batChange = true; }
  return evts;
}
