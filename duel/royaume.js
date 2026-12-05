// Ex Ruinis — duel, étape 2 côté navigateur : ressources, villageois, construction sur hexagones, jour et nuit.
import { HEROS } from './monde.js';
import { UNITES, TYPES_U, RECRUES, armee, armeeMax, coutU, engins, MAX_SIEGE, placesTour } from './combat.js';
import { orientable, orientVers, orientDe, BAT, CONSTRUCTIBLES, STOCK, CYCLE, JOUR, NUIT, VIL_COUT, VIL_T, hexVersMonde, mondeVersHex, coinsHex, cases, centreBat, placementOk, coutPour, peutPayer, capacite, population, impotDe, donjonDe, phaseDuJour, grilleAvecBat, DIRS, MUR, SEG, panLibre, portesAuto, coutMurs, mursDepuis, indexMurs, vueBat, nomBat, RENFORT, valeurVente, resteReel, imgBat, COR, SUBITE, zoneChantier } from './regles.js';

let D = null, envoyer = null;
const NOMS_RES = { bois: 'bois', pierre: 'pierre', or: 'or' };
const ICO = { bois: 'a/buche.webp', pierre: 'a/pierre.webp', or: 'a/ico-or.webp' };

// ---------------------------------------------------------------- styles et interface
const css = document.createElement('style');
css.textContent = `
#rhud{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 52px);display:flex;gap:6px;z-index:5;pointer-events:none}
#rhud .chip{font-size:16px}
#rhud .chip img{width:24px;height:24px}
#rjour{position:fixed;left:10px;top:calc(env(safe-area-inset-top) + 96px);z-index:5;pointer-events:none;font-size:14px}
#robj{position:fixed;left:10px;top:calc(env(safe-area-inset-top) + 132px);z-index:5;font-size:15px;max-width:min(300px,70vw);cursor:pointer;text-align:left;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (max-width:600px){#robj{max-width:calc(100vw - 84px)}}
#rbar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 14px);display:flex;gap:10px;z-index:6}
#rbar .btn{margin:0;font-size:18px;padding:10px 18px}
@media (max-width:420px){#rbar{gap:7px;width:max-content;max-width:98vw}#rbar .btn{white-space:nowrap;font-size:16px;padding:9px 12px}#rbar .btn.ico{padding:3px 6px}#rbar .btn.ico img{width:34px;height:34px}}
@media (max-width:350px){#rbar{gap:5px}#rbar .btn{font-size:14px;padding:8px 9px}}
#rbar .btn.sec{background:#45386A;color:#F7EFDF}
.rpanel .act.vente{margin-top:10px;border-top:1px dashed rgba(0,0,0,.18);padding-top:10px}.rpanel .btn.vend{background:#8A5A2B;color:#F7EFDF}.rpanel .btn.vend.sur{background:#C0392B}.rpanel .pvente{font-size:14px;opacity:.75;margin-top:4px}
.rpanel{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 76px);width:min(520px,94vw);max-height:58vh;overflow-y:auto;background:rgba(35,26,54,.95);border-radius:20px;padding:14px 16px;z-index:7;color:#F7EFDF;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.vole{position:fixed;left:0;top:0;width:28px;height:28px;z-index:40;pointer-events:none;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}
#rchoix{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 82px);z-index:9;width:min(440px,92vw);box-sizing:border-box;background:rgba(35,26,54,.94);border:2px solid #FFD25A;border-radius:16px;padding:10px 12px;color:#F7EFDF;font-size:15px;line-height:1.3;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.5)}
#rchoix b{color:#FFE2A8}#rchoix button{display:block;margin:8px auto 0;border:0;border-radius:12px;background:#45386A;color:#F7EFDF;font-size:15px;padding:7px 18px}
.rpanel h3{margin:0 0 6px;font-size:20px;color:#FFE2A8;padding-right:44px}
.rpanel .rx{position:sticky;float:right;top:0;margin:-4px -6px 0 8px;width:40px;height:40px;border-radius:50%;border:0;background:#45386A;color:#F7EFDF;font-size:20px;font-weight:700;cursor:pointer;z-index:2}
.rpanel p{margin:4px 0;font-size:16px;line-height:1.35;color:#D9CCE8}
.rpanel p.pli{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;cursor:pointer;position:relative}.rpanel p.pli.ouvert{display:block}.rpanel p.pli:not(.ouvert){padding-right:20px}.rpanel p.pli:not(.ouvert)::after{content:'▾';position:absolute;right:2px;bottom:0;color:#FFD25A;font-weight:700}
.rpanel .bl{display:flex;align-items:center;gap:10px;padding:8px;border-radius:14px;background:#2E2448;margin:6px 0;cursor:pointer;border:2px solid transparent;width:100%;font:inherit;color:inherit;text-align:left}
.rpanel .bl:disabled{opacity:.45;cursor:not-allowed}
.rpanel .bl img{width:62px;height:50px;object-fit:contain;flex:none}
.rpanel .bl b{display:block;font-size:17px}.rpanel .bl small{font-size:14px;opacity:.85}
.rpanel .cout{display:inline-flex;gap:8px;font-weight:700;font-size:15px}.rpanel .cout span{display:inline-flex;align-items:center;gap:3px}.rpanel .cout img{width:18px;height:18px}
.rpanel .cout .manque{color:#FF9C8A}
.btn .cout .manque{background:#7A1E14;color:#FFF3E6;border-radius:8px;padding:0 5px}
.rpanel .btn:disabled{opacity:.6;filter:grayscale(.35);cursor:not-allowed}
.rpanel p.il-manque{color:#FFB3A3;font-weight:700}
.rpanel .ligne{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0;font-size:16px}
.rpanel .pm{display:flex;align-items:center;gap:8px}.rpanel .pm button{width:40px;height:40px;border-radius:12px;border:0;background:#45386A;color:#F7EFDF;font-size:22px;font-weight:700;cursor:pointer}
.rpanel .pm b{min-width:26px;text-align:center;font-size:20px}
.rpanel .act{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.rpanel .act .btn{margin:0;font-size:17px;padding:10px 16px;min-height:48px;white-space:normal;display:inline-flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;max-width:100%;height:auto;line-height:1.3}
.rpanel .act .btn.sec{background:#45386A;color:#F7EFDF}
.rpanel .barre{height:8px;border-radius:4px;background:#45386A;overflow:hidden;margin:6px 0}.rpanel .barre i{display:block;height:100%;background:#F0A25A}
#rplace{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 14px);display:flex;gap:8px;z-index:7;flex-wrap:wrap;justify-content:center;width:min(560px,96vw)}
#rplace .btn{margin:0;font-size:16px;padding:10px 16px}#rplace .btn.sec{background:#45386A;color:#F7EFDF}
#rplace .cout{display:inline-flex;gap:6px;margin-left:6px}#rplace .cout span{display:inline-flex;align-items:center;gap:3px}#rplace .cout img{width:18px;height:18px}#rplace .cout .manque{color:#B3261E}
#rplace .aide{width:100%;text-align:center;background:rgba(35,26,54,.88);border-radius:12px;padding:6px 10px;font-size:14px}
#rchat{position:fixed;left:10px;bottom:calc(env(safe-area-inset-bottom) + 76px);width:min(330px,70vw);z-index:6;display:flex;flex-direction:column;gap:4px;pointer-events:none}
#rchat .m{background:rgba(35,26,54,.82);border-radius:12px;padding:5px 10px;font-size:14px;color:#F7EFDF;transition:opacity .6s}
#rchat .m b{margin-right:4px}
#rchatin{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 76px);width:min(520px,94vw);background:rgba(35,26,54,.96);border-radius:18px;padding:10px;z-index:8;display:flex;flex-wrap:wrap;gap:6px}
#rchatin input{flex:1;min-width:0;font:inherit;font-size:16px;border-radius:12px;border:0;padding:10px 12px;background:#F7EFDF;color:#231A36}
#rchatin .btn{margin:0;font-size:16px;padding:9px 14px}
#rbar .btn.ico{padding:4px 8px}#rbar .btn.ico img{width:38px;height:38px;display:block}
#rbar .btn.ico.on{background:#F0A25A}
#rtemps{position:fixed;right:10px;top:calc(env(safe-area-inset-top) + 236px);z-index:5;font-size:15px;font-weight:700;pointer-events:none}
@media (min-width:601px){#rtemps{top:calc(env(safe-area-inset-top) + 130px)}}
#rbar #rnuit{background:#2E2A5A;color:#FFE2A8;white-space:nowrap;position:relative;min-width:50px;padding-left:10px;padding-right:10px}#rbar #rnuit.sur{background:#C0392B;color:#fff}#rbar #rnuit i{position:absolute;right:-6px;top:-8px;background:#C8282E;color:#fff;font:800 12px Trebuchet MS,sans-serif;font-style:normal;border-radius:10px;padding:2px 6px;border:2px solid #FFE2A8}
#rfile{position:fixed;left:10px;bottom:calc(env(safe-area-inset-bottom) + 84px);z-index:5;display:flex;gap:6px;pointer-events:none;flex-wrap:wrap;max-width:70vw}
#rfile .fi{position:relative;width:52px;height:52px;border-radius:50%;background:conic-gradient(#FFD25A var(--p,0%),rgba(35,26,54,.88) 0);display:grid;place-items:center;box-shadow:0 3px 8px rgba(0,0,0,.45)}
#rfile .fi.att{background:rgba(35,26,54,.88)}
#rfile .fi img{width:44px;height:44px;border-radius:50%;background:#3B2F57;object-fit:cover}
#rfile .fi b{position:absolute;right:-4px;bottom:-4px;background:#FFD25A;color:#231A36;border-radius:10px;font:800 13px Trebuchet MS,sans-serif;padding:1px 6px}
#rfile .fi s{position:absolute;left:50%;top:-14px;transform:translateX(-50%);text-decoration:none;color:#FFE2A8;font:700 12px Trebuchet MS,sans-serif;text-shadow:0 1px 2px #000}
#rchoix .chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:8px 0 4px}#rchoix .chips button{margin:0;padding:5px 10px;font-size:14px;border-radius:12px;background:#45386A;opacity:.55}#rchoix .chips button.on{opacity:1;background:#6A55A0;box-shadow:0 0 0 2px #FFD25A inset}
#resc{position:fixed;right:10px;bottom:calc(env(safe-area-inset-bottom) + 90px);z-index:6;display:flex;flex-direction:column;gap:8px}#resc button{width:54px;height:54px;border-radius:16px;border:2px solid rgba(255,226,168,.5);background:rgba(35,26,54,.9);color:#FFE2A8;font:800 20px Trebuchet MS,sans-serif;position:relative;box-shadow:0 3px 8px rgba(0,0,0,.45)}#resc button.on{border-color:#FFD25A;background:#6A55A0}#resc button span{position:absolute;right:-6px;top:-6px;background:#FFD25A;color:#231A36;border-radius:10px;font-size:12px;padding:1px 6px}
#rchoix .l2{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px;margin:6px 0 2px}#rchoix .esc{font-size:14px;display:inline-flex;align-items:center;gap:5px}#rchoix .esc button{display:inline-block;margin:0;width:38px;height:36px;padding:0;font-size:17px;font-weight:800}#rchoix .esc button.on{background:#6A55A0;box-shadow:0 0 0 2px #FFD25A inset}
#rchoix .nb{display:inline-flex;align-items:center;gap:8px}#rchoix .nb button{display:inline-block;margin:0;width:38px;height:36px;padding:0;font-size:20px}#rchoix .nb b{min-width:44px}
.rpanel .garn{display:flex;gap:6px;align-items:center;margin:6px 0}.rpanel .garn img{width:38px;height:38px;border-radius:50%;background:#3B2F57;object-fit:cover}.rpanel .garn i{width:38px;height:38px;border-radius:50%;border:2px dashed rgba(247,239,223,.35);box-sizing:border-box}
#rtemps.cor,#rjour.cor{background:#7A1E14;color:#FFE2A8}
#rcarte{position:fixed;inset:0;z-index:25;display:flex;align-items:center;justify-content:center;background:rgba(20,14,34,.55)}
#rcarte .c{background:#2E2448;border-radius:22px;padding:18px 18px 16px;width:min(360px,88vw);color:#F7EFDF;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.6);animation:rpop .35s cubic-bezier(.2,1.4,.4,1)}
#rcarte img{width:110px;height:110px;object-fit:contain;margin:-4px auto 4px;display:block;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45))}
#rcarte h3{margin:2px 0 6px;font-size:22px;color:#FFE2A8}#rcarte p{margin:6px 0;font-size:15px;line-height:1.35;color:#E6DDF2}
#rcarte .btn{margin-top:10px}
@keyframes rpop{from{transform:scale(.7);opacity:0}to{transform:scale(1);opacity:1}}
.rpanel .bl.ferme{opacity:.5}
#rchatin .vite{background:#45386A;color:#F7EFDF;border:0;border-radius:12px;padding:7px 10px;font:inherit;font-size:14px;cursor:pointer}
`;
document.head.appendChild(css);

const mk = (html, id, cls) => { const e = document.createElement('div'); if (id) e.id = id; if (cls) e.className = cls; e.innerHTML = html; e.classList.add('hidden'); document.body.appendChild(e); return e; };
const rhud = mk('', 'rhud');
const rjour = mk('', 'rjour', 'chip');
const robj = mk('', 'robj', 'chip');
const rbar = mk('<button class="btn" id="rcons">🔨 Construire</button><button class="btn sec" id="rvil">👥 Villageois</button><button class="btn sec ico" id="rdrap" aria-label="Drapeau"><img src="a/ico/drapeau.webp" alt=""></button><button class="btn sec" id="rmsg" aria-label="Discuter">💬</button>', 'rbar');
const rcarte = mk('', 'rcarte');
const rchat = mk('', 'rchat'), rchatin = mk('', 'rchatin');
const panel = mk('', null, 'rpanel');
const rplace = mk('', 'rplace');
const rtemps = mk('', 'rtemps', 'chip');
const rfile = mk('', 'rfile');

function coutHtml(c, res) {
  if (!c) return '';
  return '<span class="cout">' + Object.entries(c).map(([k, v]) => `<span class="${(res[k] || 0) < v ? 'manque' : ''}"><img src="${ICO[k]}" alt="">${v}</span>`).join('') + '</span>';
}
function manque(c, res) { if (!c) return ''; const L = Object.entries(c).filter(([k, v]) => (res[k] || 0) < v).map(([k, v]) => (v - Math.floor(res[k] || 0)) + ' ' + k); return L.length ? `<p class="il-manque">Il te manque ${L.join(', ')}.</p>` : ''; }
function moi() { return D.joueurs[D.vous]; }
export function vibre(motif) { try { if (localStorage.getItem('exr-vibre') === '0') return; } catch (e) {} if (navigator.vibrate) try { navigator.vibrate(motif); } catch (e) {} }
function monHeros() { return moi() ? moi().heros : 'prince'; }
function mesRes() { return (D.S && D.S.res[D.vous]) || { bois: 0, pierre: 0, or: 0 }; }

