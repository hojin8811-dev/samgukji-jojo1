import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    p.tap_text('군사', wait=900, sel='.cmd', label='군사')
    g.tap_last(p,'출진', wait=1500)
    p.pg.wait_for_timeout(600)
    d = p.pg.evaluate("""()=>{const t=document.getElementById('strat-tour'); const tr=t.getBoundingClientRect();
      const h=document.getElementById('stt-hero'); const hr=h.getBoundingClientRect();
      const card=[...document.querySelectorAll('.pk-card')][1]; const cr=card.getBoundingClientRect();
      const pts=[[300,760],[340,740],[210,760],[250,745]];
      const hits=pts.map(([x,y])=>{const e=document.elementFromPoint(x,y); return {x,y,el:e?e.tagName+'.'+((e.className||'').toString().slice(0,26))+'|'+(e.innerText||'').trim().slice(0,14):null};});
      const pe=getComputedStyle(t).pointerEvents, peh=getComputedStyle(h).pointerEvents;
      // 교집합 면적
      const ix=Math.max(0,Math.min(tr.right,cr.right)-Math.max(tr.left,cr.left));
      const iy=Math.max(0,Math.min(tr.bottom,cr.bottom)-Math.max(tr.top,cr.top));
      const ix2=Math.max(0,Math.min(hr.right,cr.right)-Math.max(hr.left,cr.left));
      const iy2=Math.max(0,Math.min(hr.bottom,cr.bottom)-Math.max(hr.top,cr.top));
      return {tour:{x:tr.left,y:tr.top,w:tr.width,h:tr.height,pe}, hero:{x:hr.left,y:hr.top,w:hr.width,h:hr.height,pe:peh},
        card:{x:cr.left,y:cr.top,w:cr.width,h:cr.height}, overlapTourArea:Math.round(ix*iy), overlapHeroArea:Math.round(ix2*iy2), cardArea:Math.round(cr.width*cr.height), hits};}""")
    print(json.dumps(d, ensure_ascii=False, indent=1), flush=True)
    # 실제 터치: 강릉 카드 오른쪽 절반
    p.tap_xy(330, 736, wait=900, label='강릉카드 오른쪽')
    print('MODALS after tap right:', [m['t'] for m in g.modals(p)], g.modal_text(p)[:200].replace('\n',' | '), flush=True)
    p.shot('42_tap_right')
    g.save_state(ctx)
    br.close()
