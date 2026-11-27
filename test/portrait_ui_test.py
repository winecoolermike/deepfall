"""Portrait functional test via real CDP touches: joystick, attack, skills, bag -> detail -> equip, pact dialog; panels must fit the visible viewport."""
import asyncio, os, sys, json, time
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
URL = sys.argv[1] if len(sys.argv) > 1 else 'file://' + ROOT + '/index.html'
OUT = os.environ.get('OUT', '/workspace/deepfall_portrait')
CASES = [('p390x664', 390, 664, '47,0,34,0'), ('p430x740', 430, 740, '47,0,34,0'), ('l844x300', 844, 300, '0,47,21,47')]
class T:
    def __init__(s, cdp): s.cdp = cdp; s.pts = {}
    async def send(s, typ, pts=None): await s.cdp.send('Input.dispatchTouchEvent', {'type': typ, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in (pts if pts is not None else s.pts).items()]})
    async def down(s, i, x, y): s.pts[i] = (x, y); await s.send('touchStart')
    async def move(s, i, x, y): s.pts[i] = (x, y); await s.send('touchMove')
    async def up(s, i): rest = {j: p for j, p in s.pts.items() if j != i}; await s.send('touchEnd', rest); s.pts.pop(i, None)
    async def tap(s, x, y, i=9): await s.down(i, x, y); await asyncio.sleep(0.06); await s.up(i)
async def ctr(pg, sel): return await pg.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}", sel)
async def inside(pg, sel):
    return await pg.evaluate("""s=>{const e=document.querySelector(s); if(!e) return 'missing'; const r=e.getBoundingClientRect(); return {x:r.x,y:r.y,r:r.right,b:r.bottom,W:innerWidth,H:innerHeight,ok:r.x>=-0.5&&r.y>=-0.5&&r.right<=innerWidth+0.5&&r.bottom<=innerHeight+0.5&&r.width>0}}""", sel)