const charge = n => { if (IMG[n]) return; const i = new Image(); i.onload = () => { IMG[n] = i; toiles.clear(); }; i.src = 'a/' + n + '.webp'; IMG[n] = { width: 0 }; };
['duel/pieu', 'duel/porte-face', 'duel/poteau-torche', 'duel/battants', 'duel/porte-ouverte-g', 'duel/porte-ouverte-d', 'prince2', 'prince3'].forEach(charge);
['maison', 'atelier', 'carriere', 'donjon', 'tour', 'caserne'].forEach(t => [1, 2, 3].forEach(n => charge('bat/' + t + '-' + n)));
['moulin-vent', 'moulin-eau', 'scierie', 'atelier-siege', 'lanterne', 'catapulte', 'ch-terre', 'ch-fondation', 'ch-echafaudage', 'forge', 'forge-ruine', 'puits', 'champ-ble', 'r-pierre-ruine', 'ch-avance', 'ch-brule', 'ch-ruine-pierre', 'camp-tente', 'camp-chaudron', 'camp-butin'].forEach(n => charge('bat/' + n));
['herbe-seche', 'touffe', 'fleurs', 'coquelicots', 'dalles', 'mare', 'roseaux', 'chemin'].forEach(n => charge('sol/' + n));
['bleu', 'vert', 'rouge', 'violet'].forEach(t => { for (const u of ['archer', 'lancier', 'cavalier']) SHEETS['duel/troupe-' + u + '-' + t] = 7; SHEETS['duel/troupe-archer-att-' + t] = 4; SHEETS['duel/troupe-lancier-att-' + t] = 4; });
['gourdin', 'archer', 'chef'].forEach(k => { SHEETS['duel/pillard-' + k + '-a'] = 7; SHEETS['duel/pillard-' + k + '-att'] = 3; });
['chasseresse', 'chevalier', 'duchesse'].forEach(h => [2, 3].forEach(n => { SHEETS['duel/heros-' + h + '-' + n + '-a'] = 7; SHEETS['duel/heros-' + h + '-' + n + '-b'] = 7; }));
// l'apparence des troupes : course, attaque (et la ligne « touché »), échelle de dessin
const SPR = {
  lancier: { a: c => 'duel/troupe-lancier-' + c, att: c => 'duel/troupe-lancier-att-' + c, r: [0, 1, 2], k: .71 },
  archer: { a: c => 'duel/troupe-archer-' + c, att: c => 'duel/troupe-archer-att-' + c, r: [0, 1, 2], k: .71 },
  cavalier: { a: c => 'duel/troupe-cavalier-' + c, k: .8 },
  pillard: { a: () => 'duel/pillard-gourdin-a', att: () => 'duel/pillard-gourdin-att', r: [0, 1], k: .71 },
  pillardArcher: { a: () => 'duel/pillard-archer-a', att: () => 'duel/pillard-archer-att', r: [0, 1], k: .71 },
  chefPillard: { a: () => 'duel/pillard-chef-a', att: () => 'duel/pillard-chef-att', r: [0, 1], k: .9 },
  // la campagne : les planches du solo (8 directions × 7 lignes)
  corvin: { a: () => 'corvin', solo: 'h8', k: .95, nom: 'Baron Corvin' },
  elia: { a: () => 'chasseresse', solo: 'h8', k: .89, nom: 'Elia' },
  brun: { a: () => 'forgeron', solo: 'h8', k: .88, nom: 'Brun' },
  aldric: { a: () => 'vieux-capitaine', solo: 'h8', k: .875, nom: 'Aldric' },
  sergent: { a: () => 'sergent', solo: 'sold', k: .76 },
  sanglier: { a: () => 'sanglier', solo: 'bete', k: .72 },
  ours: { a: () => 'ours', solo: 'bete', k: .84 },
  capitaine: { a: () => 'capitaine', solo: 'sold', k: .88 },
  arbaletrier: { a: () => 'archerE', solo: 'sold', k: .79 },
};
// lignes des planches du solo : soldats (repos 0, course 1-4, attaque 5-6), héros (course 0-3, attaque 4-5)
const LIGNES = { sold: { repos: [0], course: [1, 2, 3, 4], att: [5, 6, 5] }, h8: { repos: [0], course: [0, 1, 2, 3], att: [4, 5, 5, 4] }, bete: { repos: [0], course: [1, 2, 3], att: [4, 5] } };
// une carte pour expliquer chaque mécanisme la première fois (principe Mala Luna)
const CARTES = {
  impot: ['a/ico/coffre.webp', 'L\'impôt de l\'aube', 'À chaque lever du soleil, ton donjon et tes maisons paient de l\'or. Plus de maisons, plus d\'or : c\'est lui qui paie villageois et soldats.'],
  nuit: ['a/bat/lanterne.webp', 'La nuit tombe', 'On y voit moins loin. Les feux, les maisons et les lanternes éclairent ton royaume. Certaines nuits, des pillards rôdent.'],
  sanglier: ['a/carte-sanglier.webp', 'Le sanglier', 'Il charge qui s\'approche de sa bauge, puis y retourne. Abats-le : il rapporte de l\'or, bien utile au début.'],
  ours: ['a/carte-ours.webp', 'L\'ours', 'Il garde les coffres des confins. Très solide : viens avec quelques soldats. Il rapporte beaucoup d\'or.'],
  raid: ['a/ico/defense.webp', 'Des pillards !', 'Ils volent tes réserves et brûlent tes chantiers. Ton héros et ton donjon tirent seuls ; une tour d\'archers et quelques soldats les arrêtent mieux.'],
  caserne: ['a/ico/caserne.webp', 'Ta première caserne', 'Touche-la pour former des soldats. Ton armée suit ton héros partout. Les lanciers arrêtent les cavaliers, les cavaliers fondent sur les archers, les archers usent les lanciers.'],
  soldat: ['a/ico/drapeau.webp', 'Le drapeau', 'Touche le drapeau, puis un endroit de la carte : ton armée y marche en rangs, la tient et attaque tout ce qui approche. Touche-le encore pour la rappeler.'],
  ordre: ['a/ico/objectifs.webp', 'Donner un ordre', 'Touche une de tes recrues, puis un lieu : un arbre ou un rocher, elle y récolte ; un chantier, elle le bâtit ; une de tes tours, les soldats y montent et tirent à l\'abri ; ton héros, ils le suivent ; ailleurs, ils gardent l\'endroit et attaquent ce qui approche. Avec plusieurs soldats, choisis lesquels et combien dans le bandeau.'],
  cor: ['a/ico/combat.webp', 'Le cor de guerre', 'Dix minutes ont passé : l\'impôt et les formations vont deux fois plus vite. C\'est le moment de frapper.'],
  subite: ['a/ico/combat.webp', 'Mort subite', 'Quinze minutes : les donjons s\'effritent. Le plus abîmé tombera le premier. Attaque, ou répare… en tenant bon !'],
  siege: ['a/bat/catapulte.webp', 'L\'atelier de siège', 'Il construit des catapultes : lentes et fragiles, mais elles abattent murs et donjons de loin. Garde-les derrière tes soldats.'],
  moulin: ['a/bat/moulin-eau.webp', 'Le moulin', 'Il rapporte de l\'or à chaque aube. Bâti au bord de la rivière, c\'est un moulin à eau qui rapporte moitié plus.'],
  riviere: ['a/bat/pont.webp', 'La rivière', 'On ne la passe qu\'aux ponts. Au-delà, des filons d\'or gardés par des pillards : abats leur camp pour le butin.'],
};
function carte(k) {
  if (!CARTES[k] || !D.actif) return;
  let vu = false; try { vu = localStorage.getItem('exr-carte-' + k) === '1'; } catch (e) {}
  if (vu) return;
  if (!rcarte.classList.contains('hidden')) { (D.cartesAttente || (D.cartesAttente = [])).includes(k) || D.cartesAttente.push(k); return; }
  try { localStorage.setItem('exr-carte-' + k, '1'); } catch (e) {}
  const [img, t, txt] = CARTES[k];
  rcarte.innerHTML = `<div class="c"><img src="${img}" alt=""><h3>${t}</h3><p>${txt}</p><button class="btn">Compris</button></div>`;
  rcarte.classList.remove('hidden'); if (typeof snd === 'function') snd('carte', .5);
  rcarte.querySelector('.btn').onclick = () => { rcarte.classList.add('hidden'); const n = D.cartesAttente && D.cartesAttente.shift(); if (n) setTimeout(() => carte(n), 400); };
}
export { carte as montrerCarte };
export function initRoyaume(etat, envoi) {
  D = etat; envoyer = envoi;
  document.getElementById('rmsg').onclick = () => (rchatin.classList.contains('hidden') ? ouvrirChat() : fermerChat());
  document.getElementById('rdrap').onclick = () => {
    const me = D.h[D.vous];
    if (me && me.drapeau) { envoyer({ t: 'drapeau', rappel: true }); toast('Ton armée revient vers toi', 2); return; }
    D.drapeauMode = !D.drapeauMode; D.choix = null; bandeauChoix(); document.getElementById('rdrap').classList.toggle('on', D.drapeauMode);
    toast(D.drapeauMode ? 'Touche la carte : ton armée y marchera et attaquera tout ce qu\'elle trouve' : 'Drapeau annulé', 2.6);
  };
  // tracé des palissades au doigt
  cv0().addEventListener('pointerdown', e => { if (!D.trace) return; const w = ecranVersMonde(e.clientX, e.clientY); D.trace.doigt = true; traceVers(w, true); });
  addEventListener('pointermove', e => { if (!D.trace || !D.trace.doigt) return; traceVers(ecranVersMonde(e.clientX, e.clientY), false); });
  addEventListener('pointerup', () => { if (D.trace) { D.trace.doigt = false; majTrace(); } });
  document.getElementById('rcons').onclick = () => (D.ui === 'cons' ? fermerPanel() : menuConstruire());
  document.getElementById('rvil').onclick = () => (D.ui === 'vil' ? fermerPanel() : menuVillageois());
  // touche courte sur la carte : choisir une case ou un bâtiment
  let down = null;
  const cv = document.getElementById('c');
  cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  cv.addEventListener('pointerup', e => {
    if (!down || !D.actif) return;
    if (D.pince || D.pinceT > performance.now()) { down = null; return; }
    const court = performance.now() - down.t < 350 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 14; down = null;
    if (court) toucher(e.clientX, e.clientY);
  });
}

export function montrerUI(on) {
  [rhud, rjour, robj, rbar, rchat, rfile].forEach(e => e.classList.toggle('hidden', !on));
  if (!on) rcarte.classList.add('hidden');
  document.getElementById('rmsg').style.display = D.mode === 'campagne' ? 'none' : '';
  if (on && D.mode !== 'campagne') { D.objI = null; let vu = false; try { vu = localStorage.getItem('exr-duel-but') === '1'; } catch (e) {} if (!vu) setTimeout(() => { if (D.actif) aideBut(); }, 900); }
  if (!on) { fermerPanel(); finPlacement(); finTrace(); fermerChat(); }
}

