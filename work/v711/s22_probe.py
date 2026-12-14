import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    d = p.pg.evaluate("""()=>{const raw=localStorage.getItem('samgukji-jojo-v4-save'); if(!raw) return {none:1};
      const s=JSON.parse(raw); const st=s.state||s; const ckeys=Object.keys(st.cities||{});
      return {top:Object.keys(s), ver:st.version, turn:st.turn, month:st.month, year:st.year, keys:Object.keys(st),
        cities: ckeys.length, c0: (st.cities||{})[ckeys[0]], mines: ckeys.filter(k=>{const c=st.cities[k]; return c.mine||c.owner===st.playerFaction;}).slice(0,5),
        gens:(st.generals||[]).length, sampleGen:(st.generals||[])[0], tre:(st.treasures||[]).length, slots:Object.keys(localStorage).slice(0,20)};
    }""")
    print(json.dumps(d, ensure_ascii=False)[:3000], flush=True)
    print('ENV:', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    p.shot('22_resume')
    p.report('probe')
    br.close()
