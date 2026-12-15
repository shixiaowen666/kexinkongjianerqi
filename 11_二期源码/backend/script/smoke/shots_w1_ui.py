"""R6 UI 改版：1440x900 页面截图 → shots/w1-ui/<路由>.png（仅截图，不做断言）"""
import os, sys, time
sys.path.insert(0, os.path.dirname(__file__))
from e2e_golden_sample import login
from playwright.sync_api import sync_playwright
BASE = 'http://localhost:5177'; OUT = os.path.join(os.path.dirname(__file__), 'shots', 'w1-ui'); os.makedirs(OUT, exist_ok=True)
ROUTES = ['/space-admin/space/overview', '/space-admin/space/apply', '/space-admin/space/portal-config',
          '/space-admin/space/operation-center', '/space-admin/shelf/manage']
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 900})
    login(pg, BASE, 'CHANGE_ME_PASSWORD', 'ts_admin', 'admin123')
    for r in ROUTES:
        pg.goto(BASE + r); pg.wait_for_load_state('networkidle'); time.sleep(1.5)
        f = os.path.join(OUT, r.strip('/').replace('/', '_') + '.png'); pg.screenshot(path=f); print('shot', f)
    b.close()