// ---------------------------------------------------------------- messages du serveur
function applique(S, eco) {
  S.res = eco.res; S.rep = eco.rep; S.form = eco.form; S.coffres = eco.coffres || S.coffres; S.camps = eco.camps || S.camps; S.formU = eco.formU || S.formU;
  const avant = S.bat ? S.bat.length : -1;
  S.bat = eco.bat;
  if (S.bat.length !== avant) D.grille = grilleAvecBat(S, D.carte);
  S.murs = mursDepuis(eco.murs); indexMurs(S);
}
export function recevoirInit(m) {
  const S = D.S = { noeuds: { a: D.carte.arbres.map(() => STOCK.bois), r: D.carte.rochers.map(() => STOCK.pierre), f: D.carte.filons.map(() => STOCK.or) }, eau: D.carte.eau || [] };
  applique(S, m.eco);
  noeuds(m.n || []);
  D.vil = new Map(); villageois(m.v || [], true);
  D.tt = m.tt || 0;
}
export function recevoirEco(m) { if (!D.S) return; applique(D.S, m); noeuds(m.n || []); majHud(); if (D.ui) rafraichirPanel(); }
export function recevoirEtat(m) { if (m.v) villageois(m.v, false); if (m.u) unites(m.u); if (m.tt != null) D.tt = m.tt; }
function unites(L) {
  D.uni = D.uni || new Map(); const vus = new Set(), now = performance.now();
  for (const [id, j, ty, x, y, dir, pv, etat] of L) {
    vus.add(id); let u = D.uni.get(id);
    if (!u) { u = { id, j, type: TYPES_U[ty], x, y, animT: Math.random() * 2 }; D.uni.set(id, u); }
    const dts = u.t0 ? (now - u.t0) / 1000 : 0; if (dts > .03 && dts < .6 && u.sx != null) { u.vx = (x - u.sx) / dts; u.vy = (y - u.sy) / dts; }
    if (u.pv != null && pv < u.pv) u.touche = .18; // éclat blanc quand il est touché
    u.t0 = now; u.sx = x; u.sy = y; u.dir = dir; u.pv = pv; u.etat = etat;
  }
  for (const id of [...D.uni.keys()]) if (!vus.has(id)) { const u = D.uni.get(id); if (u.pv <= 30) (D.morts || (D.morts = [])).push({ ...u, t: 0 }); D.uni.delete(id); if (D.choix && D.choix.id === id) { D.choix = null; bandeauChoix(); } }
}
export function recevoirEvt(m) {
  const mien = m.j === D.vous;
  if (m.t === 'impot' && mien) { const dj = donjonDe(D.S, D.vous); if (dj) { const c = centreBat(dj); voler('or', c.x, c.y - 160, Math.min(10, Math.ceil(m.n / 3))); } toast('L\'aube se lève : +' + m.n + ' or d\'impôt', 2.6); if (typeof snd === 'function') snd('bourse', .6); setTimeout(() => carte('impot'), 1200); }
  if (m.t === 'fini' && mien && m.type === 'caserne' && m.niv === 1) setTimeout(() => carte('caserne'), 800);
  if (m.t === 'fini' && mien && m.type === 'siege') setTimeout(() => carte('siege'), 800);
  if (m.t === 'fini' && mien && m.type === 'moulin' && m.niv === 1) setTimeout(() => carte('moulin'), 800);
  if (m.t === 'cor') { toast('📯 Le cor de guerre ! Impôt et formations doublés', 3.5); if (typeof snd === 'function') snd('cor', .8); carte('cor'); }
  if (m.t === 'subite') { toast('⚔️ Mort subite : les donjons s\'effritent !', 3.5); if (typeof snd === 'function') snd('cor', .9); carte('subite'); }
  if (m.t === 'pille' && mien && !(D.pilleT > 0)) { D.pilleT = 4; vibre([40, 30, 40]); toast('Les pillards volent tes réserves !', 2); }
  if (m.t === 'camp') { toast(mien ? 'Camp de pillards abattu : +' + m.n + ' or de butin' : 'Ton adversaire a pillé un camp de pillards', 2.6); if (mien && typeof snd === 'function') snd('bourse', .7); if (D.S && D.S.camps) D.S.camps[m.f] = 0; }
  if (m.t === 'boulet') { (D.boulets || (D.boulets = [])).push({ a: m.a, b: m.b, t: 0 }); if (typeof snd === 'function') snd('palissade', .35, m.a[0], m.a[1]); return; }
  if (m.t === 'fini' && mien && typeof snd === 'function') snd('construit', .6);
  if (m.t === 'fini' && mien && !m.releve) toast(BAT[m.type].nom + (m.niv > 1 ? ' niveau ' + m.niv : '') + ' terminé' + (BAT[m.type].nom.endsWith('e') && m.type !== 'atelier' ? 'e' : ''), 2.2);
  const snd2 = (k, v, x, y) => { if (typeof snd === 'function') snd(k, v, x, y); };
  // le toucher répond aussi : de courtes vibrations aux moments forts (Android ; l'iPhone ne les permet pas sur le web)
  const V = { fini: 18, soldat: 12, herosTombe: [90, 60, 90], batTombe: [60, 40, 60], butin: 10, coffre: [20, 40, 20], vente: 15, murTombe: 30 }[m.t];
  if (V && mien) vibre(V);
  if (m.t === 'tir') { (D.fleches || (D.fleches = [])).push({ a: m.a, b: m.b, t: 0 }); snd2('arc', .25, m.a[0], m.a[1]); D.h.forEach(H => { if (H && Math.hypot(H.sx - m.a[0], H.sy - 60 - m.a[1]) < 40) H.atkT = .45; }); return; }
  if (m.t === 'grogne') { snd2(m.type === 'ours' ? 'ours' : 'sanglier', m.type === 'ours' ? .7 : .55, m.x, m.y); return; }
  if (m.t === 'garnison' && mien) { snd2('porte-ferme', .35); if (!D.garnVue) { D.garnVue = 1; toast('Ils montent dans la tour : à l\'abri, ils tirent d\'en haut', 2.6); } return; }
  if (m.t === 'soldat' && mien) { toast(UNITES[m.type].nom + ' prêt : il suit ton héros', 1.8); snd2('epee', .4); D.nbSoldats = (D.nbSoldats || 0) + 1; if (D.nbSoldats === 2) setTimeout(() => carte('soldat'), 600); if (D.nbSoldats === 4) setTimeout(() => carte('ordre'), 600); }
  if (m.t === 'herosTombe') { toast(mien ? 'Ton héros est tombé ! Il se relève au donjon dans 10 s' : 'Le héros adverse est tombé !', 2.6); snd2('mort', .6); }
  if (m.t === 'herosRevient' && mien) toast('Ton héros se relève', 1.6);
  if (m.t === 'vente') {
    if (mien) { const L = ['bois', 'pierre', 'or'].filter(k => m[k] > 0); toast(L.length ? 'Vendu : ' + L.map(k => '+' + m[k] + ' ' + k).join(', ') : 'Démoli', 2); L.forEach((k, i) => setTimeout(() => voler(k, m.x, m.y - 60, Math.min(6, Math.ceil(m[k] / 8))), i * 160)); }
    eclats(m.x, m.y, 'bois'); snd2('palissade', .45, m.x, m.y); return;
  }
  if (m.t === 'batTombe') { toast(mien ? 'Un de tes bâtiments est détruit !' : 'Bâtiment ennemi détruit !', 2); if (m.x != null) { (D.ruines || (D.ruines = [])).push({ x: m.x, y: m.y, t: 0 }); secousse(mien ? 10 : 6); } snd2('palissade', .7, m.x, m.y); }
  if (m.t === 'murTombe') {
    snd2('palissade', .5, m.x, m.y); if (mien) toast('Une brèche dans ta palissade !', 2);
    const w = D.S && (D.S.murs || []).find(x => Math.hypot((x.a.x + x.b.x) / 2 - m.x, (x.a.y + x.b.y) / 2 - m.y) < 4);
    if (w && w.pierre) (D.breches || (D.breches = [])).push({ x: m.x, y: m.y, flip: (w.b.y - w.a.y) * (w.b.x - w.a.x) > 0 });
    if (m.x != null) { eclats(m.x, m.y, w && w.pierre ? 'pierre' : 'bois'); secousse(w && w.pierre ? 6 : 3); }
  }
  if (m.t === 'raid' && mien) { toast('Des pillards approchent de ton royaume !', 3); snd2('cor-ennemi', .7); setTimeout(() => carte('raid'), 1500); }
  if (m.t === 'butin' && mien) { snd2('piece', .4, m.x, m.y); if (m.x != null) voler('or', m.x, m.y - 40, Math.min(5, Math.ceil(m.n / 2))); }
  if (m.t === 'coffre' && D.S) { (D.S.coffres || (D.S.coffres = []))[m.i] = m.j + 1; (D.coffreT || (D.coffreT = {}))[m.i] = G.t; if (mien) { toast('Coffre trouvé : +' + m.n + ' or', 2.2); if (typeof snd === 'function') snd('bourse', .7); const c = D.carte.coffres[m.i]; if (c) voler('or', c.x, c.y - 40, Math.min(10, Math.ceil(m.n / 3))); } }
  if (m.t === 'vil' && mien) { toast('Un nouveau villageois rejoint ton royaume', 2.2); if (typeof snd === 'function') snd('niveau', .35); }
  if (m.t === 'murs' && mien) { toast('Palissade terminée : tes gens passent par les portes', 2.4); if (typeof snd === 'function') snd('palissade', .5); }
  if (m.t === 'plein' && mien) toast('Ton héros est chargé : rapporte tout au donjon', 2.2);
  if (m.t === 'depot' && mien && m.x != null) for (const k of ['bois', 'pierre', 'or']) if (m[k]) voler(k, m.x, m.y - 60, Math.min(4, m[k]));
  if (m.t === 'depot' && mien) { const L = ['bois', 'pierre', 'or'].filter(k => m[k]).map(k => m[k] + ' ' + k); toast('Déposé : ' + L.join(', '), 1.8); if (typeof snd === 'function') snd('bourse', .4); }
}
function noeuds(L) {
  for (const [k, i, v] of L) {
    D.S.noeuds[k][i] = v;
    const o = k === 'a' ? D.arbres[i] : k === 'r' ? D.rochers[i] : D.filons[i];
    if (!o) continue;
    if (k === 'a') { if (o.wood > v) o.shake = .25; o.wood = v; } else { if (o.stone > v) o.shake = .2; o.stone = Math.max(0, Math.min(o.max, Math.round(v / STOCK[k === 'r' ? 'pierre' : 'or'] * o.max))); if (v <= 0) o.stone = 0; }
  }
}
function villageois(L, force) {
  const vus = new Set();
  for (const [id, j, x, y, dir, etat, porte, , sk] of L) {
    vus.add(id);
    let v = D.vil.get(id);
    if (!v) { v = { id, j, x, y, dir, animT: Math.random() * 2, skin: sk >= 0 ? sk : id % 12 }; D.vil.set(id, v); }
    const now = performance.now(), dts = v.t0 ? (now - v.t0) / 1000 : 0;
    if (dts > .03 && dts < .6 && v.sx != null) { v.vx = (x - v.sx) / dts; v.vy = (y - v.sy) / dts; } else if (v.sx == null) { v.vx = 0; v.vy = 0; }
    v.t0 = now; v.sx = x; v.sy = y; v.dir = dir; v.etat = etat; v.porte = porte;
    if (force) { v.x = x; v.y = y; }
  }
  for (const id of [...D.vil.keys()]) if (!vus.has(id)) D.vil.delete(id);
}

// ---------------------------------------------------------------- chat
const VITE = ['Bien joué !', 'Attention !', 'Bonne chance', 'J\'arrive…', 'Pause ?', 'Revanche ?'];
function ouvrirChat() {
  fermerPanel();
  rchatin.innerHTML = '<input id="rtxt" maxlength="120" placeholder="Écris un message…" autocomplete="off"><button class="btn" id="renv">Envoyer</button>' + VITE.map(t => `<button class="vite">${t}</button>`).join('');
  rchatin.classList.remove('hidden');
  const inp = document.getElementById('rtxt');
  const go = t => { t = (t || '').trim(); if (!t) return; envoyer({ t: 'chat', txt: t }); fermerChat(); };
  document.getElementById('renv').onclick = () => go(inp.value);
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(inp.value); if (e.key === 'Escape') fermerChat(); };
  inp.onkeyup = e => e.stopPropagation();
  rchatin.querySelectorAll('.vite').forEach(b => b.onclick = () => go(b.textContent));
  setTimeout(() => inp.focus(), 50);
}
function fermerChat() { rchatin.classList.add('hidden'); rchatin.innerHTML = ''; }
export function recevoirChat(m) {
  const p = D.joueurs[m.j], col = p ? HEROS[p.heros].couleur : '#ccc', nom = p ? p.nom : '?';
  const e = document.createElement('div'); e.className = 'm';
  e.innerHTML = `<b style="color:${col}">${nom.replace(/[<>&]/g, '')}</b>`; e.appendChild(document.createTextNode(m.txt));
  rchat.appendChild(e); while (rchat.children.length > 5) rchat.firstChild.remove();
  setTimeout(() => { e.style.opacity = '0'; setTimeout(() => e.remove(), 700); }, 9000);
  if (m.j !== D.vous && typeof snd === 'function') snd('piece', .3);
}

// ---------------------------------------------------------------- le but, et des objectifs pour savoir quoi faire
const mes = t => (D.S ? D.S.bat.filter(b => b.j === D.vous && b.type === t) : []);
const OBJ = [
  ['Construis une maison', 'Elle loge 2 villageois et paie l\'impôt en or à chaque aube.', () => mes('maison').some(b => b.niv >= 1)],
  ['Construis un atelier près d\'une forêt', 'Tes bûcherons y déposent le bois sans revenir au donjon.', () => mes('atelier').some(b => b.niv >= 1)],
  ['Forme un villageois au donjon', 'Touche « Villageois », puis « Former ». Plus de bras, plus de ressources.', () => population({ vil: [...D.vil.values()] }, D.vous) >= 4],
  ['Construis une carrière près des rochers', 'La pierre sert aux améliorations et aux tours.', () => mes('carriere').some(b => b.niv >= 1)],
  ['Améliore ton donjon au niveau 2', 'Touche ton donjon. Son niveau débloque celui de tous tes bâtiments.', () => { const d = donjonDe(D.S, D.vous); return d && d.niv >= 2; }],
  ['Trouve un coffre d\'or sur la carte', 'Des coffres attendent loin de ton camp : marche dessus pour les ouvrir.', () => (D.S.coffres || []).some(x => x === D.vous + 1)],
  ['Entoure ton village d\'une palissade', '« Construire » → « Palissade », puis glisse le doigt de coin en coin.', () => (D.S.murs || []).filter(w => w.j === D.vous && w.niv >= 1).length >= 10],
  ['Bâtis une tour d\'archers', 'Une tour de guet voit loin ; améliorée, elle reçoit un archer.', () => mes('tour').some(b => b.niv >= 2)],
  ['Construis une caserne', 'Elle forme lanciers et archers. Ton armée suit ton héros.', () => mes('caserne').some(b => b.niv >= 1)],
  ['Lève une armée de 5 soldats', 'Touche la caserne pour former des soldats. Le niveau du donjon fixe la taille de l\'armée.', () => [...(D.uni || new Map()).values()].filter(u => u.j === D.vous).length >= 5],
  ['Prends le donjon adverse', 'Touche 🚩 puis le donjon ennemi : ton armée y marche, casse les murs et attaque. Le donjon tombé, tu as gagné.', () => false],
];
function aideBut() {
  ouvrirPanel(`<h3>Le but du duel</h3><p>Deux seigneurs, une vallée. Bâtis un royaume plus fort que celui d'en face : villageois, bâtiments, remparts, tours.</p><p><b>Pour gagner</b> : lever une armée à la caserne et prendre le donjon adverse. Gare aux pillards qui gardent les filons et attaquent certaines nuits.</p><p><b>En attendant</b>, suis les objectifs en haut à gauche : ils montrent quoi faire, dans l'ordre. Touche-les pour un conseil.</p><div class="act"><button class="btn" id="rbut">C'est parti</button></div>`, 'aide');
  document.getElementById('rbut').onclick = () => { try { localStorage.setItem('exr-duel-but', '1'); } catch (e) {} fermerPanel(); };
}
function majObjectif() {
  if (!D.S || !D.vil) return;
  if (D.mode === 'campagne') { const t = D.texteObj ? D.texteObj() : ''; if (robj.textContent !== t) robj.textContent = t; robj.classList.toggle('hidden', !t || !D.actif); return; }
  let i = OBJ.findIndex(o => !o[2]());
  if (D.objI != null && i > D.objI) { toast('Objectif atteint : ' + OBJ[D.objI][0], 2.4); if (typeof snd === 'function') snd('decouverte', .5); }
  D.objI = i;
  const txt = i < 0 ? '🎯 À l\'assaut !' : `🎯 ${OBJ[i][0]} (${i + 1}/${OBJ.length})`;
  if (robj.textContent !== txt) robj.textContent = txt;
}
robj.onclick = () => { if (D.mode === 'campagne') { if (D.panObj) D.panObj(ouvrirPanelF); return; } const i = D.objI; if (i == null || i < 0) aideBut(); else toast(OBJ[i][1], 4); };

// ---------------------------------------------------------------- HUD
export function majHud() {
  if (!D.S) return;
  const r = mesRes(), j = D.vous;
  const pop = population({ vil: [...D.vil.values()] }, j), cap = capacite(D.S, j);
  const html = ['bois', 'pierre', 'or'].map(k => `<div class="chip"><img src="${ICO[k]}" alt="">${Math.floor(r[k])}</div>`).join('') +
    `<div class="chip"><img src="a/ico-recrue.webp" alt="">${pop}/${cap}</div>`;
  if (rhud.innerHTML !== html) rhud.innerHTML = html;
  majFile(); if (D.escouades) majEscouades();
}
function majJour() {
  let tps = '';
  if (D.mode !== 'campagne') { const t = D.tt || 0; if (t > COR - 60 && t < COR - 58 && !D.avCor) { D.avCor = 1; toast('Le cor de guerre sonnera dans une minute', 2.6); } if (t > SUBITE - 60 && t < SUBITE - 58 && !D.avSub) { D.avSub = 1; toast('Mort subite dans une minute !', 2.6); } }
  if (D.mode !== 'campagne') {
    const t = D.tt || 0, f = x => Math.floor(x / 60) + ':' + String(Math.floor(x % 60)).padStart(2, '0');
    tps = t < COR ? ' · ⏱ ' + f(t) : t < SUBITE ? ' · 📯 ' + f(t) : ' · ⚔️ mort subite';
    const cor = t >= COR; if (rjour.classList.contains('cor') !== cor) rjour.classList.toggle('cor', cor);
  }
  if (phaseDuJour(D.tt || 0).nuit && !D.nuitVue) { D.nuitVue = true; setTimeout(() => carte('nuit'), 500); }
  const p = phaseDuJour(D.tt || 0), camp = D.mode === 'campagne';
  const s = Math.ceil(resteReel(D.tt || 0, camp)), txt = (p.nuit ? '🌙 aube dans ' : '☀️ nuit dans ') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + tps;
  if (rjour.textContent !== txt) rjour.textContent = txt;
  // en campagne, le joueur prêt peut lancer la nuit tout de suite (comme dans Thronefall) : le bouton est en bas, sous le pouce
  let bn = document.getElementById('rnuit');
  if (!bn) { bn = document.createElement('button'); bn.id = 'rnuit'; bn.className = 'btn sec'; bn.onclick = lancerNuit; rbar.appendChild(bn); }
  const voir = camp && !p.nuit && p.x < 95 - 14 && !(D.camp && D.camp.feu === false);
  if ((bn.style.display !== 'none') !== voir) bn.style.display = voir ? '' : 'none';
  const P = D.camp && D.camp.prochaine, sur = D.nuitSur && performance.now() - D.nuitSur < 3000;
  const lib = sur ? 'Sûr ?' : '🌙' + (P ? '<i>⚔️' + P.n + '</i>' : '');
  if (bn.innerHTML !== lib) { bn.innerHTML = lib; bn.classList.toggle('sur', !!sur); bn.setAttribute('aria-label', P ? 'Lancer la nuit : ' + P.n + ' assaillants' : 'Lancer la nuit'); }
}
function lancerNuit(e) {
  if (e) e.stopPropagation();
  if (!(D.nuitSur && performance.now() - D.nuitSur < 3000)) { D.nuitSur = performance.now(); const P = D.camp && D.camp.prochaine; toast(P ? `Lancer la nuit ? ${P.n} ${P.j === -1 ? 'pillards' : 'assaillants'} viendront. Touche encore 🌙` : 'Lancer la nuit ? Elle sera calme. Touche encore 🌙', 2.6); return; }
  D.nuitSur = 0; envoyer({ t: 'nuit' }); toast('Le soleil se couche… Les villageois rentrent dormir.', 2.6);
}

