#!/usr/bin/env python3
"""v7.24 QA-A — ⚙ 설정 볼륨 슬라이더 (효과음·터치음·배경음) 390×844 순수 손조작.

① 새 브라우저(저장값 없음)에서 ⚙ 설정 → 기본값 효과음 60% · 터치음 35% · 배경음 100%
② 슬라이더를 실제로 끌어 20/0/50 으로 바꾸고 → 라벨·localStorage·오디오 버스 게인 확인
③ 새로고침 뒤에도 값이 유지되는지 확인
"""
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

V = os.environ.get('VQ', '294')
URL = f'http://127.0.0.1:{h.PORT}/index.html?v={V}'

VOLS = """() => {
  const st = JSON.parse(localStorage.getItem('samgukji-jojo-vol') || 'null');
  const H = window.SKAudio;
  const g = (b) => (b && b.gain ? Math.round(b.gain.value * 1000) / 1000 : null);
  const rows = [...document.querySelectorAll('#modal-root .set-vol')].map((r) => ({
    kind: r.dataset.v,
    val: (r.querySelector('.set-val') || {}).textContent,
    range: r.querySelector('.set-range') ? r.querySelector('.set-range').value : null,
  }));
  return {
    api: window.SK && SK.sfx && SK.sfx.volumes ? SK.sfx.volumes() : null,
    stored: st, rows,
    buses: H && H.ctx ? { sfx: g(H.sfxBus), touch: g(H.touchBus), music: g(H.musicBus) } : null,
    ctxState: H && H.ctx ? H.ctx.state : null,
  };
}"""


def slider_point(p, kind, frac):
    return p.evaluate("""(a) => {
      const r = document.querySelector('#modal-root .set-vol[data-v="' + a[0] + '"] .set-range');
      if (!r) return null;
      r.scrollIntoView({block: 'center'});
      const b = r.getBoundingClientRect();
      return { x: Math.round(b.left + b.width * a[1]), y: Math.round(b.top + b.height / 2),
               l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width) };
    }""", [kind, frac])


def set_slider(p, kind, frac, label):
    pt = slider_point(p, kind, frac)
    if not pt:
        print('  MISS slider', kind, flush=True)
        return
    p.mouse.click(pt['x'], pt['y'])
    time.sleep(0.45)
    print(f'  SLIDE {kind} → {label} at ({pt["x"]},{pt["y"]}) [{pt["l"]}~{pt["r"]}]', flush=True)


def open_settings(p):
    h.tap_sel(p, '.tt-top .js-settings', 1.3, '설정(표지)')


def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, URL)
        for _ in range(4):
            r = h.find(p, '건너뛰기')
            if not r:
                break
            p.mouse.click(r[0]['x'], r[0]['y'])
            time.sleep(0.8)
        print('  VER', p.evaluate("()=>{const e=document.getElementById('title-ver');return e?e.innerText:null}"), flush=True)
        # 첫 터치로 오디오 컨텍스트를 깨운다(게임이 하는 것과 같은 경로)
        p.mouse.click(195, 700)
        time.sleep(1.0)
        open_settings(p)
        print('  설정 창:', repr(h.modal(p)['text'][:200].replace('\n', ' | ')), flush=True)
        s0 = p.evaluate(VOLS)
        print('  ① 기본값', json.dumps(s0, ensure_ascii=False), flush=True)
        h.shot(p, 'a1_settings_default')

        # ② 슬라이더 조작 — 효과음 20% · 터치음 0% · 배경음 50%
        set_slider(p, 'sfx', 0.20, '20%')
        print('    after sfx', json.dumps(p.evaluate(VOLS), ensure_ascii=False), flush=True)
        set_slider(p, 'touch', 0.0, '0%')
        print('    after touch', json.dumps(p.evaluate(VOLS), ensure_ascii=False), flush=True)
        set_slider(p, 'bgm', 0.50, '50%')
        s1 = p.evaluate(VOLS)
        print('  ② 조작 후', json.dumps(s1, ensure_ascii=False), flush=True)
        h.shot(p, 'a2_settings_changed')

        # 손을 뗀 뒤(onchange) 효과음이 실제로 들리는지 — 버스 게인으로만 확인
        print('  ②-b 미리듣기 후', json.dumps(p.evaluate(VOLS)['buses'], ensure_ascii=False), flush=True)

        ov = h.overflow(p)
        print('  가로넘침', ov, flush=True)
        h.close_modal(p)
        time.sleep(0.6)

        # ③ 새로고침 → 값 유지
        p.reload(wait_until='load')
        time.sleep(2.6)
        for _ in range(4):
            r = h.find(p, '건너뛰기')
            if not r:
                break
            p.mouse.click(r[0]['x'], r[0]['y'])
            time.sleep(0.7)
        p.mouse.click(195, 700)
        time.sleep(0.8)
        open_settings(p)
        s2 = p.evaluate(VOLS)
        print('  ③ 새로고침 후', json.dumps(s2, ensure_ascii=False), flush=True)
        h.shot(p, 'a3_after_reload')

        # ④ 100%로 되돌려 두고 기본 대비 차이를 기록
        set_slider(p, 'sfx', 1.0, '100%')
        set_slider(p, 'touch', 0.35, '35%')
        set_slider(p, 'bgm', 1.0, '100%')
        s3 = p.evaluate(VOLS)
        print('  ④ 복원', json.dumps(s3, ensure_ascii=False), flush=True)
        h.shot(p, 'a4_restored')
        print('  errs', errs[:6], 'bad', bad[:6], flush=True)
        br.close()


if __name__ == '__main__':
    main()
