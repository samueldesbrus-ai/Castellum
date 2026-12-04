"""Protocole : un vrai duel à deux navigateurs sur le serveur en ligne.
A crée la partie, B la rejoint avec le code ; on vérifie que les deux voient la même partie
(même carte, l'adversaire bouge, un bâtiment posé par A apparaît chez B).
Usage : python3 outils/test_reseau.py [adresse du jeu]  (par défaut le site publié)"""
import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'https://samueldesbrus-ai.github.io/Castellum/'
OUT = 'outils/captures-reseau/'
async def page(br):
    ctx = await br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    p = await ctx.new_page(); p.errs = []
    p.on('pageerror', lambda e: p.errs.append(str(e)))
    await p.add_init_script("localStorage.setItem('castellum-intro','1');localStorage.setItem('exr-duel-but','1')")
    return p
async def main():
    import os; os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        A, B = await page(br), await page(br)
        await A.goto(URL + '?duel&v=' + str(os.getpid())); await A.wait_for_function("!document.getElementById('play').disabled", timeout=90000)
        await A.click('#bduel'); await A.click('text=Créer une partie'); await A.fill('#dnom', 'Testeur A'); await A.click('text=Créer la partie')
        await A.wait_for_selector('.grandcode', timeout=20000); code = (await A.text_content('.grandcode')).strip()
        print('code', code)
        await B.goto(URL + '?duel=' + code + '&v=' + str(os.getpid())); await B.wait_for_function("!document.getElementById('play').disabled", timeout=90000)
        await B.wait_for_selector('#dnom', timeout=20000); await B.fill('#dnom', 'Testeur B'); await B.click('text=Rejoindre la partie')
        await A.wait_for_function("DUEL.actif", timeout=20000); await B.wait_for_function("DUEL.actif", timeout=20000)
        ga, gb = await A.evaluate("DUEL.etat.graine"), await B.evaluate("DUEL.etat.graine")
        print('même carte :', ga == gb, ga)
        # A marche vers la droite pendant 3 s : B doit voir l'adversaire bouger
        avant = await B.evaluate("(()=>{const D=DUEL.etat;const h=D.h[1-D.vous];return [h.x,h.y]})()")
        await A.keyboard.down('d'); await A.wait_for_timeout(3000); await A.keyboard.up('d'); await B.wait_for_timeout(800)
        apres = await B.evaluate("(()=>{const D=DUEL.etat;const h=D.h[1-D.vous];return [h.x,h.y]})()")
        print('B voit A bouger :', avant, '->', apres)
        # A pose une maison près de son donjon : elle doit apparaître chez B
        ok = await A.evaluate("""(async()=>{const R=await import('./duel/regles.js');const D=DUEL.etat;const d=R.donjonDe(D.S,D.vous);for(let k=2;k<6;k++)for(const [dq,dr] of [[k,0],[0,k],[-k,0],[0,-k],[k,-k],[-k,k]]){const q=d.q+dq,r=d.r+dr;if(R.placementOk(D.S,D.carte,D.vous,'maison',q,r,0).every(Boolean)){D.ws.send(JSON.stringify({t:'cons',type:'maison',q,r,rot:0}));return [q,r];}}return null})()""")
        await B.wait_for_timeout(2500)
        vu = await B.evaluate(f"(()=>{{const D=DUEL.etat;return D.S.bat.some(b=>b.type==='maison'&&b.j!==D.vous)}})()")
        print('maison posée par A :', ok, '· vue chez B :', vu)
        await A.screenshot(path=OUT + 'A.png'); await B.screenshot(path=OUT + 'B.png')
        print('erreurs A', A.errs[:5], 'B', B.errs[:5])
        await br.close()
asyncio.run(main())