// la file de formation : le portrait de chaque recrue, l'anneau doré qui se remplit, le nombre qui attend
const PORTRAITS = {};
export function portrait(type) {
  const p = moi(), teinte = p ? HEROS[p.heros].teinte : 'bleu', k = type + '-' + teinte;
  if (PORTRAITS[k]) return PORTRAITS[k];
  const n = type === 'vil' ? 'vil/01-repos' : type === 'catapulte' ? 'bat/catapulte' : SPR[type] ? SPR[type].a(teinte) : 'duel/troupe-' + type + '-' + teinte, im = IMG[n];
  if (!im || !im.width) { if (!im) charge(n); return 'a/ico-recrue.webp'; }
  const cw = type === 'vil' ? im.width / 4 : type === 'catapulte' ? im.width : im.width / 8, ch = type === 'vil' ? im.height / 8 : type === 'catapulte' ? im.height : im.height / (SHEETS[n] || 7);
  const t = document.createElement('canvas'); t.width = Math.ceil(cw); t.height = Math.ceil(ch); const x = t.getContext('2d'); x.drawImage(im, 0, 0, cw, ch, 0, 0, cw, ch);
  const d = x.getImageData(0, 0, t.width, t.height).data; let x0 = t.width, y0 = t.height, x1 = 0, y1 = 0;
  for (let yy = 0; yy < t.height; yy++) for (let xx = 0; xx < t.width; xx++) if (d[(yy * t.width + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
  if (x1 <= x0) return 'a/ico-recrue.webp';
  // le haut du corps (la tête et le buste), sauf pour la catapulte qu'on montre entière
  const hh = type === 'catapulte' ? y1 - y0 : Math.min(y1 - y0, (x1 - x0) * 1.15), cx = (x0 + x1) / 2, side = Math.max(hh, type === 'catapulte' ? x1 - x0 : 0) * 1.08;
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
  g.drawImage(t, cx - side / 2, y0 - side * .04, side, side, 0, 0, 96, 96);
  return PORTRAITS[k] = c.toDataURL();
}
function majFile() {
  const j = D.vous, L = [];
  for (const f of ((D.S.formU || [])[j] || [])) L.push({ type: f[0], t: f[1], T: (UNITES[f[0]] || {}).t || 10 });
  for (const t of (D.S.form && D.S.form[j]) || []) L.push({ type: 'vil', t, T: VIL_T });
  // regroupées par type, la première de chaque type montre son avancement
  const G2 = new Map();
  for (const f of L) { const g = G2.get(f.type); if (!g) G2.set(f.type, { n: 1, t: f.t, T: f.T }); else { g.n++; if (f.t < g.t) g.t = f.t; } }
  let h = '';
  for (const [type, g] of G2) { const pc = Math.round(Math.max(0, Math.min(1, 1 - g.t / g.T)) * 20) * 5; h += `<div class="fi" style="--p:${pc}%"><img src="${portrait(type)}" alt=""><s>${Math.ceil(g.t)} s</s>${g.n > 1 ? `<b>×${g.n}</b>` : ''}</div>`; }
  if (rfile.innerHTML !== h) rfile.innerHTML = h;
}

// ---------------------------------------------------------------- panneaux
function fermerPanel() { panel.classList.add('hidden'); D.ui = null; D.sel = null; }
// Le panneau se redessine plusieurs fois par seconde (compte à rebours, ressources) : on met à jour
// les textes et l'état des boutons sur place, sans remplacer les boutons, sinon un toucher tombe
// pendant le remplacement et le bouton « ne marche pas ».
function memeForme(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || a.childNodes.length !== b.childNodes.length) return false;
  for (let i = 0; i < a.childNodes.length; i++) if (!memeForme(a.childNodes[i], b.childNodes[i])) return false;
  return true;
}
function recopie(a, b) {
  if (a.nodeType === 3) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  if (a.nodeType === 1) {
    for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
    for (const at of [...b.attributes]) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    if ('disabled' in a) a.disabled = b.disabled;
  }
  for (let i = 0; i < a.childNodes.length; i++) recopie(a.childNodes[i], b.childNodes[i]);
}
function ouvrirPanel(html, ui) {
  html = '<button class="rx" aria-label="Fermer">✕</button>' + html;
  const t = document.createElement('div'); t.innerHTML = html;
  // les longues explications se replient sur deux lignes : un toucher les déplie (l'essentiel d'abord, le détail sur demande)
  for (const p of t.querySelectorAll('p')) if (p.textContent.length > 120 && !p.classList.contains('il-manque')) { p.classList.add('pli'); if (D.plis && D.plis.has(p.textContent.slice(0, 50))) p.classList.add('ouvert'); }
  if (D.ui === ui && !panel.classList.contains('hidden') && memeForme(panel, t)) for (let i = 0; i < panel.childNodes.length; i++) recopie(panel.childNodes[i], t.childNodes[i]);
  else panel.innerHTML = html;
  panel.classList.remove('hidden'); D.ui = ui;
  const x = panel.querySelector('.rx'); if (x) x.onclick = e => { e.stopPropagation(); fermerPanel(); };
  for (const p of panel.querySelectorAll('p.pli')) p.onclick = e => { e.stopPropagation(); const k = p.textContent.slice(0, 50); D.plis = D.plis || new Set(); if (p.classList.toggle('ouvert')) D.plis.add(k); else D.plis.delete(k); };
}
export function fermerPanneau() { if (D && D.ui) fermerPanel(); }
const ouvrirPanelF = Object.assign((h, u) => ouvrirPanel(h, u), { fermer: () => fermerPanel() });
// des icônes qui volent d'un point de la carte jusqu'à la réserve en haut de l'écran
export function voler(k, x, y, n) {
  const i = ['bois', 'pierre', 'or'].indexOf(k), cible = rhud.children[i]; if (!cible || !n) return;
  const z = ZOOM * .92 * (D.zk || 1), sx = (x - cam.x) * z + VW / 2, sy = (y - cam.y) * z + VH / 2, r = cible.getBoundingClientRect();
  for (let q = 0; q < n; q++) setTimeout(() => {
    const im = document.createElement('img'); im.src = ICO[k]; im.className = 'vole'; document.body.appendChild(im);
    const dx = (Math.random() - .5) * 60, a = im.animate([{ transform: `translate(${sx - 14}px,${sy - 14}px) scale(.6)`, opacity: 0 }, { transform: `translate(${sx - 14 + dx}px,${sy - 60}px) scale(1.1)`, opacity: 1, offset: .25 }, { transform: `translate(${r.left + 6}px,${r.top + r.height / 2 - 14}px) scale(.8)`, opacity: 1 }], { duration: 750 + q * 20, easing: 'cubic-bezier(.4,.1,.6,1)' });
    a.onfinish = () => { im.remove(); cible.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 180 }); if (typeof snd === 'function' && q === n - 1) snd('piece', .35); };
  }, q * 70);
}
// le bandeau qui reste affiché tant qu'une recrue attend sa destination
function choixIds(c) { const L = c.tous.filter(o => c.types.has(o.type)); c.max = L.length; c.n = Math.max(1, Math.min(c.n, L.length)); c.ids = L.slice(0, c.n).map(o => o.id); }
const NOMS_P = { lancier: 'Lanciers', archer: 'Archers', cavalier: 'Cavaliers', catapulte: 'Catapultes' };
// les escouades : des groupes gardés sous un numéro, rappelés d'une touche (à droite, au-dessus des boutons)
function majEscouades() {
  let el = document.getElementById('resc');
  if (!el) { el = document.createElement('div'); el.id = 'resc'; document.body.appendChild(el); }
  const E = D.escouades || {}, U = D.uni || new Map();
  let h = '';
  for (const k of [1, 2, 3]) { const L = (E[k] || []).filter(id => { const u = U.get(id); return u && u.j === D.vous && u.etat !== 3; }); if (L.length) h += `<button data-k="${k}" class="${D.choix && D.choix.esc == k ? 'on' : ''}"><b>${k}</b><span>${L.length}</span></button>`; }
  if (el.innerHTML !== h) { el.innerHTML = h; el.querySelectorAll('[data-k]').forEach(b => b.onclick = e => { e.stopPropagation(); choisirEscouade(+b.dataset.k); }); }
  el.style.display = D.actif && h && !D.trace && !D.place ? '' : 'none';
}
function choisirEscouade(k) {
  const U = D.uni || new Map(), L = ((D.escouades || {})[k] || []).map(id => U.get(id)).filter(u => u && u.j === D.vous && u.etat !== 3);
  if (!L.length) return;
  const x = L.reduce((a, u) => a + u.x, 0) / L.length, y = L.reduce((a, u) => a + u.y, 0) / L.length;
  const tous = L.map(u => ({ id: u.id, type: u.type, d: Math.hypot(u.x - x, u.y - y) })).sort((a, b) => a.d - b.d);
  fermerPanel(); D.drapeauMode = false;
  D.choix = { id: tous[0].id, x, y, vil: false, tous, types: new Set(tous.map(o => o.type)), n: tous.length, esc: k }; choixIds(D.choix);
  bandeauChoix(); majEscouades(); vibre(10);
}
function bandeauChoix() {
  // en campagne, le temps ralentit pendant qu'on choisit où envoyer ses soldats (comme dans Bad North)
  const lent = D.mode === 'campagne' && !!D.choix && !D.choix.vil;
  if (lent !== !!D.ralentiOn) { D.ralentiOn = lent; envoyer({ t: 'ralenti', on: lent }); }
  if (D.escouades) majEscouades();
  let el = document.getElementById('rchoix');
  if (!D.choix) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'rchoix'; document.body.appendChild(el); }
  const c = D.choix;
  if (c.vil) el.innerHTML = '<b>Où l\'envoyer ?</b> Touche un 🌲 arbre, un 🪨 rocher, un ⛏️ filon ou un 🔨 chantier. Touche ton donjon pour le laisser choisir seul.';
  else {
    const parType = {}; for (const o of c.tous) parType[o.type] = (parType[o.type] || 0) + 1;
    const ty = Object.keys(parType);
    el.innerHTML = `<b>${c.ids.length > 1 ? c.ids.length + ' soldats' : '1 soldat'} : où ?</b>${D.mode === 'campagne' ? ' <span title="Le temps ralentit pendant que tu choisis">⏳</span>' : ''} Touche un lieu à garder, une de tes tours, ou ton héros pour qu'ils te suivent.`
      + (ty.length > 1 ? `<div class="chips">${ty.map(t => `<button data-ty="${t}" class="${c.types.has(t) ? 'on' : ''}"><img src="${portrait(t)}" alt="" style="width:22px;height:22px;border-radius:50%;vertical-align:middle"> ${NOMS_P[t] || UNITES[t].nom.split(' ')[0]} ${parType[t]}</button>`).join('')}</div>` : '')
      + `<div class="l2">${c.max > 1 ? `<span class="nb"><button data-d="-1" aria-label="Moins">−</button><b>${c.n}/${c.max}</b><button data-d="1" aria-label="Plus">+</button></span>` : ''}<span class="esc">Escouade ${[1, 2, 3].map(k => `<button data-e="${k}" class="${c.esc == k ? 'on' : ''}">${k}</button>`).join('')}</span></div>`;
    el.querySelectorAll('[data-ty]').forEach(x => x.onclick = e => { e.stopPropagation(); const t = x.dataset.ty; if (c.types.has(t)) { if (c.types.size > 1) c.types.delete(t); } else c.types.add(t); c.n = 999; choixIds(c); bandeauChoix(); });
    el.querySelectorAll('[data-d]').forEach(x => x.onclick = e => { e.stopPropagation(); c.n += +x.dataset.d; choixIds(c); bandeauChoix(); });
    el.querySelectorAll('[data-e]').forEach(x => x.onclick = e => { e.stopPropagation(); (D.escouades || (D.escouades = {}))[x.dataset.e] = [...c.ids]; c.esc = +x.dataset.e; bandeauChoix(); toast('Escouade ' + x.dataset.e + ' : ' + c.ids.length + ' soldat' + (c.ids.length > 1 ? 's' : ''), 1.8); vibre(15); majEscouades(); });
  }
  const b = document.createElement('button'); b.textContent = 'Annuler'; b.onclick = e => { e.stopPropagation(); D.choix = null; bandeauChoix(); }; el.appendChild(b);
}
function rafraichirPanel() { if (D.ui === 'vil') menuVillageois(); else if (D.ui === 'bat' && D.sel) menuBatiment(D.sel); else if (D.ui === 'cons') menuConstruire(); }

function menuConstruire() {
  finPlacement();
  const r = mesRes(), dj = donjonDe(D.S, D.vous);
  let h = '<h3>Construire</h3><p>Choisis un bâtiment, puis touche la carte pour le placer.</p>';
  for (const t of CONSTRUCTIBLES) {
    if (D.permis && !D.permis.includes(t)) continue;
    const B = BAT[t], c = coutPour(t, 0, monHeros()), ferme = B.min && (!dj || dj.niv < B.min);
    h += `<button class="bl${ferme ? ' ferme' : ''}" data-t="${t}"><img src="a/${B.img[0]}.webp" alt=""><span><b>${B.nom}${ferme ? ' 🔒' : ''}</b><small>${ferme ? 'Donjon niveau ' + B.min + ' requis. ' : ''}${B.texte} · ${B.forme.length} hexagone${B.forme.length > 1 ? 's' : ''}</small><br>${coutHtml(c, r)}</span></button>`;
  }
  if (!D.permis || D.permis.includes('mur')) h = h.replace('<p>Choisis', `<button class="bl" data-t="mur"><img src="a/duel/pieu.webp" alt="" style="object-fit:contain"><span><b>Palissade</b><small>Glisse le doigt de coin en coin. Une porte est posée automatiquement tous les quelques côtés.</small><br>${coutHtml(MUR.cout, r)} par côté · porte ${coutHtml(MUR.porte, r)}</span></button><p>Choisis`);
  h += `<p style="opacity:.7">Ton donjon est niveau ${dj ? dj.niv : 1} : il fixe le niveau maximum des autres bâtiments.</p>`;
  ouvrirPanel(h, 'cons');
  panel.querySelectorAll('.bl').forEach(b => { b.onclick = () => { if (b.classList.contains('ferme')) { toast('Améliore d\'abord ton donjon au niveau ' + BAT[b.dataset.t].min, 2.4); return; } if (b.dataset.t === 'mur') debutTrace(); else debutPlacement(b.dataset.t); }; });
}

