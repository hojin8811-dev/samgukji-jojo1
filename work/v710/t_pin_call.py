import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
def probe(p, off):
    p.pg.evaluate("""()=>{window.__calls=[];
      const orig=SK.StoryYubi.pickChapter;
      SK.StoryYubi.pickChapter=function(id,o){window.__calls.push(['pick',id]); return orig.call(this,id,o);};
      const os=SK.StoryYubi.startChapter;
      SK.StoryYubi.startChapter=function(id,o){window.__calls.push(['start',id,!!(o&&o.fromMap)]); return os.call(this,id,o);};}""")
    r=p.pg.evaluate("()=>{const e=document.querySelector('.sy-pin[data-ch=\"yubi_03\"]');const b=e.getBoundingClientRect();return {cx:b.left+b.width/2,cy:b.top+b.height/2};}")
    p.pg.mouse.click(int(r['cx'])+off[0], int(r['cy'])+off[1]); p.pg.wait_for_timeout(6500)
    st=p.pg.evaluate("""()=>({calls:window.__calls, cutin:!!document.querySelector('.sy-eracut-art'),
       cutinHidden: (()=>{const b=document.getElementById('yb-eracut'); return b? b.hidden : null;})(),
       modal:document.querySelectorAll('#modal-root .modal').length})""")
    return st
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    print('probe', json.dumps(probe(p,(0,0)), ensure_ascii=False))
    p.shot('pincall')
    br.close()
