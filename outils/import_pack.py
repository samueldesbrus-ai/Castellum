"""Importe le pack d'images de Samuel (planches ChatGPT) dans a/.
Usage : python3 outils/import_pack.py <dossier du pack décompressé>
Recadre les objets, met les planches de personnages au format du jeu (8 colonnes de 144 px),
et teinte les soldats aux 4 couleurs des héros."""
import sys, os, numpy as np
from PIL import Image
SOLDATS = '--soldats' in sys.argv
SRC = sys.argv[1].rstrip('/') + '/'
A = os.path.join(os.path.dirname(__file__), '..', 'a') + '/'
os.makedirs(A + 'bat', exist_ok=True); os.makedirs(A + 'sol', exist_ok=True); os.makedirs(A + 'ico', exist_ok=True)

def cut(f, c, r, names, dest, width=None):
    im = Image.open(SRC + f).convert('RGBA'); W, H = im.size; cw, ch = W // c, H // r
    for k, n in enumerate(names):
        if not n: continue
        cell = im.crop(((k % c) * cw, (k // c) * ch, (k % c + 1) * cw, (k // c + 1) * ch))
        a = cell.split()[3].point(lambda v: 255 if v > 24 else 0); cell = cell.crop(a.getbbox())
        w = width(n) if callable(width) else width
        if w and cell.width > w: cell = cell.resize((w, round(cell.height * w / cell.width)), Image.LANCZOS)
        cell.save(A + dest + n + '.webp', quality=88, method=6)

def _decor():
  cut('01-casernes/ex-ruinis-casernes.png', 3, 1, ['caserne-1', 'caserne-2', 'caserne-3'], 'bat/', 411)
  cut('06-pillards/ex-ruinis-camp-pillards.png', 3, 1, ['camp-tente', 'camp-chaudron', 'camp-butin'], 'bat/', 411)
  cut('07-remparts/ex-ruinis-remparts-modulaires.png', 4, 2, ['r-poteau', 'r-traverse', 'r-palissade-face', 'r-palissade-diag', 'r-pierre-pilier', 'r-pierre-face', 'r-pierre-diag', 'r-pierre-ruine'], 'bat/', 360)
  cut('08-chantiers-et-ruines/ex-ruinis-chantiers-et-ruines.png', 3, 2, ['ch-fondation', 'ch-echafaudage', 'ch-avance', 'ch-brule', 'ch-ruine-pierre', 'ch-terre'], 'bat/', 411)
  cut('09-solo/ex-ruinis-solo.png', 3, 3, ['forge-ruine', 'forge', 'cage-bois', 'chateau-corvin', 'tente-corvin', 'avant-poste-bois', 'puits', 'champ-ble', 'feu-eteint'], 'bat/', 440)
  cut('10-sol-et-decor/ex-ruinis-sol-et-decor.png', 4, 2, ['herbe-seche', 'touffe', 'fleurs', 'coquelicots', 'chemin', 'dalles', 'roseaux', 'mare'], 'sol/', 300)
  cut('11-acte-2/ex-ruinis-acte-2.png', 3, 3, ['moulin-eau', 'moulin-vent', 'scierie', 'catapulte', 'atelier-siege', 'lanterne', 'riviere-a', 'riviere-b', 'pont'], 'bat/', 440)
  cut('12-interface/ex-ruinis-interface.png', 4, 2, ['caserne', 'lancier', 'archer', 'drapeau', 'combat', 'defense', 'objectifs', 'coffre'], 'ico/', 112)
  Image.open(SRC + '04-carte-archere/ex-ruinis-carte-archere-lisieres.png').convert('RGB').resize((400, 600), Image.LANCZOS).save(A + 'duel/carte-archere.webp', quality=86)
if not SOLDATS: _decor()

def planche(f, dest, rows=None, tint=None):
    im = Image.open(SRC + f).convert('RGBA'); r = rows or round(im.height / (im.width / 8))
    im = im.resize((1152, 144 * r), Image.LANCZOS)
    if tint is not None: im = teinte(im, tint)
    im.save(A + dest + '.webp', quality=86, method=4)

# teinte : le tissu rouge-orangé des soldats prend la couleur du héros
def teinte(im, cible):
    a = np.asarray(im).astype(np.float32) / 255
    rgb = a[..., :3]; mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn + 1e-6
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    s = d / (mx + 1e-6); v = mx
    m = ((h > 348) | (h < 16.5)) & (s > .6) & (v > .33)
    if cible is None: return im
    H, S, V = cible
    h2 = np.where(m, H, h); s2 = np.where(m, np.clip(s * S, 0, 1), s); v2 = np.where(m, v * V, v)
    c = v2 * s2; x = c * (1 - np.abs((h2 / 60) % 2 - 1)); z = v2 - c; k = (h2 // 60).astype(int) % 6
    R = np.choose(k, [c, x, 0 * c, 0 * c, x, c]); G = np.choose(k, [x, c, c, x, 0 * c, 0 * c]); B = np.choose(k, [0 * c, 0 * c, x, c, c, x])
    out = np.dstack([R + z, G + z, B + z, a[..., 3]])
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8), 'RGBA')

COUL = {'bleu': (218, .85, .82), 'vert': (112, .6, .72), 'violet': (280, .62, .8), 'rouge': (4, 1.0, .95)}
P = '02-prince-actions/ex-ruinis-prince-'
if not SOLDATS: planche(P + '1-chef-du-hameau-actions.png', 'prince1b'); planche(P + '2-seigneur-actions.png', 'prince2b'); planche(P + '3-reconquete-actions.png', 'prince3b')
for h, src in [] if SOLDATS else [('chasseresse', 'archere-lisieres'), ('chevalier', 'chevalier-marches'), ('duchesse', 'duchesse')]:
    for n in (2, 3):
        planche(f'03-heros-duel/ex-ruinis-{src}-{n}-course.png', f'duel/heros-{h}-{n}-a')
        planche(f'03-heros-duel/ex-ruinis-{src}-{n}-actions.png', f'duel/heros-{h}-{n}-b')
for c, t in COUL.items():
    planche('05-soldats/ex-ruinis-lancier-attaque.png', f'duel/troupe-lancier-att-{c}', 4, t)
    planche('05-soldats/ex-ruinis-archer-attaque.png', f'duel/troupe-archer-att-{c}', 4, t)
    planche('05-soldats/ex-ruinis-chevalier-monte-course.png', f'duel/troupe-cavalier-{c}', 7, t)
for k in () if SOLDATS else ('gourdin', 'archer', 'chef'):
    planche(f'06-pillards/ex-ruinis-pillard-{k}-course.png', f'duel/pillard-{k}-a', 7)
    planche(f'06-pillards/ex-ruinis-pillard-{k}-attaque.png', f'duel/pillard-{k}-att', 3)
print('ok')