function menuVillageois() {
  const j = D.vous, R = D.S.rep[j], pop = population({ vil: [...D.vil.values()] }, j), cap = capacite(D.S, j);
  const occupes = R.bois + R.pierre + R.or, file = D.S.form[j] || [];
  const ch = D.S.bat.filter(b => b.j === j && b.ch != null).length;
  let h = `<h3>Villageois · ${pop}/${cap}</h3><p>Choisis combien vont à chaque ressource. Chacun va à la plus proche et rapporte au dépôt le plus proche.${ch ? ` ${ch} chantier${ch > 1 ? 's' : ''} en cours : un villageois par chantier quitte sa tâche.` : ''}</p>`;
  for (const k of ['bois', 'pierre', 'or']) {
    h += `<div class="ligne"><span><img src="${ICO[k]}" alt="" style="width:22px;vertical-align:middle"> ${k === 'or' ? 'Or (filons éloignés, risqué)' : k[0].toUpperCase() + k.slice(1)}</span><span class="pm"><button data-k="${k}" data-d="-1">−</button><b>${R[k]}</b><button data-k="${k}" data-d="1">+</button></span></div>`;
  }
  { const libres = Math.max(0, pop - occupes); h += `<p>${libres ? `${libres} villageois sans consigne travaille${libres > 1 ? 'nt' : ''} tout seul${libres > 1 ? 's' : ''}, là où il manque le plus de bois ou de pierre.` : 'Chaque villageois suit ta consigne.'} Pour en envoyer un à un endroit précis : touche-le, puis touche l'arbre, le rocher, le filon ou le chantier.</p>`; }
  const plein = pop + file.length >= cap;
  h += `<div class="act"><button class="btn" id="rform" ${plein || !peutPayer(mesRes(), VIL_COUT) || file.length >= 3 ? 'disabled' : ''}>Former un villageois ${coutHtml(VIL_COUT, mesRes())}</button></div>`;
  if (file.length) h += `<p>En formation : ${file.length} (prochain dans ${Math.ceil(file[0])} s)</p>`;
  if (plein) h += '<p>Plus de place : construis ou améliore une maison.</p>';
  ouvrirPanel(h, 'vil');
  panel.querySelectorAll('.pm button').forEach(b => b.onclick = () => {
    const n = { ...D.S.rep[j] }; const k = b.dataset.k, d = +b.dataset.d;
    if (d > 0 && n.bois + n.pierre + n.or >= pop) { const autre = ['bois', 'pierre', 'or'].filter(x => x !== k).sort((a, c) => n[c] - n[a])[0]; if (n[autre] > 0) n[autre]--; else return; }
    n[k] = Math.max(0, n[k] + d); D.S.rep[j] = n; envoyer({ t: 'rep', ...n }); menuVillageois();
  });
  const f = document.getElementById('rform'); if (f) f.onclick = () => envoyer({ t: 'form' });
}

