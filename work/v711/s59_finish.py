import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def st(p):
    return p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {turn:t('battle-turn'), phase:t('battle-phase'), ally:t('count-ally'), enemy:t('count-enemy'), uc:t('uc-name'),
        modals:[...document.querySelectorAll('#modal-root .modal')].map(m=>m.innerText.slice(0,80))};}""")

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    if g.modals(p): g.tap_last(p,'이어하기',1800)
    p.pg.wait_for_timeout(1200)
    p.tap_text('자동', wait=1000, sel='#battle-actions .act.auto', label='자동 ON')
    ended=False
    for i in range(60):
        p.pg.wait_for_timeout(2500)
        s=st(p)
        if i%4==0: print(i, json.dumps(s, ensure_ascii=False)[:300], flush=True)
        if s['modals']:
            print('MODAL!', json.dumps(s['modals'], ensure_ascii=False)[:400], flush=True)
            ended=True; break
    p.shot('59_end')
    print('final', json.dumps(st(p), ensure_ascii=False)[:400], flush=True)
    if ended:
        print('MODAL TEXT:', g.modal_text(p)[:1500].replace('\n',' | '), flush=True)
        print('BTNS', json.dumps([b['t'][:24] for b in g.modal_buttons(p)], ensure_ascii=False), flush=True)
        p.shot('59_result')
    g.dump(p,'after-intercept')
    p.report('intercept-end')
    g.save_state(ctx)
    br.close()
