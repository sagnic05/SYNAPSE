"""Browser tests. Needs Python Playwright + Chromium. Run: python3 tests/e2e.py"""
import json, pathlib, subprocess, sys, tempfile, time, functools, http.server, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

# Serve the parent folder so the app runs from a sub-path, as on GitHub Pages.
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT.parent)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/{ROOT.name}/index.html'
passed, failed, problems = [], [], []

def check(name, cond, extra=''):
    (passed if cond else failed).append(name)
    print(('ok   ' if cond else 'FAIL ') + name + ('' if cond else f'  {extra}'))

def wait(page, expr, timeout=10000):
    # Polls through CDP: wait_for_function would need eval, which the app's CSP forbids.
    end = time.time() + timeout / 1000
    while not page.evaluate(expr):
        if time.time() > end: raise TimeoutError(expr)
        page.wait_for_timeout(50)

def watch(page):
    page.on('console', lambda m: m.type in ('error', 'warning') and problems.append(m.text))
    page.on('pageerror', lambda e: problems.append(str(e)))
    page.on('response', lambda r: r.status >= 400 and problems.append(f'{r.status} {r.url}'))

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
    page = ctx.new_page(); watch(page)
    page.goto(URL)
    check('intro shows', page.locator('#intro').is_visible())
    page.click('#intro-skip'); page.wait_for_selector('#intro', state='hidden')
    check('intro skips', True)
    js = page.evaluate
    ids = lambda: js('[...synapse.graph.nodes.keys()]')
    count = lambda: js('[synapse.graph.nodes.size, synapse.graph.connections.size]')
    center = lambda loc: (lambda b: (b['x'] + b['width'] / 2, b['y'] + b['height'] / 2))(loc.bounding_box())

    def drag(a, b, steps=8):
        page.mouse.move(*a); page.mouse.down(); page.mouse.move(*b, steps=steps); page.mouse.up()

    # library: search, insert, drag and drop, favourites
    page.fill('#library-search', 'number input')
    page.click('.lib-add:has-text("Number Input")')
    page.fill('#library-search', 'text input')
    page.drag_and_drop('.lib-add:has-text("Text Input")', '#viewport', target_position={'x': 150, 'y': 450})
    page.fill('#library-search', 'addition')
    page.drag_and_drop('.lib-add:has-text("Addition")', '#viewport', target_position={'x': 600, 'y': 200})
    check('click and drag-drop insert', count()[0] == 3, count())
    page.click('button[aria-label="Favourite Addition"]')
    page.fill('#library-search', '')
    check('favourite group appears', page.locator('summary:has-text("Favourites")').count() == 1)

    def port(node_index, direction, name):
        return page.locator(f'[data-node="{ids()[node_index]}"] .port[data-dir="{direction}"][data-port="{name}"]')
    drag(center(port(0, 'out', 'value')), center(port(2, 'in', 'a')))
    check('drag connects ports', count()[1] == 1, count())
    drag(center(port(1, 'out', 'value')), center(port(2, 'in', 'b')))
    check('type mismatch rejected', count()[1] == 1 and 'mismatch' in page.inner_text('#toasts'))
    port(0, 'out', 'value').click(); port(2, 'in', 'b').click()
    check('click-to-connect', count()[1] == 2, count())
    drag(center(port(2, 'in', 'b')), (900, 600))
    check('drag input away disconnects', count()[1] == 1, count())
    page.keyboard.press('Control+z')
    check('undo restores wire', count()[1] == 2, count())
    page.keyboard.press('Control+y')
    check('redo', count()[1] == 1)
    page.keyboard.press('Control+z')

    # config, run, inspect
    page.locator(f'[data-node="{ids()[0]}"] header').click()
    page.fill('#cfg-value', '21')
    page.locator('#cfg-value').press('Tab')
    page.click('#btn-run')
    wait(page, 'synapse.executor.state === "idle" && [...synapse.graph.nodes.values()].every(n => n.runtime.status !== "waiting" && n.runtime.status !== "running")', timeout=10000)
    result = js(f'synapse.graph.nodes.get("{ids()[2]}").runtime.outputs.result')
    check('workflow computes 21+21', result == 42, result)
    page.click('[data-tab="timeline"]')
    check('timeline has 3 steps', page.locator('.time-row').count() == 3)
    page.click('[data-tab="data"]')
    check('data inspector lists values', page.locator('#console-body tbody tr').count() >= 2)
    wire = js('[...synapse.graph.connections.keys()][0]')
    page.locator(f'[data-conn="{wire}"] .wire-hit').click(force=True, position={'x': 3, 'y': 3}) if False else js(f'synapse.selectConnection("{wire}")')
    page.wait_for_timeout(100)
    check('connection inspector shows value', '21' in page.inner_text('#inspector'), page.inner_text('#inspector'))

    # multi-select, box select, group move, copy/paste, duplicate, delete
    page.keyboard.press('f'); page.wait_for_timeout(100)
    vb = page.locator('#viewport').bounding_box()
    drag((vb['x'] + 5, vb['y'] + 40), (vb['x'] + vb['width'] - 5, vb['y'] + vb['height'] - 150))
    check('box selection', js('synapse.selection.size') == 3, js('synapse.selection.size'))
    before = js('[...synapse.graph.nodes.values()].map(n => n.x)')
    c = center(page.locator(f'[data-node="{ids()[0]}"] header'))
    drag(c, (c[0] + 80, c[1]))
    after = js('[...synapse.graph.nodes.values()].map(n => n.x)')
    check('group move snaps', all(a > b and a % 20 == 0 for a, b in zip(after, before)), (before, after))
    page.keyboard.press('Control+c'); page.keyboard.press('Control+v')
    check('paste keeps internal wires', count() == [6, 4], count())
    page.keyboard.press('Delete')
    check('delete selected', count() == [3, 2], count())
    page.keyboard.press('Control+a'); page.keyboard.press('Control+d')
    check('duplicate', count() == [6, 4], count())
    page.keyboard.press('Control+z')

    # zoom, pan, minimap, context menu, layout
    z = js('synapse.viewport.zoom'); page.click('button[aria-label="Zoom in"]')
    check('zoom button', js('synapse.viewport.zoom') > z)
    page.mouse.move(700, 400); z = js('synapse.viewport.zoom'); page.mouse.wheel(0, 300); page.wait_for_timeout(100)
    check('wheel zoom', js('synapse.viewport.zoom') < z)
    x = js('synapse.viewport.x')
    page.locator('body').press('Escape')
    page.keyboard.down('Space'); drag((700, 500), (800, 500)); page.keyboard.up('Space')
    check('space pan', abs(js('synapse.viewport.x') - x - 100) < 2)
    x = js('synapse.viewport.x'); mm = page.locator('#minimap').bounding_box(); page.mouse.click(mm['x'] + 15, mm['y'] + 15)
    check('minimap navigation', js('synapse.viewport.x') != x)
    page.keyboard.press('f')
    page.mouse.click(vb['x'] + 300, vb['y'] + 30, button='right')
    check('context menu', page.locator('.context-menu').is_visible())
    page.keyboard.press('Escape')
    page.click('button[aria-label="Auto-layout"]')
    check('auto layout', js('new Set([...synapse.graph.nodes.values()].map(n => n.x)).size') == 2)

    # typing shortcuts must not be hijacked
    page.locator('#library-search').click(); page.keyboard.type('f'); page.keyboard.press('Backspace')
    check('typing is not hijacked', count()[0] == 3)
    page.locator('#library-search').press('Tab')

    # palette
    page.keyboard.press('Control+k'); page.keyboard.type('insert relay'); page.keyboard.press('Enter')
    check('palette inserts node', count()[0] == 4)
    page.click('#btn-run'); page.wait_for_timeout(1600)
    check('missing input shown on node', page.locator('.node.is-error').count() == 1)
    page.click('[data-tab="errors"]')
    check('errors tab', 'Missing input' in page.inner_text('#console-body'))

    # every template through the UI
    js('synapse.setSetting("pace", 0)')
    names = js('import("./js/templates/templates.js").then(m => m.TEMPLATES.map(t => [t.id, t.name]))')
    for tid, name in names:
        js(f'synapse.openTemplate("{tid}")'); page.click('#btn-run')
        wait(page, '!synapse.executor.active', timeout=15000)
        bad = js('[...synapse.graph.nodes.values()].filter(n => n.runtime.status !== "completed").map(n => n.title + " " + n.runtime.error)')
        overlap = js('''(() => { const e=[...document.querySelectorAll('.node')].map(n=>[n.offsetLeft,n.offsetTop,n.offsetWidth,n.offsetHeight,n.innerText.split("\\n")[0]]);
          const o=[]; e.forEach((a,i)=>e.slice(i+1).forEach(b=>{if(a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3])o.push(a[4]+"/"+b[4])})); return o; })()''')
        check(f'template runs: {name}', not bad, bad)
        check(f'template has no overlapping nodes: {name}', not overlap, overlap)

    # pause / resume / step / stop from the toolbar
    js('synapse.openTemplate("timer")'); page.click('#btn-run'); page.wait_for_timeout(200)
    check('only active wires animate at start', page.locator('.link.active').count() == 0)
    page.click('#btn-pause'); check('pause', js('synapse.executor.state') == 'paused')
    page.wait_for_timeout(1700)
    check('pause holds the timer', js('synapse.graph.nodes.get("t").runtime.status') == 'running')
    page.click('#btn-run'); wait(page, '!synapse.executor.active', timeout=8000)
    check('resume finishes', js('synapse.graph.nodes.get("o").runtime.status') == 'completed')
    page.click('#btn-step'); wait(page, 'synapse.executor.state === "paused"', timeout=8000)
    check('step runs one node', js('[...synapse.graph.nodes.values()].filter(n=>n.runtime.status==="completed").length') == 1)
    page.click('#btn-stop'); page.click('#btn-run'); page.wait_for_timeout(100); page.click('#btn-stop'); page.wait_for_timeout(700)
    check('stop cancels', js('synapse.executor.state') == 'stopped' and js('[...synapse.graph.nodes.values()].every(n=>n.runtime.status==="idle")'))

    # signals animate only on wires feeding the node that is executing
    js('synapse.setSetting("pace", 900); synapse.openTemplate("textpipe")'); page.click('#btn-run'); page.wait_for_timeout(1200)
    live = js('''[...document.querySelectorAll('.link.active')].map(g => synapse.graph.nodes.get(synapse.graph.connections.get(g.dataset.conn).to).runtime.status)''')
    check('signal only on the executing node inputs', live and all(s == 'running' for s in live), live)
    page.click('#btn-stop'); page.wait_for_timeout(100)
    check('stop clears signals', page.locator('.link.active').count() == 0)
    js('synapse.setSetting("pace", 0)')
    page.hover('#btn-save'); page.wait_for_timeout(600)
    check('tooltip appears', page.locator('#tooltip').inner_text() == 'Save')
    js('synapse.intro()'); check('replay intro', page.locator('#intro').is_visible()); page.keyboard.press('Escape'); wait(page, 'document.getElementById("intro").hidden')

    # save, reload, projects, export, import
    js('synapse.openTemplate("bmi")'); page.fill('#project-name', 'My BMI'); page.locator('#project-name').press('Tab')
    page.click('#btn-save')
    snap = js('JSON.stringify(synapse.project())')
    page.reload(); page.wait_for_timeout(300)
    if page.locator('#intro-skip').is_visible(): page.click('#intro-skip')
    page.wait_for_selector('#intro', state='hidden')
    check('reload restores workflow and viewport', js('JSON.stringify(synapse.project())') == snap)
    page.click('#btn-open')
    row = page.locator('.project', has_text='My BMI')
    n = page.locator('.project').count(); row.first.locator('text=Duplicate').click()
    check('duplicate project', page.locator('.project').count() == n + 1)
    victim = page.locator('.project', has_text='My BMI copy')
    victim.locator('.danger').click(); victim.locator('.danger').click()
    check('delete project', page.locator('.project').count() == n)
    page.keyboard.press('Escape')
    tmp = pathlib.Path(tempfile.mkdtemp())
    for label, ext in (('Export JSON', 'json'), ('Export SVG', 'svg'), ('Export PNG', 'png')):
        page.click('#btn-export')
        with page.expect_download() as d: page.click(f'.context-menu >> text={label}')
        d.value.save_as(tmp / f'x.{ext}')
        check(label, (tmp / f'x.{ext}').stat().st_size > 500)
    check('PNG signature', (tmp / 'x.png').read_bytes()[:4] == b'\x89PNG')
    js('synapse.newProject()')
    page.set_input_files('#import-file', str(tmp / 'x.json')); page.wait_for_timeout(300)
    check('import JSON', count()[0] == len(json.loads(snap)['nodes']))
    (tmp / 'bad.json').write_text('{"app":"SYNAPSE","version":1,"nodes":[{"id":"a","type":"<img src=x onerror=alert(1)>","x":0,"y":0}],"connections":[]}')
    before = count()
    page.set_input_files('#import-file', str(tmp / 'bad.json')); page.wait_for_timeout(300)
    check('bad import rejected', count() == before and 'unknown node type' in page.inner_text('#toasts'))

    # dialogs, panels, settings
    for button, title in (('#btn-settings', 'Settings'), ('#btn-help', 'Keyboard shortcuts')):
        page.click(button); check(f'{title} dialog', page.locator(f'dialog[aria-label="{title}"]').is_visible()); page.keyboard.press('Escape')
    page.click('#onboard-templates') if page.locator('#onboard-templates').is_visible() else js('synapse.showTemplates()')
    check('gallery has 10 previews', page.locator('.card .thumb svg').count() == 10); page.keyboard.press('Escape')
    for side in ('left', 'right', 'bottom'):
        page.click(f'#btn-{side}'); page.wait_for_timeout(300)
        hidden = not page.locator(f'#{side}').is_visible()
        page.click(f'#btn-{side}'); page.wait_for_timeout(300)
        check(f'collapse {side} panel', hidden and page.locator(f'#{side}').is_visible())

    # 150 nodes
    ms = js('''(() => { const g = synapse; g.newProject(); const t = performance.now(); let prev = g.graph.add('numberInput', 0, 0), port = 'value';
      for (let i = 1; i < 150; i++) { const n = g.graph.add('relay', (i % 15) * 260, Math.floor(i / 15) * 160); g.graph.connect(prev.id, port, n.id, 'value'); prev = n; port = 'result'; }
      g.commit(); g.fit(); return performance.now() - t; })()''')
    page.click('#btn-run'); wait(page, '!synapse.executor.active', timeout=20000)
    check('150-node workflow completes', js('[...synapse.graph.nodes.values()].every(n=>n.runtime.status==="completed")'))
    print(f'     150 nodes built and rendered in {ms:.0f} ms')

    # mobile
    mctx = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, reduced_motion='reduce')
    m = mctx.new_page(); watch(m); m.goto(URL); m.wait_for_timeout(400)
    check('reduced motion skips intro', not m.locator('#intro').is_visible())
    check('every toolbar button is on screen', m.evaluate('[...document.querySelectorAll("#toolbar-actions button")].every(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && r.width > 30; })'))
    check('no horizontal page scroll', m.evaluate('document.documentElement.scrollWidth') <= 390)
    m.tap('#btn-left'); m.tap('[data-libtab="templates"]'); m.tap('.tpl-row:has-text("Smart Calculator")')
    m.wait_for_timeout(400)
    check('mobile loads template', m.evaluate('synapse.graph.nodes.size') == 8)
    m.tap('#btn-run'); wait(m, '!synapse.executor.active', timeout=10000)
    check('mobile runs', m.evaluate('synapse.graph.nodes.get("out").runtime.outputs.shown') == '16.00')
    m.locator('[data-node="a"] header').tap(); m.wait_for_timeout(400)
    check('tap opens properties drawer', m.locator('#right').is_visible())
    m.fill('#cfg-value', '100'); m.locator('#cfg-value').press('Tab'); m.tap('#btn-right'); m.tap('#btn-run')
    wait(m, '!synapse.executor.active', timeout=10000)
    check('mobile configure and rerun', m.evaluate('synapse.graph.nodes.get("out").runtime.outputs.shown') == '104.00')

    # screenshots
    shots = ROOT / 'screenshots'; shots.mkdir(exist_ok=True)
    s = browser.new_page(viewport={'width': 1600, 'height': 900}); watch(s); s.goto(URL)
    s.wait_for_timeout(2900); s.screenshot(path=shots / 'intro.png'); s.click('#intro-skip'); s.wait_for_timeout(500)
    for tid, file, sel in (('dashboard', 'editor', 'c'), ('grade', 'grade-template', 'out')):
        s.evaluate(f'synapse.setSetting("pace",0); synapse.openTemplate("{tid}")'); s.click('#btn-run'); wait(s, '!synapse.executor.active')
        s.evaluate(f'synapse.select(["{sel}"]); synapse.fit()'); s.wait_for_timeout(4200); s.screenshot(path=shots / f'{file}.png')
    s.evaluate('synapse.showTemplates()'); s.wait_for_timeout(400); s.screenshot(path=shots / 'templates.png')
    m.screenshot(path=shots / 'mobile.png')
    browser.close()

check('no console errors or broken assets', not problems, problems[:8])
print(f'\n{len(passed)} passed, {len(failed)} failed')
server.shutdown()
sys.exit(1 if failed else 0)