function menuBatiment(id) {
  const b = D.S.bat.find(x => x.id === id); if (!b) return fermerPanel();
  D.sel = id;
  const B = BAT[b.type], r = mesRes(), dj = donjonDe(D.S, D.vous), mien = b.j === D.vous;
  const max = B.niveaux.length;
  if (mien && b.type === 'donjon' && D.camp && D.camp.ruine) {
    let h = `<h3>La ruine du donjon</h3><p>Des murs noircis, un toit effondré. Relevée, elle redeviendra ton donjon : tes gens y logeront et y déposeront leur récolte.</p>`;
    if (b.ch != null) h += `<p>Reste à côté : le prince la rebâtit lui-même. ${Math.ceil(b.ch)} s</p><div class="barre"><i style="width:${Math.round((1 - b.ch / (b.chT || 20)) * 100)}%"></i></div>`;
    else h += `<div class="act"><button class="btn" id="rrel" ${r.bois >= 40 ? '' : 'disabled'}>Relever la ruine ${coutHtml({ bois: 40 }, r)}</button></div>${manque({ bois: 40 }, r)}<p>Ensuite, reste à côté : le prince la rebâtit lui-même.</p>`;
    ouvrirPanel(h, 'bat'); const x = document.getElementById('rrel'); if (x) x.onclick = () => { envoyer({ t: 'amel', id: b.id }); toast('Reste près de la ruine : tu la rebâtis', 2.6); };
    return;
  }
  if (B.decor) { ouvrirPanel(`<h3>${b.type === 'forge' && b.niv < 2 ? 'Forge en ruine' : B.nom}</h3><p>${b.niv >= 2 && B.texte2 ? B.texte2 : B.texte}</p>`, 'bat'); return; }
  let h = `<h3>${nomBat(b)}${b.niv ? ' · niveau ' + b.niv : ''}</h3><p>${B.texte}</p>`;
  if (!mien && D.mode === 'campagne') { h += `<p>${b.type === 'cage' ? 'Mène ton armée jusqu\'ici : touche 🚩 puis la cage.' : 'Touche 🚩 puis ce bâtiment : ton armée l\'attaque.'}</p>`; ouvrirPanel(h, 'bat'); return; }
  if (!mien) { h += `<p>Appartient à ${D.joueurs[b.j] ? D.joueurs[b.j].nom : 'l\'adversaire'}.</p>`; ouvrirPanel(h, 'bat'); return; }
  const n = B.niveaux[Math.max(0, b.niv - 1)];
  const eff = [];
  if (b.type === 'maison' && b.niv) eff.push(`impôt ${Math.round(n.impot * (monHeros() === 'duchesse' ? 1.2 : 1))} or à l'aube`, `loge ${n.loge}`);
  if (b.type === 'moulin' && b.niv) eff.push(`${Math.round(n.or * (imgBat(b, D.carte) === 'bat/moulin-eau' ? 1.5 : 1))} or à l'aube${imgBat(b, D.carte) === 'bat/moulin-eau' ? ' (moulin à eau)' : ''}`);
  if (b.type === 'scierie' && b.niv) eff.push(`+${Math.round(n.bonus * 100)} % sur le bois déposé`);
  if (n.charge && b.niv) eff.push(`chaque villageois porte ${n.charge}`);
  if (b.type === 'donjon') eff.push(`loge ${n.loge}`, `impôt total ${impotDe(D.S, D.vous, monHeros(), D.carte)} or à l'aube`, `ses archers tirent sur les ennemis proches`);
  if (b.type === 'tour' && b.niv) eff.push(`vue ${vueBat(b)}`, b.niv >= 2 ? `archers ${b.arch || 1}/2` : 'pas encore d\'archer');
  if (eff.length) h += `<p>${eff.join(' · ')}</p>`;
  if (b.ch != null) {
    const p = b.chT ? 1 - b.ch / b.chT : 0;
    h += `<p>${b.niv ? 'Amélioration' : 'Construction'} en cours : ${Math.ceil(b.ch)} s (un villageois y travaille)</p><div class="barre"><i style="width:${Math.round(p * 100)}%"></i></div>`;
  } else if (b.niv < max) {
    const c = coutPour(b.type, b.niv, monHeros()), N = B.niveaux[b.niv];
    const plaf = b.type === 'donjon' && D.plafond && b.niv >= D.plafond;
    const bloque = plaf || (b.type !== 'donjon' && b.niv >= dj.niv);
    const plus = b.type === 'maison' ? `impôt ${N.impot}, loge ${N.loge}` : b.type === 'donjon' ? `bâtiments jusqu'au niveau ${b.niv + 1}, loge ${N.loge}, villageois portent ${N.charge}` : N.charge ? `porte ${N.charge}` : b.type === 'tour' ? BAT.tour.noms[b.niv] + (N.archers ? ', livrée avec un archer' : '') : '';
    h += `<p>Niveau ${b.niv + 1} : ${plus} · ${N.t} s de chantier</p>`;
    if (plaf) h += `<p class="il-manque">🔒 Le niveau ${b.niv + 1} du donjon se débloque ${D.plafondCh ? 'au chapitre « ' + D.plafondCh + ' »' : 'plus tard dans l\'histoire'}. Suis les objectifs en haut à gauche.</p>`;
    else h += `<div class="act"><button class="btn" id="ramel" ${bloque || !peutPayer(r, c) ? 'disabled' : ''}>Améliorer ${coutHtml(c, r)}</button></div>` + (bloque ? '' : manque(c, r));
    if (bloque && !plaf) h += '<p>Améliore d\'abord ton donjon pour aller plus haut.</p>';
  } else h += '<p>Niveau maximum.</p>';
  if (b.type === 'donjon') h += `<div class="act"><button class="btn sec" id="rbvil">👥 Villageois</button></div>`;
  if ((b.type === 'caserne' || b.type === 'siege') && b.niv >= 1) {
    const siege = b.type === 'siege', max = siege ? MAX_SIEGE : armeeMax(D.S, D.vous), nb = [...(D.uni || new Map()).values()].filter(u => u.j === D.vous && !UNITES[u.type].heros && !!UNITES[u.type].siege === siege).length;
    const file = ((D.S.formU || [])[D.vous] || []);
    h += `<p>${siege ? `Engins de siège : ${nb}/${max} (ils ne comptent pas dans l'armée)` : `Armée : ${nb} soldat${nb > 1 ? 's' : ''} (maximum ${max}, plus avec le donjon)`}.</p>${file.length ? `<div class="garn"><span>En formation :</span>${file.map(f => `<img src="${portrait(f[0])}" alt="${UNITES[f[0]].nom}">`).join('')}</div>` : ''}<div class="act">`;
    for (const t of b.type === 'siege' ? ['catapulte'] : RECRUES) { const U = UNITES[t], c = coutU(t), ok = !U.niv || b.niv >= U.niv; h += `<button class="btn" data-u="${t}" ${ok && peutPayer(r, c) && nb < max ? '' : 'disabled'}>${ok ? '' : '🔒 '}${U.nom} ${coutHtml(c, r)}</button>`; }
    h += '</div>';
    if (b.type === 'caserne') h += (b.niv < 3 ? `<p>${b.niv < 2 ? 'Archers : caserne niveau 2. ' : ''}Cavaliers : caserne niveau 3.</p>` : '') + '<p>Les lanciers arrêtent les cavaliers, les cavaliers fondent sur les archers, les archers usent les lanciers. Ton armée suit ton héros ; avec le drapeau, elle marche seule.</p>';
    else h += '<p>' + UNITES.catapulte.texte + '</p>';
  }
  if (b.type === 'tour' && b.j === D.vous && b.niv >= 1 && b.ch == null) {
    const gar = [...(D.uni || new Map()).values()].filter(u => u.j === D.vous && u.etat === 3 && Math.hypot(u.x - centreBat(b).x, u.y - centreBat(b).y) < 8), pl = placesTour(b);
    h += `<p><b>Garnison : ${gar.length}/${pl}</b> · à l'abri, ils tirent du haut de la tour${b.niv >= 2 ? ' (en plus de son archer)' : ''}. Les archers y sont les plus utiles.</p><div class="garn">${gar.map(u => `<img src="${portrait(u.type)}" alt="">`).join('')}${'<i></i>'.repeat(Math.max(0, pl - gar.length))}</div>`;
    h += gar.length ? `<div class="act"><button class="btn sec" id="rsort">⬇️ Faire descendre la garnison</button></div>` : '<p style="opacity:.75">Pour y poster des soldats : touche-les, puis touche cette tour.</p>';
  }
  if (b.type === 'tour' && b.niv >= 2 && (b.arch || 1) < 2) h += `<div class="act"><button class="btn sec" id="rrenf" ${peutPayer(r, RENFORT) ? '' : 'disabled'}>🏹 Poster un 2e archer en renfort ${coutHtml(RENFORT, r)}</button></div>`;
  const vv = valeurVente(b, monHeros());
  const sur = D.venteSur === b.id && performance.now() - D.venteT < 3000, libV = b.ch != null && !b.niv ? 'Annuler le chantier' : 'Vendre';
  if (vv) h += `<div class="act vente"><button class="btn vend${sur ? ' sur' : ''}" id="rvend">${sur ? 'Sûr ? Touche encore' : libV} <span class="cout">${Object.entries(vv).filter(([, n]) => n > 0).map(([k, n]) => `<span><img src="${ICO[k]}" alt="">+${n}</span>`).join('') || '<span>+0</span>'}</span></button></div><p class="pvente">${b.ch != null && !b.niv ? 'Tout ce que tu as payé te revient.' : 'Rapporte la moitié de ce qu\'il a coûté' + (b.pv < (b.max || B.pv[Math.max(0, b.niv - 1)]) * .98 ? ', moins s\'il est abîmé' : '') + ', et libère la place.'}</p>`;
  ouvrirPanel(h, 'bat');
  const a = document.getElementById('ramel'); if (a) a.onclick = () => envoyer({ t: 'amel', id: b.id });
  const v = document.getElementById('rbvil'); if (v) v.onclick = () => menuVillageois();
  const rf = document.getElementById('rrenf'); if (rf) rf.onclick = () => envoyer({ t: 'renfort', id: b.id });
  const so = document.getElementById('rsort'); if (so) so.onclick = () => { envoyer({ t: 'sortie', id: b.id }); toast('La garnison descend et rejoint ton héros', 2); };
  // vendre en deux touches, pour ne jamais vendre par mégarde
  const vd = document.getElementById('rvend');
  if (vd) vd.onclick = () => {
    if (!(D.venteSur === b.id && performance.now() - D.venteT < 3000)) { D.venteSur = b.id; D.venteT = performance.now(); menuBatiment(b.id); setTimeout(() => { if (D.venteSur === b.id && D.ui === 'bat' && D.sel === b.id) menuBatiment(b.id); }, 3050); return; }
    D.venteSur = null; envoyer({ t: 'vente', id: b.id }); fermerPanneau();
  };

  panel.querySelectorAll('[data-u]').forEach(x => x.onclick = () => envoyer({ t: 'recrue', type: x.dataset.u }));
}

// ---------------------------------------------------------------- placement sur les hexagones
function debutPlacement(type) {
  fermerPanel();
  D.place = { type, rot: 0, q: null, r: null, o: null };
  majPlacement();
  rplace.classList.remove('hidden'); rbar.classList.add('hidden');
}
// l'orientation du bâtiment en cours de pose : vers le donjon, tant que le joueur ne l'a pas changée
const oriPlace = P => P.o != null ? P.o : orientVers(D.S, D.vous, { type: P.type, q: P.q, r: P.r, rot: P.rot });
function finPlacement() { if (!D) return; D.place = null; rplace.classList.add('hidden'); if (D.actif) rbar.classList.remove('hidden'); }
function majPlacement() {
  const P = D.place; if (!P) return;
  const B = BAT[P.type], c = coutPour(P.type, 0, monHeros()), r = mesRes();
  const ok = P.q != null && placementOk(D.S, D.carte, D.vous, P.type, P.q, P.r, P.rot).every(Boolean);
  rplace.innerHTML = `<div class="aide">${P.q == null ? 'Touche la carte là où tu veux poser : ' + B.nom.toLowerCase() : ok ? 'Emplacement libre ✓' : 'Emplacement gêné (en rouge) ou hors de ton territoire'}</div>` +
    (B.forme.length > 1 ? '<button class="btn sec" id="prot">↻ Tourner</button>' : '') +
    (orientable(P.type) && P.q != null ? '<button class="btn sec" id="pori">⇆ Façade</button>' : '') +
    `<button class="btn" id="pok" ${ok && peutPayer(r, c) ? '' : 'disabled'}>Poser ${coutHtml(c, r)}</button><button class="btn sec" id="pno">Annuler</button>`;
  const t = document.getElementById('prot'); if (t) t.onclick = () => { P.rot = (P.rot + 1) % 6; majPlacement(); };
  const fo = document.getElementById('pori'); if (fo) fo.onclick = () => { P.o = (oriPlace(P) + 1) % 4; majPlacement(); };
  document.getElementById('pok').onclick = () => { envoyer({ t: 'cons', type: P.type, q: P.q, r: P.r, rot: P.rot, ...(orientable(P.type) ? { o: oriPlace(P) } : {}) }); finPlacement(); };
  document.getElementById('pno').onclick = finPlacement;
}

// ---------------------------------------------------------------- tracé des palissades
const cv0 = () => document.getElementById('c');
function debutTrace() {
  fermerPanel(); finPlacement();
  D.trace = { pts: [], doigt: false };
  rbar.classList.add('hidden'); rplace.classList.remove('hidden'); majTrace();
}
function finTrace() { if (!D || !D.trace) return; D.trace = null; rplace.classList.add('hidden'); if (D.actif) rbar.classList.remove('hidden'); }
// le tracé : on pose un point au premier toucher (accroché au bout d'un mur existant s'il est proche),
// puis un nouveau point chaque fois que le doigt s'éloigne d'un pan ; revenir en arrière efface le dernier pan
function accroche(w) {
  let best = null, bd = 45;
  for (const m of D.S.murs || []) for (const p of [m.a, m.b]) { if (m.j !== D.vous) continue; const d = Math.hypot(p.x - w.x, (p.y - w.y) / .62); if (d < bd) { bd = d; best = p; } }
  return best ? { x: best.x, y: best.y } : { x: Math.round(w.x), y: Math.round(w.y) };
}
function traceVers(w, debut) {
  const T = D.trace;
  if (debut) { if (!T.pts.length) T.pts = [accroche(w)]; majTrace(); return; }
  if (!T.pts.length) return;
  if (T.pts.length >= 2) { const av = T.pts[T.pts.length - 2]; if (Math.hypot(w.x - av.x, w.y - av.y) < SEG * .45) { T.pts.pop(); majTrace(); return; } }
  const last = T.pts[T.pts.length - 1], dx = w.x - last.x, dy = w.y - last.y, l = Math.hypot(dx, dy);
  if (l < SEG || T.pts.length - 1 >= MUR.max) return;
  let p = { x: Math.round(last.x + dx / l * SEG), y: Math.round(last.y + dy / l * SEG) };
  // fermer une enceinte : le dernier point s'accroche au premier s'il est tout près
  const a0 = T.pts[0]; if (T.pts.length > 3 && Math.hypot(p.x - a0.x, p.y - a0.y) < SEG * .6) p = { ...a0 };
  T.pts.push(p); majTrace();
}
function pansTrace() { const T = D.trace, L = []; for (let i = 0; i + 1 < T.pts.length; i++) L.push([T.pts[i], T.pts[i + 1]]); return L; }
function majTrace() {
  const T = D.trace; if (!T) return;
  const L = pansTrace(), P = portesAuto(L.length), c = coutMurs(L, P, monHeros()), r = mesRes();
  const ok = L.length > 0 && L.every(([a, b]) => panLibre(D.S, D.carte, D.vous, a, b));
  const aide = !L.length ? 'Pose le doigt où commence ta palissade, puis glisse : elle suit ton doigt' : ok ? `${L.length} pan${L.length > 1 ? 's' : ''} · ${P.length} porte${P.length > 1 ? 's' : ''} automatique${P.length > 1 ? 's' : ''}` : 'Un morceau est gêné (en rouge) : reviens en arrière en glissant';
  const html = `<div class="aide">${aide}</div><button class="btn" id="tok" ${ok && peutPayer(r, c) ? '' : 'disabled'}>Bâtir ${coutHtml(c, r)}</button><button class="btn sec" id="tclr">Effacer</button><button class="btn sec" id="tno">Annuler</button>`;
  if (rplace.dataset.h !== html) {
    rplace.innerHTML = html; rplace.dataset.h = html;
    document.getElementById('tok').onclick = () => { envoyer({ t: 'mur', pts: T.pts.map(p => [p.x, p.y]) }); finTrace(); };
    document.getElementById('tclr').onclick = () => { T.pts = []; majTrace(); };
    document.getElementById('tno').onclick = finTrace;
  }
}
export function traceActif() { return !!(D && D.trace); }

function ecranVersMonde(sx, sy) { const z = ZOOM * .92 * (D.zk || 1); return { x: cam.x + (sx - VW / 2) / z, y: cam.y + (sy - VH / 2) / z }; }

function toucher(sx, sy) {
  const w = ecranVersMonde(sx, sy);
  if (D.trace) return;
  if (D.choix) {
    const c = D.choix; D.choix = null; bandeauChoix();
    if (Math.hypot(w.x - c.x, w.y - c.y) > 50) { envoyer({ t: 'ordre', ids: c.ids, x: Math.round(w.x), y: Math.round(w.y) }); D.ordreFx = { x: w.x, y: w.y, t: 0 }; if (typeof snd === 'function') snd('touche', .4); toast(c.vil ? 'En route !' : 'À vos ordres !', 1.4); }
    return;
  }
  if (D.drapeauMode) { D.drapeauMode = false; envoyer({ t: 'drapeau', x: Math.round(w.x), y: Math.round(w.y) }); toast('Drapeau planté : ton armée y marche', 2); if (typeof snd === 'function') snd('c-cor', .5); return; }
  if (D.place) { const h = mondeVersHex(w.x, w.y); D.place.q = h.q; D.place.r = h.r; majPlacement(); return; }
  if (D.ui) { fermerPanel(); return; }
  // une de mes recrues sous le doigt ? (villageois ou soldat, au plus près)
  // une zone de toucher plus large que le dessin : environ 34 px d'écran autour du corps, quel que soit le zoom
  const zz = ZOOM * .92 * (D.zk || 1);
  let rec = null, bd = Math.max(60, 34 / zz);
  for (const v of D.vil.values()) if (v.j === D.vous && v.etat !== 3) { const d = Math.hypot(v.x - w.x, (v.y - 45 - w.y) * .8); if (d < bd) { bd = d; rec = { id: v.id, x: v.x, y: v.y, vil: true }; } }
  for (const u of (D.uni || new Map()).values()) if (u.j === D.vous && u.etat !== 3) { const d = Math.hypot(u.x - w.x, (u.y - 45 - w.y) * .8); if (d < bd) { bd = d; rec = { id: u.id, x: u.x, y: u.y, vil: false }; } }
  if (rec) {
    // les soldats voisins viennent avec (même groupe)
    rec.ids = [rec.id];
    if (!rec.vil) {
      // le groupe : les soldats rangés autour de celui qu'on a touché, du plus proche au plus loin
      const t0 = D.uni.get(rec.id), siege = !!UNITES[t0.type].siege, L = [];
      for (const u of D.uni.values()) if (u.j === D.vous && u.etat !== 3 && !!UNITES[u.type].siege === siege && Math.hypot(u.x - rec.x, (u.y - rec.y) * 1.2) < 330) L.push({ id: u.id, type: u.type, d: Math.hypot(u.x - rec.x, u.y - rec.y) });
      L.sort((a, b) => a.d - b.d);
      rec.tous = L; rec.types = new Set(L.map(o => o.type)); rec.n = L.length; choixIds(rec);
    }
    D.choix = rec; fermerPanel(); bandeauChoix();
    if (typeof snd === 'function') snd('touche', .4); carte('ordre');
    return;
  }
  // un bâtiment sous le doigt ?
  const h = mondeVersHex(w.x, w.y + 40);
  for (const b of D.S.bat) {
    if (cases(b.type, b.q, b.r, b.rot).some(([q, r]) => q === h.q && r === h.r)) {
      if (b.j !== D.vous && !voitBat(b)) continue;
      menuBatiment(b.id); return;
    }
  }
  if (D.ui) fermerPanel();
}

// ---------------------------------------------------------------- dessin
function voitBat(b) {
  if (b.j === D.vous || !D.reglages.brouillard) return true;
  const c = centreBat(b), cx = Math.floor(c.x / 160), cy = Math.floor(c.y / 160);
  return !!(D.vu && D.vu[cy * D.fogCols + cx]);
}
export function sourcesVue() {
  const L = [];
  if (!D.S) return L;
  const nuit = nuitForce();
  for (const b of D.S.bat) if (b.j === D.vous && (b.niv > 0 || b.type === 'donjon')) { const c = centreBat(b); L.push([c.x, c.y, vueBat(b) * (1 - .35 * nuit)]); }
  return L;
}
export function nuitForce() {
  const x = (D.tt || 0) % CYCLE;
  if (x < JOUR - 12) return x < 8 ? 1 - x / 8 : 0;   // l'aube
  if (x < JOUR) return (x - (JOUR - 12)) / 12;      // le crépuscule
  return 1;
}

export function avancer(dt) {
  if (!D.S) return;
  D.tt += dt;
  for (const v of D.vil.values()) {
    const age = Math.min(.25, (performance.now() - (v.t0 || 0)) / 1000), mv = v.etat === 1;
    const tx = v.sx + (mv ? (v.vx || 0) * age : 0), ty = v.sy + (mv ? (v.vy || 0) * age : 0);
    if (Math.hypot(tx - v.x, ty - v.y) > 400) { v.x = tx; v.y = ty; }
    const k = Math.min(1, dt * 12); v.x += (tx - v.x) * k; v.y += (ty - v.y) * k; v.animT += dt;
  }
  if (D.uni) for (const u of D.uni.values()) {
    const age = Math.min(.25, (performance.now() - (u.t0 || 0)) / 1000), mv = u.etat === 1;
    const tx = u.sx + (mv ? (u.vx || 0) * age : 0), ty = u.sy + (mv ? (u.vy || 0) * age : 0);
    if (Math.hypot(tx - u.x, ty - u.y) > 400) { u.x = tx; u.y = ty; }
    const k = Math.min(1, dt * 12); u.x += (tx - u.x) * k; u.y += (ty - u.y) * k; u.animT += dt;
  }
  if (D.fleches) { D.fleches.forEach(f => f.t += dt / .35); D.fleches = D.fleches.filter(f => f.t < 1); }
  if (D.boulets) { D.boulets.forEach(f => { f.t += dt / .9; if (f.t >= 1 && !f.fin) { f.fin = 1; eclats(f.b[0], f.b[1] + 40, 'pierre'); secousse(4); } }); D.boulets = D.boulets.filter(f => f.t < 1.05); }
  if (D.morts) { D.morts.forEach(m => m.t += dt); D.morts = D.morts.filter(m => m.t < .8); }
  if (D.ruines) { D.ruines.forEach(m => m.t += dt); D.ruines = D.ruines.filter(m => m.t < 25); }
  if (D.uni) for (const u of D.uni.values()) if (u.touche > 0) u.touche -= dt;
  if (D.ordreFx) { D.ordreFx.t += dt; if (D.ordreFx.t > .8) D.ordreFx = null; }
  if (D.sec > 0) D.sec = Math.max(0, D.sec - dt * 30);
  if (D.pilleT > 0) D.pilleT -= dt;
  for (const o of D.arbres) if (o.shake > 0) o.shake -= dt;
  for (const o of D.rochers) if (o.shake > 0) o.shake -= dt;
  for (const o of D.filons) if (o.shake > 0) o.shake -= dt;
  majJour();
  if ((D.hudT = (D.hudT || 0) + dt) > .25) { D.hudT = 0; majHud(); majObjectif(); if (D.ui === 'bat' || D.ui === 'vil') rafraichirPanel(); }
}

const PORTE_ICO = [null, 'buche', 'pierre', 'piece'];
export function secousse(n) { D.sec = Math.max(D.sec || 0, n); }
function eclats(x, y, k) {
  for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28, v = 80 + Math.random() * 160; G.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - 60, t: 0, d: .5 + Math.random() * .3, r: 6 + Math.random() * 6, c: k === 'pierre' ? '#B9AFA5' : '#9A6A3A' }); }
}
function anneauChoix(x, y, r) { ctx.save(); ctx.strokeStyle = '#FFE2A8'; ctx.lineWidth = 4; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -G.t * 30; ctx.beginPath(); ctx.ellipse(x, y + 2, r, r * .4, 0, 0, 7); ctx.stroke(); ctx.restore(); }
function dessinerVil(v, col) {
  // endormi à la maison : seulement quelques « z » qui montent
  if (v.etat === 3) { const t = (G.t * .5 + v.id * .37) % 1; ctx.save(); ctx.globalAlpha = .75 * (1 - t); ctx.font = `bold ${16 + t * 10}px Trebuchet MS, sans-serif`; ctx.fillStyle = '#E8E0FF'; ctx.textAlign = 'center'; ctx.fillText('z', v.x + t * 18, v.y - 60 - t * 50); ctx.restore(); return; }
  shadow(v.x, v.y, 40);
  if (D.choix && D.choix.ids.includes(v.id)) anneauChoix(v.x, v.y, 30);
  ctx.save(); ctx.globalAlpha = .5; ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(v.x, v.y + 2, 22, 8, 0, 0, 7); ctx.stroke(); ctx.restore();
  const o = { skin: v.skin, dir: v.dir };
  if (v.etat === 2) { const side = [0, 1, 1, 1, 0, -1, -1, -1][v.dir || 0] || 1; drawVil(o, 'repos', 0, v.x, v.y, .73, Math.max(0, Math.sin(v.animT * 8.6)) * .2 * side - .04 * side); }
  else if (v.etat === 1) drawVil(o, 'marche', Math.floor(v.animT * 10), v.x, v.y, .73);
  else drawVil(o, 'repos', reposFrame(v.animT), v.x, v.y, .73);
  if (v.porte && PORTE_ICO[v.porte]) drawStatic(PORTE_ICO[v.porte], v.x + 4, v.y - 95, v.porte === 3 ? 26 : 34, { foot: .5 });
}

// l'image d'un bâtiment selon son orientation (vue de dos « -dos » quand elle existe, sinon la face retournée)
const DOS = new Set(['bat/maison-1', 'bat/maison-2', 'bat/maison-3', 'bat/atelier-1', 'bat/atelier-2', 'bat/atelier-3', 'bat/carriere-1', 'bat/carriere-2', 'bat/carriere-3', 'bat/caserne-1', 'bat/caserne-2', 'bat/caserne-3', 'bat/moulin-vent', 'bat/moulin-eau', 'bat/scierie', 'bat/atelier-siege']); // les bâtiments dont la vue de dos existe (a/bat/<nom>-dos.webp)
DOS.forEach(n => charge(n + '-dos'));
function imageOrientee(n, o) {
  if (o & 2) { const d = n + '-dos'; if (DOS.has(n)) { if (!IMG[d]) charge(d); if (IMG[d] && IMG[d].width) return { n: d, flip: !!(o & 1) }; } return { n, flip: !(o & 1) }; }
  return { n, flip: !!(o & 1) };
}

