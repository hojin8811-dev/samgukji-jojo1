import sys; sys.path.insert(0,'/workspace/work/qa12')
import h
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{h.PORT}/index.html', wait_until='load')
    p.pg.wait_for_timeout(3000)
    info = p.pg.evaluate("""()=>{const m=SK.MAPS['__yubi03'];
      return {keys:Object.keys(SK.MAPS).length, sample:Object.keys(m||{}), type:Array.isArray(m)?'arr':typeof m};}""")
    print(info)
    g = p.pg.evaluate("""()=>{const m=SK.MAPS['__yubi03'].grid||SK.MAPS['__yubi03'].map||null;
      if(!m) return null; return m.map(r=>Array.isArray(r)?r.join(''):String(r));}""")
    if g:
        for i,row in enumerate(g): print(i,row)
        print('tile(9,3)=',g[3][9], 'len row', len(g[0]))
    print('meta', p.pg.evaluate("()=>SK.MAP_META['__yubi03']||null"))
    p.report('probe')
    br.close()
