#!/usr/bin/env python3
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, f'http://127.0.0.1:{h.PORT}/index.html?v=295')
        time.sleep(1.5)
        ver = p.evaluate("()=>{const e=document.getElementById('title-ver'); return e?e.innerText:null;}")
        refs = p.evaluate("()=>[...document.querySelectorAll('script[src],link[href]')].map(e=>e.getAttribute('src')||e.getAttribute('href')).filter(s=>s&&!s.includes('v=295')).slice(0,10)")
        print('VER:', ver, 'NON295:', refs, 'errs:', errs[:5], 'bad:', bad[:5], 'overflow:', h.overflow(p))
        br.close()

if __name__ == '__main__':
    main()