function dessinerBat(b, col) {
  const B = BAT[b.type], c = centreBat(b);
  const lvl = Math.max(0, b.niv - 1), w = B.w[lvl];
  if (B.petit) { // la lanterne : un poteau, sans socle
    shadow(c.x, c.y, 30); drawStatic(B.img[0], c.x, c.y + 10, b.niv ? w : w * .8, { a: b.niv ? 1 : .5 });
    if (b.niv && nuitForce() > .2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .35 * nuitForce(); const g = ctx.createRadialGradient(c.x + 18, c.y - 150, 0, c.x + 18, c.y - 150, 70); g.addColorStop(0, '#FFD27A'); g.addColorStop(1, 'rgba(255,180,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x + 18, c.y - 150, 70, 0, 7); ctx.fill(); ctx.restore(); }
    return;
  }
  ctx.save(); ctx.globalAlpha = B.decor ? 0 : .3; ctx.fillStyle = col;
  for (const [q, r] of cases(b.type, b.q, b.r, b.rot)) { const k = coinsHex(q, r); ctx.beginPath(); k.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // un de mes chantiers : la zone où mon héros peut le bâtir lui-même (comme dans Kingshot)
  if (b.ch != null && b.j === D.vous) { const me = D.h[D.vous], R = zoneChantier(b), dedans = me && Math.hypot(c.x - me.x, (c.y + 60 - me.y) * 1.2) <= R; ctx.save(); ctx.setLineDash([18, 12]); ctx.lineDashOffset = -G.t * 20; ctx.strokeStyle = dedans ? 'rgba(255,214,120,.9)' : 'rgba(255,226,168,.5)'; ctx.lineWidth = dedans ? 5 : 3; ctx.beginPath(); ctx.ellipse(c.x, c.y + 60, R, R / 1.2, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  if (b.type === 'donjon') return; // le donjon est dessiné avec le camp
  let cote = -1; // côté du fanion (suit le miroir)
  if (!B.socle && b.niv > 0) shadow(c.x, c.y, w * .7);
  // un chantier qui monte : fondations, échafaudage, puis presque fini
  if (b.niv === 0) { const p = b.chT ? 1 - b.ch / b.chT : 0, im = p < .12 ? 'bat/ch-terre' : p < .34 ? 'bat/ch-fondation' : p < .67 ? 'bat/ch-echafaudage' : 'bat/ch-avance'; const ww = B.forme.length > 1 ? 330 : B.forme.length > 2 ? 380 : 300; drawStatic(IMG[im] && IMG[im].width ? im : 'chantier', c.x, c.y + 100, ww, { foot: .985 }); }
  else if (B.socle) { const n0 = imgBat(b, D.carte); if (!IMG[n0]) charge(n0); const im = orientable(b.type) ? imageOrientee(n0, orientDe(D.S, b)) : { n: n0, flip: false }; cote = im.flip ? 1 : -1; drawStatic(im.n, c.x, c.y + 100, w, { foot: .985, flip: im.flip }); }
  else drawStatic(B.img[lvl], c.x, c.y + 30, w);
  if (b.ch != null && b.niv > 0) drawStatic('chantier', c.x + w * .28, c.y + 30, 110);
  // un bâtiment abîmé fume
  if (b.niv > 0 && b.pv < BAT[b.type].pv[lvl] * .5) { const t = G.t * 1.5 + b.id; for (let k = 0; k < 3; k++) { const f = (t + k / 3) % 1; ctx.fillStyle = `rgba(70,60,60,${.35 * (1 - f)})`; ctx.beginPath(); ctx.arc(c.x - 20 + Math.sin(t + k) * 12, c.y - w * .55 - f * 90, 14 + f * 22, 0, 7); ctx.fill(); } }
  if (b.niv > 0 && b.pv < BAT[b.type].pv[lvl]) bar(c.x, c.y - w * .8, 80, b.pv / BAT[b.type].pv[lvl], b.j === D.vous ? '#7BC86C' : '#E8573E');
  if (b.ch != null && b.chT) bar(c.x, c.y - (b.niv ? w * .75 : 170), 70, 1 - b.ch / b.chT, '#F0A25A');
  if (b.type === 'tour' && b.niv >= 1 && b.ch == null) {
    const p = D.joueurs[b.j], te = p ? HEROS[p.heros].teinte : 'bleu', top = c.y + 30 - w * (b.niv === 1 ? 1.02 : b.niv === 2 ? .93 : 1.0);
    const L = []; if (b.niv >= 2) for (let k = 0; k < (b.arch || 1); k++) L.push('archer');
    for (const u of (D.uni || new Map()).values()) if (u.etat === 3 && u.j === b.j && Math.hypot(u.x - c.x, u.y - c.y) < 8) L.push(u.type);
    const pas = L.length > 1 ? Math.min(24, (b.niv === 1 ? 46 : 60) / (L.length - 1)) : 0;
    L.forEach((t, k) => { const sh = 'duel/troupe-' + (SPR[t] && t !== 'cavalier' ? t : 'lancier') + '-' + te; if (IMG[sh] && IMG[sh].width) drawCell(sh, 0, 0, c.x + (k - (L.length - 1) / 2) * pas, top + (k % 2) * 3, .5 * .85); else charge(sh); });
  }
  if (b.niv > 0 && !B.decor) { const fx = c.x + cote * w * .35; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(fx, c.y - 40); ctx.lineTo(fx, c.y - 84); ctx.lineTo(fx - cote * 30, c.y - 74); ctx.lineTo(fx, c.y - 64); ctx.fill(); }
}

// ---------------------------------------------------------------- remparts
// Une toile par orientation et par état, dessinée une fois : des pieux debout plantés le long du côté,
// des traverses dans la pente, et pour les portes les battants de face ou en biais.
const toiles = new Map(), K = 2, SW = 21, SH = SW * 219 / 64;
function toile(dx, dy, kind) {
  const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 45)), cle = ang + ':' + Math.round(Math.hypot(dx, dy) / 8) + kind; if (toiles.has(cle)) return toiles.get(cle);
  const A = { x: -dx / 2, y: -dy / 2 }, B = { x: dx / 2, y: dy / 2 };
  const ox = Math.min(A.x, B.x) - 46, oy = Math.min(A.y, B.y) - 150, W = Math.abs(dx) + 92, H = Math.abs(dy) + 170;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(W * K); cv.height = Math.ceil(H * K);
  const g = cv.getContext('2d'); g.scale(K, K); g.translate(-ox, -oy);
  const at = t => ({ x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t });
  const img = n => IMG['duel/' + n] && IMG['duel/' + n].width ? IMG['duel/' + n] : null;
  const face = Math.abs(dy) < Math.abs(dx) * .3, pieu = img('pieu');
  const pieux = (t0, t1) => {
    if (!pieu) return;
    const lx = Math.abs(B.x - A.x) * (t1 - t0), ly = Math.abs(B.y - A.y) * (t1 - t0), n = Math.max(2, Math.round(Math.hypot(lx, ly * 1.6) / (SW * .82)));
    const L = []; for (let i = 0; i <= n; i++) L.push({ ...at(t0 + (t1 - t0) * i / n), i });
    L.sort((p, q) => p.y - q.y).forEach(p => { g.save(); g.translate(p.x, p.y + 3); if (p.i % 2) g.scale(-1, 1); g.drawImage(pieu, -SW / 2, -SH, SW, SH); g.restore(); });
    const a = at(t0), b = at(t1);
    for (const hh of [SH * .6, SH * .2]) {
      g.lineCap = 'round';
      g.strokeStyle = '#5A2E14'; g.lineWidth = 7; g.beginPath(); g.moveTo(a.x, a.y - hh + 1); g.lineTo(b.x, b.y - hh + 1); g.stroke();
      g.strokeStyle = '#9A5528'; g.lineWidth = 5; g.beginPath(); g.moveTo(a.x, a.y - hh); g.lineTo(b.x, b.y - hh); g.stroke();
      g.strokeStyle = 'rgba(214,140,80,.8)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(a.x, a.y - hh - 2); g.lineTo(b.x, b.y - hh - 2); g.stroke();
      for (let i = 0; i <= n; i++) { const p = at(t0 + (t1 - t0) * i / n); g.fillStyle = '#E8B33A'; g.beginPath(); g.arc(p.x, p.y - hh, 1.7, 0, 7); g.fill(); }
    }
  };
  const imb = n => { if (!IMG[n]) charge(n); return IMG[n] && IMG[n].width ? IMG[n] : null; };
  // un mur de pierre (le fort du baron) : des tranches du mur crénelé posées le long du pan
  if (kind.endsWith('P')) {
    const mp = imb('duel/mur-pierre'), hP = 78, k = hP / 195;
    if (kind === 'murP' && mp) {
      const m = 14, cw = mp.width / m, lx = Math.abs(B.x - A.x), n = Math.max(3, Math.ceil(Math.hypot(lx, Math.abs(B.y - A.y) * .5) / (cw * k * .8)));
      const L = []; for (let i = 0; i < n; i++) L.push({ i, ...at((i + .5) / n) });
      L.sort((p, q) => p.y - q.y).forEach(p => g.drawImage(mp, (p.i % m) * cw, 0, cw, mp.height, p.x - cw * k * .65, p.y - hP + 4, cw * k * 1.3, hP));
      const pil = imb('bat/r-pierre-pilier'); if (pil) for (const q of [A, B].sort((u, v) => u.y - v.y)) g.drawImage(pil, q.x - 16, q.y - 104, 32, 108);
    } else {
      const n = face ? 'bat/porte-pierre' : kind === 'fermeP' ? 'bat/r-pierre-face' : 'bat/r-pierre-diag', im = imb(n);
      if (im) { const w = Math.max(70, Math.abs(B.x - A.x) + 30), h = im.height * w / im.width, flip = !face && (B.y - A.y) * (B.x - A.x) > 0; g.save(); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2 + 6); if (flip) g.scale(-1, 1); g.drawImage(im, -w / 2, -h + 6, w, h); g.restore(); }
    }
  }
  else if (kind === 'mur') pieux(0, 1);
  else if (face) {
    const pf = img('porte-face'); const k = (Math.abs(B.x - A.x) + 14) / 407;
    if (kind === 'ferme' && pf) g.drawImage(pf, -pf.width * k / 2, -340 * k + 4, pf.width * k, 340 * k);
    else { const og = img('porte-ouverte-g'), od = img('porte-ouverte-d'); const xa = Math.min(A.x, B.x) - 7, xb = Math.max(A.x, B.x) + 7;
      if (og) g.drawImage(og, xa, -343 * k + 4, 125 * k, 343 * k); if (od) g.drawImage(od, xb - 125 * k, -342 * k + 4, 125 * k, 342 * k); }
  } else {
    const po = img('poteau-torche'), ba = img('battants'), k = 120 / 407;
    const poteau = p => { if (po) g.drawImage(po, p.x - 30 * k, p.y - 340 * k + 4, 60 * k, 340 * k); };
    const [ar, av] = A.y < B.y ? [0, 1] : [1, 0];
    poteau(at(ar));
    if (kind === 'ferme' && ba) { const m = 10, cw = ba.width / m; const L = []; for (let i = 0; i < m; i++) L.push({ i, ...at(.1 + .8 * (i + .5) / m) }); L.sort((p, q) => p.y - q.y).forEach(p => g.drawImage(ba, p.i * cw, 0, cw, ba.height, p.x - cw * k * .6, p.y - ba.height * k + 2, cw * k * 1.2, ba.height * k)); }
    poteau(at(av));
  }
  const o = { cv, ox, oy, W, H }; if (pieu && (!kind.endsWith('P') || (IMG['duel/mur-pierre'] && IMG['duel/mur-pierre'].width))) toiles.set(cle, o); return o;
}
function dessinerMur(w) {
  const M = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 };
  let kind = 'mur';
  if (w.porte) { const amis = [D.h[w.j], ...[...D.vil.values()].filter(v => v.j === w.j), ...[...(D.uni || new Map()).values()].filter(u => u.j === w.j)]; kind = amis.some(u => u && Math.hypot(u.x - M.x, u.y - M.y) < 150) ? 'ouverte' : 'ferme'; }
  if (w.porte && w.ouv !== (kind === 'ouverte')) { if (w.ouv != null && typeof snd === 'function') snd(kind === 'ouverte' ? 'porte-ouvre' : 'porte-ferme', .4, M.x, M.y); w.ouv = kind === 'ouverte'; }
  const t = toile(w.b.x - w.a.x, w.b.y - w.a.y, kind + (w.pierre ? 'P' : ''));
  ctx.save(); if (w.niv < 1) ctx.globalAlpha = .42;
  ctx.drawImage(t.cv, M.x + t.ox, M.y + t.oy, t.W, t.H); ctx.restore();
  if (w.niv >= 1 && w.pv < (w.porte ? MUR.pvPorte : MUR.pv)) bar(M.x, M.y - SH - 14, 50, w.pv / (w.porte ? MUR.pvPorte : MUR.pv), '#E8B33A');
}
// le tracé en cours : vert (ou rouge s'il est gêné), portes marquées
export function dessinerTrace() {
  const T = D && D.trace; if (!T) return;
  const L = pansTrace(), P = portesAuto(L.length);
  ctx.save(); ctx.lineCap = 'round';
  L.forEach(([a, b], i) => {
    const ok = panLibre(D.S, D.carte, D.vous, a, b);
    ctx.strokeStyle = ok ? 'rgba(80,220,110,.9)' : 'rgba(235,70,60,.95)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    if (P.includes(i)) { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; ctx.fillStyle = '#FFE2A8'; ctx.strokeStyle = '#231A36'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mx, my, 13, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#231A36'; ctx.font = 'bold 15px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('P', mx, my + 5); }
  });
  for (const p of T.pts) { ctx.fillStyle = '#F7EFDF'; ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, 7); ctx.fill(); }
  ctx.restore();
}

