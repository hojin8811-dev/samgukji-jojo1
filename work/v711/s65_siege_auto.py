import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def st(p):
    return p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      const dis=document.querySelector('#battle-actions .act.disarm');
      return {turn:t('battle-turn'), phase:t('battle-phase'), ally:t('count-ally'), enemy:t('count-enemy'), obj:t('battle-objective'),
        uc:t('uc-name'), disarm: dis? !dis.hidden : false,
        toast:(()=>{const x=document.getElementById('toast'); return x&&!x.hidden?x.innerText:''})(),
        modals:[...document.querySelectorAll('#modal-root .modal')].map(m=>m.innerText.slice(0,90)),
        auto:(document.querySelector('#battle-actions .act.auto')||{}).className};}""")

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    if g.modals(p): g.tap_last(p,'이어하기', 2600)
    p.pg.wait_for_timeout(1200)
    print('start', json.dumps(st(p), ensure_ascii=False)[:300], flush=True)
    p.tap_text('자동', wait=900, sel='#battle-actions .act.auto', label='자동 ON')
    found_trap=False
    for i in range(80):
        p.pg.wait_for_timeout(2000)
        s=st(p)
        if i%5==0: print(i, json.dumps(s, ensure_ascii=False)[:300], flush=True)
        if s['modals']:
            print('MODAL', json.dumps(s['modals'], ensure_ascii=False)[:300], flush=True); break
        if s['disarm'] and not found_trap:
            found_trap=True
            print('DISARM available at i', i, 'toast:', s['toast'], flush=True)
            p.tap_text('자동', wait=600, sel='#battle-actions .act.auto', label='자동 OFF')
            p.shot('65_trap_found')
            p.tap_sel('.act.disarm', wait=800, label='해체')
            print('after disarm tap modals', json.dumps(g.modals(p), ensure_ascii=False)[:400], flush=True)
            p.shot('65_disarm_modal')
            print('TOAST2', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden?t.innerText:''}"), flush=True)
            # 대상 선택
            if g.modals(p):
                p.tap_last(p,'함정', 900) or p.tap_last(p,'해체', 900)
                p.shot('65_disarmed')
                print('after pick', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden?t.innerText:''}"), flush=True)
            p.tap_text('자동', wait=900, sel='#battle-actions .act.auto', label='자동 ON again')
    p.shot('66_siege_end')
    print('final', json.dumps(st(p), ensure_ascii=False)[:400], flush=True)
    if g.modals(p):
        print('RESULT', g.modal_text(p)[:1400].replace('\n',' | '), flush=True)
        print('BTNS', json.dumps([b['t'][:24] for b in g.modal_buttons(p)], ensure_ascii=False), flush=True)
        p.shot('66_siege_result')
    g.dump(p,'siege-end')
    p.report('siege-end')
    g.save_state(ctx)
    br.close()
