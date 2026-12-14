#!/usr/bin/env python3
"""1~5막 실플레이 QA 하네스 — 390×844 세로 손터치.

· 로컬 정적 서버로 최신 origin/main 작업트리를 띄운다.
· 요소를 찾아 그 중심 좌표로 실제 mouse.click 을 보낸다(사람 손가락과 같은 좌표 터치).
· 콘솔 error / pageerror / 4xx·404 / 가로 넘침을 모은다.
"""
import os, sys, time, json, threading, functools, http.server, socketserver, socket

ROOT = os.environ.get('QA_ROOT', '/workspace/work/nanta-qa')
SHOT = os.environ.get('QA_SHOT', '/workspace/work/qa12/shots')
os.makedirs(SHOT, exist_ok=True)

def _free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p

PORT = None
_srv = None

def serve(root=None, port=None):
    global PORT, _srv
    root = root or ROOT
    PORT = port or PORT or _free_port()
    class Q(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=root, **kw)
        def log_message(self, *a):
            pass
    socketserver.TCPServer.allow_reuse_address = True
    _srv = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), Q)
    t = threading.Thread(target=_srv.serve_forever, daemon=True)
    t.start()
    return PORT

class Page:
    def __init__(self, pg):
        self.pg = pg
        self.errs = []
        self.reqs = []
        self.fails = []
        self.dialogs = []
        pg.on('console', self._console)
        pg.on('pageerror', lambda e: self.errs.append('pageerror: ' + str(e)[:300]))
        pg.on('response', lambda r: self.reqs.append((r.status, r.url)) if r.status >= 400 else None)
        pg.on('requestfailed', lambda r: self.fails.append((r.url, (r.failure or ''))))
        pg.on('dialog', self._dialog)

    def _dialog(self, d):
        self.dialogs.append(d.message)
        try: d.accept()
        except Exception: pass

    def _console(self, m):
        try:
            if m.type == 'error':
                self.errs.append('console: ' + m.text[:400])
        except Exception:
            pass

    # ── 좌표 탐색 ─────────────────────────────────────────────
    def rect_of(self, js_finder):
        return self.pg.evaluate(js_finder)

    def tap_xy(self, x, y, wait=700, label=''):
        hit = self.pg.evaluate("""([x,y])=>{const e=document.elementFromPoint(x,y);
            return e? (e.id? '#'+e.id : e.tagName+'.'+(e.className||'').toString().slice(0,40))+'|'+(e.textContent||'').trim().slice(0,24) : null;}""", [x, y])
        self.pg.mouse.click(x, y)
        self.pg.wait_for_timeout(wait)
        if label:
            print(f'   tap {label} @({int(x)},{int(y)}) hit={hit}', flush=True)
        return hit

    def find_text(self, text, sel='button,.btn,[role=button],a,li,div,span', nth=0, exact=False):
        return self.pg.evaluate("""([text,sel,nth,exact])=>{
          const vis = e => {const r=e.getBoundingClientRect(); const s=getComputedStyle(e);
            return r.width>1 && r.height>1 && s.visibility!=='hidden' && s.display!=='none' && parseFloat(s.opacity||'1')>0.05
              && r.bottom>0 && r.top<innerHeight+40;};
          const all=[...document.querySelectorAll(sel)].filter(e=>{
            const t=(e.innerText||e.textContent||'').trim();
            if(!t) return false;
            if(exact? t!==text : t.indexOf(text)<0) return false;
            return vis(e);});
          // 가장 안쪽(자식에게 없는) 것을 고르고, nth 로 고른다
          const inner=all.filter(e=>![...e.children].some(c=>{const t=(c.innerText||'').trim(); return exact? t===text : t.indexOf(text)>=0;}));
          const pick=(inner.length?inner:all)[nth];
          if(!pick) return null;
          const r=pick.getBoundingClientRect();
          return {x:r.left+r.width/2, y:r.top+r.height/2, w:r.width, h:r.height,
                  tag:pick.tagName, cls:(pick.className||'').toString().slice(0,60),
                  txt:(pick.innerText||'').trim().slice(0,40), dis: pick.disabled||null,
                  aria: pick.getAttribute('aria-disabled')};
        }""", [text, sel, nth, exact])

    def tap_text(self, text, wait=700, sel='button,.btn,[role=button],a,li,div,span', nth=0, exact=False, label=None):
        r = self.find_text(text, sel=sel, nth=nth, exact=exact)
        if not r:
            print(f'   MISS text "{text}"', flush=True)
            return None
        return self.tap_xy(r['x'], r['y'], wait=wait, label=label or text)

    def tap_sel(self, sel, nth=0, wait=700, label=''):
        r = self.pg.evaluate("""([sel,nth])=>{
          const all=[...document.querySelectorAll(sel)].filter(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);
            return r.width>1&&r.height>1&&s.display!=='none'&&s.visibility!=='hidden'&&r.bottom>0&&r.top<innerHeight+40;});
          const p=all[nth]; if(!p) return null; const r=p.getBoundingClientRect();
          return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height,txt:(p.innerText||'').trim().slice(0,40)};}""", [sel, nth])
        if not r:
            print(f'   MISS sel {sel}[{nth}]', flush=True)
            return None
        return self.tap_xy(r['x'], r['y'], wait=wait, label=label or f'{sel}[{nth}] {r["txt"]}')

    def shot(self, name, full=False):
        p = os.path.join(SHOT, name + '.png')
        self.pg.screenshot(path=p, full_page=full)
        print(f'   shot {p}', flush=True)
        return p

    def geom(self, name=''):
        g = self.pg.evaluate("""()=>{
          const de=document.documentElement;
          const over=[...document.querySelectorAll('body *')].filter(e=>{
            const r=e.getBoundingClientRect(); if(r.width<2||r.height<2) return false;
            if(getComputedStyle(e).position==='fixed') return false;
            return r.right>innerWidth+1.5;}).slice(0,6)
            .map(e=>({t:(e.innerText||e.className||e.tagName).toString().trim().slice(0,30), r:Math.round(e.getBoundingClientRect().right)}));
          return {vw:innerWidth, vh:innerHeight, sw:de.scrollWidth, sh:de.scrollHeight,
                  active:[...document.querySelectorAll('.screen.active,#modal-root .modal')].map(e=>e.id||e.className.toString().slice(0,40)),
                  over};}""")
        print(f'   geom{(" "+name) if name else ""} {json.dumps(g, ensure_ascii=False)}', flush=True)
        return g

    def report(self, tag=''):
        bad = [(s, u) for (s, u) in self.reqs if s >= 400]
        print(f'=== {tag} console errors ({len(self.errs)}) ===', flush=True)
        for e in self.errs[:20]: print('  ', e, flush=True)
        print(f'=== {tag} 4xx/404 ({len(bad)}) ===', flush=True)
        for s, u in bad[:25]: print('  ', s, u[:150], flush=True)
        if self.fails:
            print(f'=== {tag} requestfailed ({len(self.fails)}) ===', flush=True)
            for u, f in self.fails[:10]: print('  ', u[:120], f[:60], flush=True)
        if self.dialogs:
            print(f'=== dialogs ({len(self.dialogs)}) ===', flush=True)
            for d in self.dialogs[:10]: print('  ', d[:150], flush=True)
        return bad

def new_page(pw, width=390, height=844, scale=2, mobile=True):
    br = pw.chromium.launch(args=['--force-device-scale-factor=%s' % scale], env=dict(os.environ, LD_LIBRARY_PATH='/workspace/sysroot/usr/lib/x86_64-linux-gnu:' + os.environ.get('LD_LIBRARY_PATH','')))
    ctx = br.new_context(viewport={'width': width, 'height': height},
                         device_scale_factor=scale, is_mobile=mobile, has_touch=True,
                         user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36',
                         locale='ko-KR', timezone_id='Asia/Seoul')
    pg = ctx.new_page()
    return br, ctx, Page(pg)
