"""Layout test: DOM controls + canvas HUD rects must be inside the visible viewport (and safe areas) and overlap nothing."""
import asyncio, os, sys, json
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
URL = sys.argv[1] if len(sys.argv) > 1 else 'file://' + ROOT + '/index.html'
OUT = os.environ.get('OUT', '/workspace/deepfall_portrait')
# (name, w, h, safe t,r,b,l)  -- heights are the VISIBLE area with Safari's bars showing
CASES = [('p390x664', 390, 664, 47, 0, 34, 0), ('p430x740', 430, 740, 47, 0, 34, 0), ('p360x560', 360, 560, 20, 0, 0, 0), ('p390x664_nosafe', 390, 664, 0, 0, 0, 0),
         ('l844x300', 844, 300, 0, 47, 21, 47), ('l1024x473', 1024, 473, 0, 47, 21, 47), ('l667x300_nosafe', 667, 300, 0, 0, 0, 0)]
JS_RECTS = """() => {
  const out = {}, add = (n, r) => { out[n] = {x: r.x, y: r.y, w: r.width ?? r.w, h: r.height ?? r.h}; };
  document.querySelectorAll('#btn-cluster .tb').forEach(e => add('btn:' + e.dataset.act, e.getBoundingClientRect()));
  document.querySelectorAll('#top-btns button').forEach(e => add('menu:' + e.id, e.getBoundingClientRect()));
  add('joyhint', document.getElementById('joy-hint').getBoundingClientRect());
  if (R.minimapRect) add('minimap', R.minimapRect); if (R.hudRect) add('hud', R.hudRect); if (R.targetRect && window.__showTarget) add('target', R.targetRect);
  return {rects: out, W: R.W, H: R.H, vw: innerWidth, vh: innerHeight, safe: R.safe, Z: R.Z, cy: R.cy, ctrlTop: R.ctrlTop, portrait: R.portrait};
}"""
def check(d):
    rs = d['rects']; W, H, sf = d['W'], d['H'], d['safe']; issues = []
    for n, r in rs.items():
        if r['x'] < sf['l'] - 0.5 or r['y'] < sf['t'] - 0.5 or r['x'] + r['w'] > W - sf['r'] + 0.5 or r['y'] + r['h'] > H - sf['b'] + 0.5: issues.append(f'OUTSIDE {n} {r}')
    names = list(rs)
    for i in range(len(names)):
        for j in range(i + 1, len(names)):
            a, b = rs[names[i]], rs[names[j]]
            if a['x'] < b['x'] + b['w'] and b['x'] < a['x'] + a['w'] and a['y'] < b['y'] + b['h'] and b['y'] < a['y'] + a['h']: issues.append(f'OVERLAP {names[i]} x {names[j]}')
    return issues
async def main():
    res = {}; errs = []; allok = True
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for name, w, h, t, r, bt, l in CASES:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, screen={'width': w, 'height': h}, device_scale_factor=3, is_mobile=True, has_touch=True,
                user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e, n=name: errs.append(f'{n} pageerror: {e}'))
            pg.on('console', lambda m, n=name: errs.append(f'{n} console: {m.text}') if m.type == 'error' else None)
            await pg.goto(URL + ('&' if '?' in URL else '?') + f'nosw=1&touch=1&safe={t},{r},{bt},{l}'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'{OUT}_{name}_title.png')
            await pg.evaluate("document.getElementById('btn-new').click()"); await pg.wait_for_timeout(1500)
            d = await pg.evaluate(JS_RECTS); iss = check(d)
            # force a target frame (boss/elite bar) and re-check
            await pg.evaluate("window.__showTarget=1; const m=G.monsters.find(m=>!m.dead); if(m){m.affixes=['Fast','Molten'];m.awake=true;G.bossRef=m;}"); await pg.wait_for_timeout(300)
            d2 = await pg.evaluate(JS_RECTS); iss2 = check(d2)
            await pg.screenshot(path=f'{OUT}_{name}_game.png')
            # dynamic resize (Safari bars collapsing): +60px taller, then back
            await pg.set_viewport_size({'width': w, 'height': h + 60}); await pg.wait_for_timeout(400)
            d3 = await pg.evaluate(JS_RECTS); iss3 = [] if d3['H'] == h + 60 else ['resize not applied']
            iss3 += [i for i in check({**d3, 'safe': d3['safe']})]
            await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(300)
            res[name] = {'view': [d['W'], d['H']], 'portrait': d['portrait'], 'Z': round(d['Z'], 2), 'cy': round(d['cy']), 'ctrlTop': round(d['ctrlTop']), 'issues': iss + iss2 + iss3, 'n_rects': len(d2['rects'])}
            if iss + iss2 + iss3: allok = False
            await ctx.close()
        await b.close()
    res['errors'] = errs; res['ALL_OK'] = allok and not errs
    print(json.dumps(res, indent=1)); json.dump(res, open(OUT + '_layout_results.json', 'w'), indent=1)
asyncio.run(main())