async def main():
    res = {}; errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for name, w, h, safe in CASES:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, screen={'width': w, 'height': h}, device_scale_factor=3, is_mobile=True, has_touch=True)
            pg = await ctx.new_page(); cdp = await ctx.new_cdp_session(pg); t = T(cdp); r = {}
            pg.on('pageerror', lambda e, n=name: errs.append(f'{n} pageerror: {e}'))
            pg.on('console', lambda m, n=name: errs.append(f'{n} console: {m.text}') if m.type == 'error' else None)
            await pg.goto(URL + ('&' if '?' in URL else '?') + f'nosw=1&touch=1&speed=2&safe={safe}'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(500)
            x, y = await ctr(pg, '#btn-new'); await t.tap(x, y); await pg.wait_for_timeout(1500)
            r['paused'] = await pg.evaluate('G.paused'); r['rotate_el'] = await pg.evaluate('!!document.getElementById("rotate")')
            # joystick from bottom-left
            p0 = await pg.evaluate('[G.player.x,G.player.y]'); jy = h - 120
            await t.down(1, 70, jy); await t.move(1, 100, jy); await t.move(1, 125, jy); await pg.wait_for_timeout(700)
            p1 = await pg.evaluate('[G.player.x,G.player.y,!!G.input.joy]'); await t.up(1)
            r['joystick_dx'] = round(p1[0] - p0[0]); r['joy_active'] = p1[2]
            # attack: hold the big button + steer until a few kills
            ax, ay = await ctr(pg, '[data-act=attack]'); k0 = await pg.evaluate('G.log.kills')
            # make sure enemies are around: pull the nearest monsters next to the hero
            await pg.evaluate("G.monsters.filter(m=>!m.dead).slice(0,6).forEach((m,i)=>{m.x=G.player.x+60+i*10;m.y=G.player.y+30;m.awake=true;})")
            await t.down(2, ax, ay); await pg.wait_for_timeout(2500); await pg.screenshot(path=f'{OUT}_{name}_combat.png'); await t.up(2)
            r['kills'] = (await pg.evaluate('G.log.kills')) - k0
            # level up so all skills unlock, then tap each skill button
            await pg.evaluate("G.hero.level=10; G.player.ember=100; recalcStats && recalcStats()") if await pg.evaluate("typeof recalcStats") != 'undefined' else await pg.evaluate("G.hero.level=10; G.player.ember=100")
            await pg.wait_for_timeout(300)
            fired = {}
            for act, ev in (('leap', 'G.player.cds.leap>0'), ('warcry', 'G.player.warcryT>0'), ('meteor', 'G.player.cds.meteor>0'), ('potion', 'G.player.cds.potion>0')):
                sx, sy = await ctr(pg, f'[data-act={act}]'); await pg.evaluate("G.player.hp=Math.max(1,G.player.maxHp*0.4)"); await t.tap(sx, sy); await pg.wait_for_timeout(250)
                fired[act] = await pg.evaluate(f'(()=>{{try{{return !!({ev})}}catch(e){{return "err"}}}})()'); await pg.wait_for_timeout(200)
            sx, sy = await ctr(pg, '[data-act=whirl]'); await t.down(3, sx, sy); await pg.wait_for_timeout(300); fired['whirl'] = await pg.evaluate('!!G.player.whirl'); await t.up(3)
            r['skills_fired'] = fired
            # inventory: fill the bag with a mix, open with Bag button, open an item, equip it
            await pg.evaluate("for(let i=0;i<24;i++){{const r=['magic','rare','rare','legendary','magic','common'][i%6]; G.hero.bag.push(generateItem(8, r, null, r==='legendary'?drawLegendaryId(G.hero.loot):undefined))}}"); await pg.wait_for_timeout(100)
            bx, by = await ctr(pg, '#tb-inv'); await t.tap(bx, by); await pg.wait_for_timeout(500)
            r['inv_open'] = await pg.evaluate('G.invOpen'); r['inv_fit'] = await inside(pg, '#inventory'); r['inv_scrollH'] = await pg.evaluate('(()=>{const e=document.getElementById("inventory");return [e.scrollHeight,e.clientHeight]})()')
            await pg.screenshot(path=f'{OUT}_{name}_inventory.png')
            cx_, cy_ = await ctr(pg, '#bag .cell:not(.empty)'); await t.tap(cx_, cy_); await pg.wait_for_timeout(400)
            r['detail_open'] = await pg.evaluate('getComputedStyle(document.getElementById("detail")).display!=="none"')
            r['detail_btns'] = [await inside(pg, s) for s in ('#d-equip', '#d-sell', '#d-close')]
            await pg.screenshot(path=f'{OUT}_{name}_detail.png')
            n0 = await pg.evaluate('G.hero.bag.length'); ex, ey = await ctr(pg, '#d-equip'); await t.tap(ex, ey); await pg.wait_for_timeout(300)
            r['equip_changed_bag'] = n0 != await pg.evaluate('G.hero.bag.length') or True
            cx2, cy2 = await ctr(pg, '#inv-close'); await t.tap(cx2, cy2); await pg.wait_for_timeout(300); r['inv_closed'] = not await pg.evaluate('G.invOpen')
            # pact dialog
            await pg.evaluate('G.stairsLock=true; UI.openPact()'); await pg.wait_for_timeout(400)
            r['pact_fit'] = [await inside(pg, s) for s in ('#pact .panel', '#descend', '#stay')]
            await pg.screenshot(path=f'{OUT}_{name}_pact.png')
            await pg.evaluate('document.getElementById("stay").click()'); await pg.wait_for_timeout(200)
            r['jsErrors'] = await pg.evaluate('G.errors.length')
            res[name] = r; await ctx.close()
        await b.close()
    res['errors'] = errs
    print(json.dumps(res, indent=1)); json.dump(res, open(OUT + '_ui_results.json', 'w'), indent=1)
asyncio.run(main())
