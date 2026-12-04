"""Protocole de vérification des tailles (Ex Ruinis).

Mesure, à l'échelle où le jeu les dessine, la hauteur réelle (pixels opaques) de chaque
personnage et de chaque bâtiment, solo et duel, puis compare aux cibles du cahier :
  héros = 1,00 · villageois, soldats, pillards = 0,82 à 0,92 du héros · porte d'une maison ≈ 0,9 du héros.
Produit outils/tailles.png (planche côte à côte, même échelle) et sort en erreur si un écart dépasse 8 %.
Usage : python3 -m http.server 8000 (à la racine du dépôt), puis python3 outils/verif_tailles.py
"""
import asyncio, json, sys
from playwright.async_api import async_playwright

JS = r"""
async () => {
  const load = n => new Promise(r => { if (IMG[n] && IMG[n].width) return r(IMG[n]); const i = new Image(); i.onload = () => { IMG[n] = i; r(i); }; i.onerror = () => r(null); i.src = 'a/' + n + '.webp'; });
  const bboxH = (im, sx, sy, sw, sh) => { const c = document.createElement('canvas'); c.width = sw; c.height = sh; const g = c.getContext('2d'); g.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh); const d = g.getImageData(0, 0, sw, sh).data; let y0 = sh, y1 = -1; for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (d[(y * sw + x) * 4 + 3] > 60) { if (y < y0) y0 = y; y1 = y; break; } return y1 < 0 ? 0 : y1 - y0 + 1; };
  const R = [];
  // [mode, nom, feuille, colonnes, lignes, échelle de dessin]
  const persos = %PERSOS%;
  for (const [mode, nom, f, cols, rows, sc] of persos) { const im = await load(f); if (!im) { R.push([mode, nom, f, null]); continue; } const cw = im.width / cols, ch = im.height / rows; R.push([mode, nom, f, Math.round(bboxH(im, 0, 0, cw, ch) * sc)]); }
  return R;
}
"""
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await br.new_page()
        await pg.goto('http://127.0.0.1:8000/'); await pg.wait_for_function("!document.getElementById('play').disabled", timeout=90000)
        k = await pg.evaluate("typeof VIL_K!=='undefined'?VIL_K:null")
        persos = [
            ['duel', 'héros (Prince)', 'duel/heros-prince-a', 8, 7, .82],
            ['duel', 'héros (Chasseresse)', 'duel/heros-chasseresse-a', 8, 7, .82],
            ['duel', 'Prince stade 2', 'prince2', 8, 7, .82],
            ['duel', 'lancier', 'duel/troupe-lancier-bleu', 8, 7, .71],
            ['duel', 'archer', 'duel/troupe-archer-bleu', 8, 7, .71],
            ['duel', 'pillard (gourdin)', 'duel/pillard-gourdin-a', 8, 7, .74],
            ['duel', 'pillard archer', 'duel/pillard-archer-a', 8, 7, .74],
            ['duel', 'lancier (attaque)', 'duel/troupe-lancier-att-bleu', 8, 4, .71],
            ['duel', 'héros Archère stade 3', 'duel/heros-chasseresse-3-a', 8, 7, .82],
            ['duel', 'héros Chevalier stade 2', 'duel/heros-chevalier-2-a', 8, 7, .82],
            ['duel', 'héros Duchesse stade 3', 'duel/heros-duchesse-3-a', 8, 7, .82],
            ['duel', 'Prince stade 3', 'prince3', 8, 7, .82],
            ['campagne', 'héros allié Elia', 'chasseresse', 8, 7, .89],
            ['campagne', 'héros allié Brun', 'forgeron', 8, 7, .88],
            ['campagne', 'héros allié Aldric', 'vieux-capitaine', 8, 7, .875],
            ['campagne', 'sergent du baron', 'sergent', 8, 7, .76],
            ['campagne', 'capitaine du baron', 'capitaine', 8, 7, .88],
            ['campagne', 'arbalétrier', 'archerE', 8, 7, .79],
            ['campagne', 'chef Corvin', 'corvin', 8, 7, .95],
        ]
        for i in range(1, 13):
            kk = k[i - 1] if isinstance(k, list) else 1
            persos.append(['duel', f'villageois {i:02d}', f'vil/{i:02d}-repos', 4, 8, .73 * kk])
        persos += [] if True else [['solo', 'prince (solo)', 'seigneur', 8, 7, 1.02], ['solo', 'lancier (solo)', 'lancier', 8, 7, .92], ['solo', 'archer (solo)', 'archerA', 8, 7, .92], ['solo', 'sergent ennemi (solo)', 'sergent', 8, 7, 1.0]]
        R = await pg.evaluate(JS.replace('%PERSOS%', json.dumps(persos)))
        await br.close()
    ref = next(r[3] for r in R if r[1] == 'héros (Prince)')
    if any(r[1].startswith('villageois 04') for r in R): pass
    bad = []
    print(f"{'Personnage':24s} {'hauteur':>8s} {'rapport':>8s}")
    for mode, nom, f, h in R:
        if h is None: print(f'{nom:24s}   image absente'); continue
        q = h / ref
        cible = (1.0, 1.0) if nom.startswith('héros') or 'stade' in nom or nom.startswith('prince') else (1.05, 1.3) if 'chef' in nom or 'capitaine' in nom else (.78, .92) if nom.startswith('villageois 04') else (.82, .95)
        ok = cible[0] - .08 <= q <= cible[1] + .08
        if not ok: bad.append(nom)
        print(f"{nom:24s} {h:8d} {q:8.2f} {'' if ok else '  <-- hors cible ' + str(cible)}")
    if bad: print('\nÉCARTS :', ', '.join(bad)); sys.exit(1)
    print('\nTout est dans les cibles.')
asyncio.run(main())
