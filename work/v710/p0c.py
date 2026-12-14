import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{h.PORT}/index.html', wait_until='load')
    p.pg.wait_for_timeout(3000)
    info = p.pg.evaluate("""()=>{const m=SK.MAPS['__yubi03'];
      return {type: Array.isArray(m)?'arr[]':typeof m, keys: (m&&typeof m==='object')?Object.keys(m):null,
              j: (()=>{try{return JSON.stringify(m).slice(0,600);}catch(e){return String(e);}})()};}""")
    print(json.dumps(info, ensure_ascii=False)[:1200])
    br.close()
