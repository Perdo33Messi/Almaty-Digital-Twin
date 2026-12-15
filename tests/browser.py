"""Optional integration test. Run from the checkout with Playwright and Chromium."""
import argparse
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietServer(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def test_viewer(url, offline, webgl):
    errors = []
    requests = []
    with sync_playwright() as api:
        args = ['--enable-unsafe-swiftshader', '--disable-accelerated-2d-canvas',
                '--disable-gpu-compositing'] if webgl else ['--disable-webgl', '--disable-gpu']
        browser = api.chromium.launch(args=args, executable_path=os.getenv('CHROMIUM'))
        page = browser.new_page(viewport={'width': 980, 'height': 660}, offline=offline)
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('console', lambda msg: errors.append(msg.text[:350]) if msg.type == 'error' else None)
        page.on('request', lambda req: requests.append(req.url) if req.url.startswith('http') else None)
        page.on('response', lambda res: errors.append(res.url[:100]) if res.status >= 400 else None)
        # Render the first frame normally. Advance the flight clock manually on slow CI GPUs.
        page.add_init_script("""const raf = window.requestAnimationFrame.bind(window);
            window.requestAnimationFrame = fn => fn.name === 'animate' ? 0 : raf(fn);""")
        page.goto(url + '?lang=en#lake', wait_until='domcontentloaded', timeout=90000)
        page.wait_for_function("!document.getElementById('loading') || !document.getElementById('retry').hidden", timeout=90000)
        assert not errors, errors
        assert page.evaluate('started && selected === 4 && navs.length === 8')
        assert page.evaluate('software') != webgl
        assert page.evaluate("document.documentElement.lang") == "en"
        assert not any('kazachka.webp' in u for u in requests)
        assert page.evaluate('Array.from(blocks.values()).reduce((n,b)=>n+b.houses.length,0)===118625')
        assert page.evaluate('heights.length===2561*2561')
        for language in ('zh', 'kk', 'de', 'ru', 'en'):
            page.select_option('#lang', language)
            page.evaluate('()=>{closePanel(); help()}')
            assert page.locator('#panel h2').inner_text()
            assert page.evaluate('document.documentElement.lang.split("-")[0]') == language
            page.keyboard.press('Escape')
        print('Checked five languages, scene data and direct lake link.', flush=True)
        for number, place in enumerate([0, 1, 2, 3, 10, 4, 8], start=1):
            page.keyboard.press(str(number))
            page.evaluate("()=>{fly.t-=10000; advance(.1,performance.now()); cameraPose(); cruiseLabel()}")
            assert page.evaluate('selected') == place
            if place in (10, 4, 8):
                page.evaluate('showFlight.click()')
                assert page.evaluate('!!cruise')
                page.keyboard.press('Escape')
                assert not page.evaluate('!!cruise')
        page.keyboard.press('8')
        page.wait_for_function('!!orthoSource', timeout=60000)
        assert page.evaluate('orthoMode && orthoSource.width===7500')
        page.keyboard.press('Escape')
        page.keyboard.press('Space')
        assert page.evaluate('auto')
        page.keyboard.press('Space')
        assert not page.evaluate('auto')
        assert page.evaluate("""()=>{ruler(); waypoints=[new V3(0,0,0),new V3(300,50,400)];
            drawMeasure(); return $('distance').textContent.includes('500')}""")
        page.keyboard.press('Escape')
        page.keyboard.press('r')
        page.evaluate("()=>{fly.t-=10000;advance(.1,performance.now());cameraPose();hud(performance.now()+100)}")
        assert page.evaluate('eye.yaw % 360 === 0 && !auto && !cruise && !fly')
        assert page.evaluate("labelHits.some(p=>streetTitle(p.id)==='Dostyk Avenue')")
        page.evaluate("()=>{eye.yaw=target.yaw=31;go(2);fly.t-=10000;advance(.1,performance.now())}")
        assert page.evaluate("eye.yaw === 31")
        page.evaluate("()=>{north();for(let i=0;i<30;i++)advance(.1,performance.now())}")
        assert page.evaluate("eye.yaw === 0")
        page.keyboard.press('r')
        page.evaluate("()=>{fly.t-=10000;advance(.1,performance.now());cameraPose()}")
        page.click('#searchRoad')
        page.fill('#streetQuery','Достық')
        assert page.locator('#streetList button').first.inner_text().startswith('Dostyk Avenue')
        page.fill('#streetQuery','Dostyk')
        page.press('#streetQuery','Enter')
        assert page.locator('#roadGoogle').get_attribute('href').startswith('https://www.google.com/maps/search/')
        page.click('#startHere')
        assert page.evaluate("walk.active && walk.avatar.root.visible && !walkBlocked(eye.x,eye.z)")
        assert page.evaluate("walkBlocked(places[6].x,places[6].z)")
        start = page.evaluate("eye.z")
        page.keyboard.down('w')
        page.evaluate("()=>{for(let i=0;i<30;i++)advance(1/30,performance.now());animate(performance.now())}")
        page.keyboard.up('w')
        assert 1 < start - page.evaluate('eye.z') < 2.7
        assert page.evaluate("walk.avatar.root.position.z===eye.z && eye.yaw===0 && !traffic.visible")
        page.keyboard.press('Escape')
        assert page.evaluate("!walk.active && !walk.avatar.root.visible && eye.d>38")
        page.keyboard.press('f')
        assert page.evaluate("walk.active")
        page.set_viewport_size({'width':390, 'height':844})
        pad = page.locator('#pad').bounding_box()
        page.mouse.move(pad['x']+.5*pad['width'],pad['y']+.5*pad['height'])
        page.mouse.down()
        page.mouse.move(pad['x']+.5*pad['width'],pad['y']+5)
        assert page.evaluate('walk.joyY > .8')
        page.mouse.up()
        assert page.evaluate('walk.joyY === 0')
        page.click('#leaveWalk')
        assert page.evaluate('!walk.active && !keys.size')
        print('Checked north, street search, walking, collision, exit and mobile joystick.')
        if offline:
            assert not requests
        else:
            assert all(r.startswith(url) for r in requests), requests
        assert not errors, errors
        print('Checked eight destinations, flights, measurement and request origins.')
        browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--offline', action='store_true')
    parser.add_argument('--webgl', action='store_true')
    cfg = parser.parse_args()
    if cfg.offline:
        test_viewer((ROOT/'dist'/'Almaty.html').as_uri(), True, cfg.webgl)
    else:
        handler = partial(QuietServer, directory=str(ROOT/'docs'))
        with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                test_viewer(f'http://127.0.0.1:{server.server_port}/', False, cfg.webgl)
            finally:
                server.shutdown()