function dessinerUnite(u, mort) {
  if (u.etat === 3 && !mort) return;
  const p = D.joueurs[u.j], teinte = p ? HEROS[p.heros].teinte : 'rouge';
  if (D.choix && D.choix.ids.includes(u.id)) anneauChoix(u.x, u.y, 30);
  if (u.type === 'catapulte') {
    shadow(u.x, u.y, 110);
    const tir = u.etat === 2 ? Math.max(0, Math.sin(u.animT * 1.5)) : 0;
    ctx.save(); if (mort) ctx.globalAlpha = 1 - mort; drawStatic('bat/catapulte', u.x, u.y + 30, 150, { s: 1 + tir * .04, flip: (u.dir || 0) >= 5 }); ctx.restore();
    if (u.j >= 0) { ctx.fillStyle = HEROS[p.heros].couleur; ctx.fillRect(u.x - 40, u.y - 6, 80, 5); }
    if (u.pv < 100 && !mort) bar(u.x, u.y - 110, 50, u.pv / 100, u.j === D.vous ? '#7BC86C' : '#E8573E');
    return;
  }
  const S = SPR[u.type] || SPR.lancier, sh = S.a(teinte), at = S.att && S.att(teinte);
  if (!IMG[sh]) charge(sh); if (at && !IMG[at]) charge(at);
  if (S.solo) { // une planche du solo : toutes les animations sur la même feuille
    const Lg = LIGNES[S.solo], st = mort ? Lg.att : u.etat === 2 ? Lg.att : u.etat === 1 ? Lg.course : Lg.repos, fr = st[Math.floor(u.animT * (u.etat === 1 ? 9 : 7)) % st.length];
    shadow(u.x, u.y, 40);
    if (u.j >= 0) { ctx.save(); ctx.globalAlpha = .5; ctx.strokeStyle = HEROS[p.heros].couleur; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(u.x, u.y + 2, 22, 8, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    ctx.save(); if (mort) ctx.globalAlpha = Math.max(0, 1 - mort * 1.3);
    drawCell(sh, u.dir || 0, fr, u.x, u.y + (mort ? mort * 20 : 0), S.k);
    if (u.touche > 0 && !mort) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .5 * (u.touche / .18); drawCell(sh, u.dir || 0, fr, u.x, u.y, S.k); }
    ctx.restore();
    const haut = 120 * S.k / .8;
    if (u.pv < 100 && !mort) bar(u.x, u.y - haut, S.nom ? 60 : 40, u.pv / 100, u.j === D.vous ? '#7BC86C' : '#E8573E');
    if (S.nom && !mort) { ctx.font = 'bold 15px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(35,26,54,.9)'; ctx.fillStyle = u.type === 'corvin' ? '#FF9C8A' : '#FFF4E0'; ctx.strokeText(S.nom, u.x, u.y + 28); ctx.fillText(S.nom, u.x, u.y + 28); }
    return;
  }
  shadow(u.x, u.y, u.type === 'cavalier' ? 60 : 36);
  if (u.j >= 0) { ctx.save(); ctx.globalAlpha = .5; ctx.strokeStyle = HEROS[p.heros].couleur; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(u.x, u.y + 2, u.type === 'cavalier' ? 32 : 20, 8, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  ctx.save();
  if (mort) { ctx.globalAlpha = Math.max(0, 1 - mort * 1.3); }
  const touche = u.touche > 0 || mort;
  if (mort && at && IMG[at] && IMG[at].width) drawCell(at, u.dir || 0, SHEETS[at] - 1, u.x, u.y + mort * 20, S.k);
  else if (u.etat === 2 && at && IMG[at] && IMG[at].width) drawCell(at, u.dir || 0, S.r[Math.floor(u.animT * 7) % S.r.length], u.x, u.y, S.k);
  else { const fr = u.etat === 1 ? [1, 2, 3, 4, 5, 6][Math.floor(u.animT * (u.type === 'cavalier' ? 14 : 12)) % 6] : 0, lunge = u.etat === 2 ? Math.max(0, Math.sin(u.animT * 9)) * 6 : 0; drawCell(sh, u.dir || 0, fr, u.x, u.y - lunge, S.k); }
  if (touche && !mort) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .55 * (u.touche / .18); ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.ellipse(u.x, u.y - 50, 22, 40, 0, 0, 7); ctx.fill(); }
  ctx.restore();
  if (u.pv < 100 && !mort) bar(u.x, u.y - (u.type === 'cavalier' ? 110 : u.type === 'chefPillard' ? 112 : 88), 40, u.pv / 100, u.j === D.vous ? '#7BC86C' : '#E8573E');
}
export function dessinerFleches() {
  if (!D) return;
  for (const f of D.boulets || []) { const t = Math.min(1, f.t), x = f.a[0] + (f.b[0] - f.a[0]) * t, y = f.a[1] + (f.b[1] - f.a[1]) * t - Math.sin(t * Math.PI) * 260; ctx.fillStyle = '#5A5048'; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#8A8078'; ctx.beginPath(); ctx.arc(x - 3, y - 3, 5, 0, 7); ctx.fill(); }
  // une recrue attend sa destination : un cercle autour d'elle, et les lieux possibles qui clignotent doucement
  if (D.choix) {
    const c = D.choix, o = c.vil ? D.vil.get(c.id) : D.uni && D.uni.get(c.id), p = Math.sin(G.t * 6) * .5 + .5;
    if (o) { ctx.save(); ctx.strokeStyle = '#FFD25A'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(o.x, o.y + 2, 34 + p * 6, 13 + p * 2, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    if (c.vil && o) {
      const z = ZOOM * .92 * (D.zk || 1), R = Math.max(VW, VH) / z * .7, cible = (x, y) => { if (Math.abs(x - cam.x) > R || Math.abs(y - cam.y) > R) return; ctx.beginPath(); ctx.ellipse(x, y + 4, 30, 11, 0, 0, 7); ctx.stroke(); };
      ctx.save(); ctx.strokeStyle = `rgba(255,226,168,${.35 + p * .45})`; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      for (const a of D.arbres) if (a.wood > 0) cible(a.x, a.y); for (const r of D.rochers) if (r.stone > 0) cible(r.x, r.y); for (const r of D.filons) if (r.stone > 0) cible(r.x, r.y);
      for (const b of D.S.bat) if (b.j === D.vous && b.ch != null) { const q = centreBat(b); cible(q.x, q.y + 60); }
      ctx.restore();
    }
  }
  if (D.ordreFx) { const f = D.ordreFx, k = f.t / .8; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#FFE2A8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(f.x, f.y, 20 + k * 50, (20 + k * 50) * .4, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  if (!D.fleches) return;
  ctx.save(); ctx.strokeStyle = '#3A2A1A'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const f of D.fleches) {
    const t = f.t, x = f.a[0] + (f.b[0] - f.a[0]) * t, y = f.a[1] + (f.b[1] - f.a[1]) * t - Math.sin(t * Math.PI) * 60;
    const ang = Math.atan2(f.b[1] - f.a[1] - Math.cos(t * Math.PI) * 60 * Math.PI, f.b[0] - f.a[0]);
    ctx.beginPath(); ctx.moveTo(x - Math.cos(ang) * 14, y - Math.sin(ang) * 14); ctx.lineTo(x + Math.cos(ang) * 14, y + Math.sin(ang) * 14); ctx.stroke();
  }
  ctx.restore();
}

export function listeDessin(L, vis, voit) {
  if (!D.S) return;
  if (D.uni) for (const u of D.uni.values()) { if (!vis(u.x, u.y)) continue; if (u.j !== D.vous && !voit(u.x, u.y)) continue; L.push([u.y, () => dessinerUnite(u)]); }
  for (const m of D.morts || []) if (vis(m.x, m.y) && (m.j === D.vous || voit(m.x, m.y))) L.push([m.y, () => dessinerUnite(m, m.t / .8)]);
  for (const r of D.breches || []) if (vis(r.x, r.y)) L.push([r.y + 1, () => drawStatic('bat/r-pierre-ruine', r.x, r.y + 14, 130, { foot: .9, flip: r.flip })]);
  for (const r of D.ruines || []) if (vis(r.x, r.y)) L.push([r.y - 1, () => drawStatic('bat/ch-brule', r.x, r.y + 100, 300, { foot: .985, a: Math.min(1, (25 - r.t) / 4) })]);
  // les camps de pillards près des filons (tente, chaudron, butin) tant qu'ils sont gardés
  (D.carte.filons || []).forEach((f, i) => { if (!D.S.camps || !D.S.camps[i] || !vis(f.x, f.y) || !voit(f.x, f.y)) return; L.push([f.y - 120, () => { drawStatic('bat/camp-tente', f.x - 160, f.y - 30, 200, { foot: .9 }); }]); L.push([f.y + 150, () => { drawStatic('bat/camp-chaudron', f.x + 150, f.y + 140, 170, { foot: .9 }); drawStatic('bat/camp-butin', f.x - 10, f.y + 200, 150, { foot: .9 }); }]); });
  const me = D.h[D.vous]; if (me && me.drapeau && vis(me.drapeau.x, me.drapeau.y)) { const f = me.drapeau, n = 'duel/banniere-' + D.joueurs[D.vous].heros; L.push([f.y, () => { shadow(f.x, f.y, 30); if (IMG[n] && IMG[n].width) drawStatic(n, f.x, f.y + 4, 70); }]); }
  for (const w of D.S.murs || []) {
    const mx = (w.a.x + w.b.x) / 2, my = (w.a.y + w.b.y) / 2; if (!vis(mx, my)) continue;
    if (w.j !== D.vous && !voit(mx, my)) continue;
    L.push([my + 2, () => dessinerMur(w)]);
  }
  for (const b of D.S.bat) {
    const c = centreBat(b); if (!vis(c.x, c.y)) continue;
    if (!voitBat(b)) continue;
    const p = D.joueurs[b.j]; const col = p ? HEROS[p.heros].couleur : '#ccc';
    L.push([c.y, () => dessinerBat(b, col)]);
  }
  for (const v of D.vil.values()) {
    if (!vis(v.x, v.y)) continue;
    if (v.j !== D.vous && !voit(v.x, v.y)) continue;
    const p = D.joueurs[v.j]; const col = p ? HEROS[p.heros].couleur : '#ccc';
    L.push([v.y, () => dessinerVil(v, col)]);
  }
}

export function niveauDonjon(j) { const d = D.S && donjonDe(D.S, j); return d ? d.niv : 1; }

// des champs de blé au pied des maisons qui grandissent (niveau 2 : un champ, niveau 3 : deux), posés au sol
export function dessinerChamps(vx0, vy0, vx1, vy1) {
  if (!D.S) return;
  const pris = new Set(); for (const b of D.S.bat) for (const [q, r] of cases(b.type, b.q, b.r, b.rot || 0)) pris.add(q + ',' + r);
  for (const b of D.S.bat) {
    if (b.type !== 'maison' || b.niv < 2 || !voitBat(b)) continue;
    let n = b.niv - 1;
    for (let k = 0; k < 6 && n > 0; k++) {
      const d = DIRS[(b.id + k * 2 + (k > 2 ? 1 : 0)) % 6], q = b.q + d[0], r = b.r + d[1]; if (pris.has(q + ',' + r)) continue;
      const c = hexVersMonde(q, r); if (D.arbres.some(t => t.wood > 0 && Math.hypot(t.x - c.x, t.y - c.y) < 140)) continue;
      pris.add(q + ',' + r); n--;
      if (c.x < vx0 - 200 || c.x > vx1 + 200 || c.y < vy0 - 100 || c.y > vy1 + 200) continue;
      drawStatic('bat/champ-ble', c.x, c.y + 90, 280, { foot: .985 });
    }
  }
}

// grille d'hexagones pendant le placement (au sol, sous le décor)
export function dessinerGrille(vx0, vy0, vx1, vy1) {
  const P = D.place; if (!P || !D.S) return;
  const me = D.h[D.vous]; const ctr = P.q != null ? hexVersMonde(P.q, P.r) : me ? { x: me.x, y: me.y } : { x: cam.x, y: cam.y };
  const h0 = mondeVersHex(ctr.x, ctr.y), R = 7;
  const cle = [h0.q, h0.r, P.type, P.q, P.r, P.rot, D.S.bat.length, Math.floor(D.tt * 2)].join(',');
  if (!D.gc || D.gc.cle !== cle) D.gc = { cle, m: new Map() };
  const libreEn = (q, r) => { const k = q + ',' + r; if (!D.gc.m.has(k)) D.gc.m.set(k, placementOk(D.S, D.carte, D.vous, 'maison', q, r, 0)[0]); return D.gc.m.get(k); };
  const pied = P.q != null ? cases(P.type, P.q, P.r, P.rot) : [];
  const okPied = P.q != null ? placementOk(D.S, D.carte, D.vous, P.type, P.q, P.r, P.rot) : [];
  ctx.save(); ctx.lineWidth = 2.5;
  for (let dq = -R; dq <= R; dq++) for (let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++) {
    const q = h0.q + dq, r = h0.r + dr;
    const c = hexVersMonde(q, r); if (c.x < vx0 - 200 || c.x > vx1 + 200 || c.y < vy0 - 100 || c.y > vy1 + 100) continue;
    const k = pied.findIndex(([a, b]) => a === q && b === r);
    const libre = k >= 0 ? okPied[k] : libreEn(q, r);
    const pts = coinsHex(q, r);
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
    const fade = Math.max(.25, 1 - Math.hypot(dq, dr + dq / 2) / (R + 1));
    if (k >= 0) { ctx.fillStyle = libre ? 'rgba(80,220,110,.55)' : 'rgba(235,70,60,.6)'; ctx.fill(); ctx.strokeStyle = libre ? 'rgba(220,255,220,.95)' : 'rgba(255,210,200,.95)'; ctx.stroke(); }
    else { ctx.fillStyle = libre ? `rgba(80,220,110,${.13 * fade})` : `rgba(235,70,60,${.16 * fade})`; ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${.35 * fade})`; ctx.stroke(); }
  }
  ctx.restore();
}

// fantôme du bâtiment à poser (au-dessus du décor)
export function dessinerFantome() {
  const P = D.place; if (!P || P.q == null) return;
  const b = { type: P.type, q: P.q, r: P.r, rot: P.rot, niv: 1 }, c = centreBat(b), B = BAT[P.type];
  const im = orientable(P.type) ? imageOrientee(B.img[0], oriPlace(P)) : { n: B.img[0], flip: false };
  ctx.save(); ctx.globalAlpha = .6; drawStatic(im.n, c.x, c.y + (B.socle ? 100 : 30), B.w[0], B.socle ? { foot: .985, flip: im.flip } : { flip: im.flip }); ctx.restore();
}

// la nuit : obscurité bleutée, éclairée autour du héros, des feux et des maisons
let nuitC = null;
export function dessinerNuit() {
  const f = nuitForce(); if (f <= 0.01 || !D.S) return;
  if (!nuitC) nuitC = document.createElement('canvas');
  if (nuitC.width !== Math.ceil(VW / 2) || nuitC.height !== Math.ceil(VH / 2)) { nuitC.width = Math.ceil(VW / 2); nuitC.height = Math.ceil(VH / 2); }
  const n = nuitC.getContext('2d'), z = ZOOM * .92 * (D.zk || 1), s = .5;
  n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, nuitC.width, nuitC.height);
  n.fillStyle = `rgba(16,18,52,${.62 * f})`; n.fillRect(0, 0, nuitC.width, nuitC.height);
  n.globalCompositeOperation = 'destination-out';
  const trou = (x, y, r) => { const sx = ((x - cam.x) * z + VW / 2) * s, sy = ((y - cam.y) * z + VH / 2) * s, rr = r * z * s; const g = n.createRadialGradient(sx, sy, 0, sx, sy, rr); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = g; n.beginPath(); n.arc(sx, sy, rr, 0, 7); n.fill(); };
  const me = D.h[D.vous]; if (me) trou(me.x, me.y - 40, 420);
  D.carte.camps.forEach(c => trou(c.x + 150, c.y + 100, 380));
  for (const b of D.S.bat) if (b.niv > 0 && b.type !== 'donjon' && (b.j === D.vous || voitBat(b))) { const c = centreBat(b); trou(c.x, c.y - (b.type === 'lanterne' ? 120 : 0), b.type === 'lanterne' ? 520 : 260); }
  ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.drawImage(nuitC, 0, 0, VW, VH); ctx.restore();
}

export function miniCarte(m, ox, oy, sc) {
  if (!D.S) return;
  for (const b of D.S.bat) {
    if (b.type === 'donjon' || !voitBat(b)) continue;
    const p = D.joueurs[b.j]; if (!p) continue; const c = centreBat(b);
    m.fillStyle = HEROS[p.heros].couleur; m.fillRect(ox + c.x * sc - 3, oy + c.y * sc - 3, 6, 6);
  }
}
