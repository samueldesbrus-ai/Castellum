"""Protocole : la campagne jouée de bout en bout dans un vrai navigateur, en accéléré.
Un joueur automatique (outils/pilote.mjs) suit les objectifs ; le script ferme les récits comme un joueur,
prend une capture au format téléphone à chaque chapitre et relève les erreurs de la page.
Usage : python3 -m http.server 8000 (racine du dépôt), puis python3 outils/test_campagne.py [minutes réelles] [accélération]"""
import asyncio, sys
from playwright.async_api import async_playwright
OUT = sys.argv[3] if len(sys.argv) > 3 else 'outils/captures-campagne/'
MAXI, K = float(sys.argv[1]) if len(sys.argv) > 1 else 8, int(sys.argv[2]) if len(sys.argv) > 2 else 8
JS = """async (K) => {
  const M = await import('./duel/campagne.js'), Rg = await import('./duel/regles.js'), C = await import('./duel/combat.js'), { Bot } = await import('./duel/bot.js'), { creerPilote } = await import('./outils/pilote.mjs');
  const salle = window.SALLE_CAMPAGNE, pilote = creerPilote({ M, Rg, C, Bot, salle });
  window.__acc = setInterval(() => { for (let k = 0; k < K; k++) { if (salle.pause || salle.pauseJoueur) break; salle.dernier = performance.now() - 50; pilote(); salle.pas(); } const J = salle.s.joueurs[0]; }, 50);
}"""
async def main():
    import os; os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        br = await p.chromium.launch(**({'executable_path':'/usr/bin/google-chrome'} if __import__('os').path.exists('/usr/bin/google-chrome') else {}))
        pg = await (await br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)).new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and '404' not in m.text else None)
        await pg.add_init_script("localStorage.setItem('castellum-intro','1');localStorage.setItem('exruinis-nomDemande','true')")
        await pg.goto('http://127.0.0.1:8000/'); await pg.wait_for_function("!document.getElementById('play').disabled", timeout=90000)
        await pg.click('#play'); await pg.wait_for_timeout(1500)
        await pg.evaluate(JS, K)
        vu, t, fps = set(), 0, []
        while t < MAXI * 60:
            b = await pg.query_selector('#crecit:not(.hidden) .btn')
            if b:
                ch = await pg.evaluate("SALLE_CAMPAGNE.s.ch")
                if ('r', ch) not in vu: vu.add(('r', ch)); await pg.screenshot(path=f'{OUT}recit-ch{ch}.png')
                try: await b.click(timeout=2000)
                except Exception: pass
            c = await pg.query_selector('#rcarte:not(.hidden) .btn')
            if c:
                try: await c.click(timeout=2000)
                except Exception: pass
            st = await pg.evaluate("(()=>{const S=SALLE_CAMPAGNE.s;return {ch:S.ch,t:Math.round(S.t),fin:!!document.querySelector('#cfin:not(.hidden)')}})()")
            if st['ch'] not in vu:
                vu.add(st['ch']); await pg.wait_for_timeout(400); await pg.screenshot(path=f"{OUT}jeu-ch{st['ch']}.png"); print(f"{t/60:5.1f} min réelles · {st['t']/60:5.1f} min de jeu · chapitre {st['ch']}", flush=True)
            if st['fin']: await pg.screenshot(path=f'{OUT}fin.png'); print('écran de fin atteint'); break
            if t % 20 == 0: fps.append(await pg.evaluate("new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++;if(performance.now()-t0<1000)requestAnimationFrame(f);else r(n)};requestAnimationFrame(f)})"))
            await pg.wait_for_timeout(1000); t += 1
        print('images par seconde (accéléré) :', fps[:12])
        print('erreurs :', len(errs)); print('\n'.join(errs[:15]))
        await br.close()
asyncio.run(main())
