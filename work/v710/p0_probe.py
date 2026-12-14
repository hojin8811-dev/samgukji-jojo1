import sys; sys.path.insert(0,'/workspace/work/qa12')
import h
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{h.PORT}/index.html', wait_until='load')
    p.pg.wait_for_timeout(3000)
    for t in ('건너뛰기','시작'):
        if p.find_text(t, sel='button,.btn,a,div'): p.tap_text(t, wait=900); break
    p.pg.wait_for_timeout(800)
    g = p.pg.evaluate("""()=>{const m=SK.MAPS['__yubi03']; if(!m) return 'nomap';
      return {rows:m.map(r=>r.join('')), meta:(SK.MAP_META||{})['__yubi03']||null};}""")
    if isinstance(g,dict):
        for i,row in enumerate(g['rows']): print(i,row)
        print('meta',g['meta'])
    print('units at 9,3 =', (g['rows'][3][9] if isinstance(g,dict) else '?'))
    p.report('probe')
    br.close()
