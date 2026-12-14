import sys
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
H.serve()

def cards(pg, tag):
    info = pg.evaluate("""()=>{
      const out=[];
      document.querySelectorAll('#scenario-list .scbn').forEach(b=>{
        const perk=b.querySelector('.scbn-perk');
        out.push({name:(b.querySelector('.scbn-name')||{}).textContent||b.textContent.replace(/\\s+/g,' ').trim().slice(0,40),
          perk: perk? perk.textContent.trim():null,
          perkOn: perk? perk.classList.contains('on'):null,
          title: perk? perk.getAttribute('title'):null,
          lock: !!b.querySelector('.scbn-lock')});
      });
      return out;
    }""")
    print('['+tag+']')
    for c in info: print('   ', c, flush=True)
    # 리본 겹침·넘침 검사
    ov = pg.evaluate("""()=>{
      const out=[];
      document.querySelectorAll('#scenario-list .scbn').forEach(b=>{
        const p=b.querySelector('.scbn-perk'); if(!p) return;
        const pb=p.getBoundingClientRect(), bb=b.getBoundingClientRect();
        const others=[...b.querySelectorAll('.scbn-lock,.scbn-soon-tag,.scbn-new,.scbn-go')].map(x=>x.getBoundingClientRect());
        let clash=false;
        others.forEach(o=>{ if(!(pb.right<=o.left+1||pb.left>=o.right-1||pb.bottom<=o.top+1||pb.top>=o.bottom-1)) clash=true; });
        out.push({n:(b.querySelector('.scbn-name')||{}).textContent, within:(pb.right<=bb.right+1&&pb.left>=bb.left-1),
          w:Math.round(pb.width), clash});
      });
      return out;
    }""")
    print('    ribbon boxes', ov, flush=True)

with sync_playwright() as pw:
    for mode,url in [('admin','/index.html?admin=1'),('user','/index.html')]:
        br, ctx, pg = H.new_page(pw, '/workspace/samgukji_v663/preview/v708')
        pg.goto(f'http://127.0.0.1:{H.PORT}{url}', wait_until='load')
        pg.wait_for_timeout(2200)
        if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
        H.tap_text(pg,'새로 시작',wait=1600,sel='button,.tt-main')
        H.geom(pg, mode)
        cards(pg, mode)
        H.shot(pg, f'cards_{mode}')
        print('  errs', pg._errs[:6], flush=True)
        br.close()
